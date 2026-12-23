import { NextResponse } from "next/server";
import { getEnvVar } from "@/lib/db/client";
import { ensureDatabaseReady } from "@/lib/db/client";
import { createSessionCookie, roleHomePath } from "@/lib/auth/session";
import { logAudit } from "@/lib/db/queries";
import { generateId } from "@/lib/utils";
import type { ProfileRow } from "@/lib/db/types";

export const runtime = "edge";

/**
 * Verify a Google ID token using Google's JWK public keys (edge-runtime compatible).
 * Returns the decoded payload if valid, null otherwise.
 */
async function verifyGoogleIdToken(
  idToken: string,
  clientId: string
): Promise<{
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  picture?: string;
} | null> {
  const parts = idToken.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;

  // Decode payload
  const decodeB64Url = (s: string) => {
    const padded = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
    return JSON.parse(atob(padded));
  };

  let payload: any;
  let header: any;
  try {
    header = decodeB64Url(headerB64);
    payload = decodeB64Url(payloadB64);
  } catch {
    return null;
  }

  // Verify iss
  const iss = payload.iss;
  if (iss !== "accounts.google.com" && iss !== "https://accounts.google.com") {
    return null;
  }

  // Verify aud
  if (payload.aud !== clientId) {
    return null;
  }

  // Verify exp
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
    return null;
  }

  // Fetch Google's JWKs
  const jwksRes = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  if (!jwksRes.ok) return null;
  const jwks = (await jwksRes.json()) as { keys: any[] };

  const key = jwks.keys.find((k) => k.kid === header.kid);
  if (!key) return null;

  // Import the JWK and verify signature
  try {
    const cryptoKey = await crypto.subtle.importKey(
      "jwk",
      key,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );

    // Decode signature
    const sigBytes = Uint8Array.from(
      atob(signatureB64.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (signatureB64.length % 4)) % 4)),
      (c) => c.charCodeAt(0)
    );

    const data = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, sigBytes, data);

    if (!valid) return null;

    return {
      sub: payload.sub,
      email: payload.email,
      email_verified: payload.email_verified === true,
      name: payload.name,
      picture: payload.picture,
    };
  } catch {
    return null;
  }
}

/** Verify Google ID token and match/create user by email. */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { credential } = body;

    if (typeof credential !== "string" || credential.length === 0) {
      return NextResponse.json(
        { error: "Missing Google credential" },
        { status: 400 }
      );
    }

    const clientId = getEnvVar("GOOGLE_CLIENT_ID");
    if (!clientId) {
      return NextResponse.json(
        { error: "Google not configured on server" },
        { status: 503 }
      );
    }

    const googlePayload = await verifyGoogleIdToken(credential, clientId);
    if (!googlePayload) {
      return NextResponse.json(
        { error: "Invalid Google ID token" },
        { status: 400 }
      );
    }

    // Verify required claims
    const email = (googlePayload.email || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json(
        { error: "No email in ID token" },
        { status: 400 }
      );
    }

    if (!googlePayload.email_verified) {
      return NextResponse.json(
        { error: "Google email not verified" },
        { status: 400 }
      );
    }

    // Match or create user by email (no silent merging of distinct accounts)
    const db = await ensureDatabaseReady();
    let profile = await db
      .prepare("SELECT * FROM profiles WHERE email = ? AND deleted_at IS NULL")
      .bind(email)
      .first<ProfileRow>();

    let created = false;
    if (!profile) {
      const userId = generateId("usr");
      const fullName = (googlePayload.name ?? email.split("@")[0]).slice(0, 100);
      await db.prepare(
        `INSERT INTO profiles (id, email, password_hash, role, full_name, preferred_language, email_verified)
         VALUES (?, ?, ?, 'customer', ?, ?, 1)`
      )
        .bind(userId, email, `google-oauth:${Math.random().toString(36).substring(2, 18)}`, fullName)
        .run();

      profile = await db.prepare("SELECT * FROM profiles WHERE id = ?").bind(userId).first<ProfileRow>();
      created = true;
    }

    if (!profile) {
      return NextResponse.json(
        { error: "Failed to find or create user" },
        { status: 500 }
      );
    }

    await createSessionCookie(profile);
    await logAudit(profile.id, created ? "auth.signup" : "auth.login", "profile", profile.id, {
      via: "google_id_token",
    });

    return NextResponse.json({
      ok: true,
      role: profile.role,
      redirectTo: roleHomePath(profile.role, "en"),
    });
  } catch (err: any) {
    console.error("GIS callback error:", err);
    return NextResponse.json(
      { error: "Google sign-in failed", details: err.message },
      { status: 500 }
    );
  }
}