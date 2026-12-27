import { getEnvVar } from "@/lib/db/client";

/**
 * Google OAuth 2.0 with PKCE (P1 backlog #6).
 *
 * The verifier/shallenge and an anti-CSRF state are sealed into a short-lived
 * HMAC cookie (`colombase_oauth_state`) at the start of the flow, then opened
 * at the callback. Without GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET the flow
 * stays disabled (login button explains what to configure).
 */

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function hmacHex(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function isGoogleConfigured(): boolean {
  return Boolean(getEnvVar("GOOGLE_CLIENT_ID") && getEnvVar("GOOGLE_CLIENT_SECRET"));
}

/** RFC 7636 code verifier: 43-128 unreserved chars from CSPRNG. */
export function createCodeVerifier(): string {
  const bytes = new Uint8Array(48);
  crypto.getRandomValues(bytes);
  return b64url(bytes);
}

export async function codeChallengeFromVerifier(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(verifier));
  return b64url(new Uint8Array(digest));
}

export function createOAuthState(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function buildAuthorizationUrl(input: {
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const clientId = getEnvVar("GOOGLE_CLIENT_ID") ?? "";
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: input.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: input.state,
    code_challenge: input.codeChallenge,
    code_challenge_method: "S256",
    access_type: "online",
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export interface GoogleTokens {
  access_token: string;
  id_token?: string;
}

export async function exchangeCodeForTokens(input: {
  code: string;
  redirectUri: string;
  codeVerifier: string;
}): Promise<GoogleTokens> {
  const clientId = getEnvVar("GOOGLE_CLIENT_ID") ?? "";
  const clientSecret = getEnvVar("GOOGLE_CLIENT_SECRET") ?? "";
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: input.code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: input.redirectUri,
      grant_type: "authorization_code",
      code_verifier: input.codeVerifier,
    }).toString(),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Google token exchange failed (${res.status}): ${errText.slice(0, 200)}`);
  }
  return (await res.json()) as GoogleTokens;
}

export interface GoogleProfile {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  picture?: string;
}

export async function fetchGoogleProfile(accessToken: string): Promise<GoogleProfile> {
  const res = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Google userinfo failed (${res.status})`);
  }
  return (await res.json()) as GoogleProfile;
}

/* ------------------------------------------------------------------ */
/* Sealed OAuth state cookie: HMAC-signed, 10-minute expiry            */
/* ------------------------------------------------------------------ */

export interface SealedOAuthState {
  state: string;
  verifier: string;
  locale: "en" | "es" | "he" | "ru";
  exp: number;
}

export const OAUTH_COOKIE_NAME = "colombase_oauth_state";
export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

const EPHEMERAL_SECRET = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
  b.toString(16).padStart(2, "0")
).join("");

function stateSecret(): string {
  const configured = getEnvVar("SESSION_SECRET");
  if (configured && configured.length >= 16) return configured;
  return EPHEMERAL_SECRET;
}

export async function sealOAuthState(payload: SealedOAuthState): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = await hmacHex(body, stateSecret());
  return `${body}.${sig}`;
}

export async function openOAuthState(token: string): Promise<SealedOAuthState | null> {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = await hmacHex(body, stateSecret());
  // constant-time compare
  if (sig.length !== expected.length) return null;
  let mismatch = 0;
  for (let i = 0; i < sig.length; i++) mismatch |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  if (mismatch !== 0) return null;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(b64urlDecode(body))) as SealedOAuthState;
    if (!parsed.state || !parsed.verifier || Date.now() > parsed.exp) return null;
    if (!["en", "es", "he", "ru"].includes(parsed.locale)) return null;
    return parsed;
  } catch {
    return null;
  }
}
