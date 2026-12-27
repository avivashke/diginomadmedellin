import { NextResponse } from "next/server";
import { getAppBaseUrl } from "@/lib/notifications";
import {
  buildAuthorizationUrl,
  codeChallengeFromVerifier,
  createCodeVerifier,
  createOAuthState,
  isGoogleConfigured,
  OAUTH_COOKIE_NAME,
  OAUTH_STATE_TTL_MS,
  sealOAuthState,
} from "@/lib/auth/google";

export const runtime = "edge";

const SETUP_HINT =
  "Google login is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Cloudflare Pages → Settings → Environment variables, then create a Google Cloud OAuth client with redirect URI /api/auth/google/callback.";

/**
 * Start of the Google OAuth flow.
 * - `GET /api/auth/google` → redirect to Google (sets the sealed state cookie).
 * - `GET /api/auth/google?format=json` → `{ url }` for the login button, or 503 with a setup hint.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const localeParam = (url.searchParams.get("locale") ?? "en") as "en" | "es" | "he" | "ru";
  const locale = ["en", "es", "he", "ru"].includes(localeParam) ? localeParam : "en";

  if (!isGoogleConfigured()) {
    return NextResponse.json({ error: SETUP_HINT, configured: false }, { status: 503 });
  }

  const state = createOAuthState();
  const verifier = createCodeVerifier();
  const codeChallenge = await codeChallengeFromVerifier(verifier);
  const redirectUri = `${getAppBaseUrl(request.url)}/api/auth/google/callback`;
  const authUrl = buildAuthorizationUrl({ redirectUri, state, codeChallenge });

  const cookie = await sealOAuthState({
    state,
    verifier,
    locale,
    exp: Date.now() + OAUTH_STATE_TTL_MS,
  });

  if (url.searchParams.get("format") === "json") {
    // The login button does fetch() then navigates: the state cookie must be set on THIS response.
    const json = NextResponse.json({ configured: true, url: authUrl });
    json.cookies.set(OAUTH_COOKIE_NAME, cookie, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(OAUTH_STATE_TTL_MS / 1000),
    });
    return json;
  }

  const response = NextResponse.redirect(authUrl);
  response.cookies.set(OAUTH_COOKIE_NAME, cookie, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(OAUTH_STATE_TTL_MS / 1000),
  });
  return response;
}
