import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db/client";
import type { ProfileRow } from "@/lib/db/types";
import { createSessionCookie, roleHomePath } from "@/lib/auth/session";
import { getAppBaseUrl } from "@/lib/notifications";
import { logAudit } from "@/lib/db/queries";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { randomToken } from "@/lib/auth/crypto";
import { generateId } from "@/lib/utils";
import {
  exchangeCodeForTokens,
  fetchGoogleProfile,
  isGoogleConfigured,
  OAUTH_COOKIE_NAME,
  openOAuthState,
} from "@/lib/auth/google";

export const runtime = "edge";

/**
 * Google redirects back here with ?code=...&state=...
 * We verify the sealed state cookie, exchange the code, find or create the
 * profile by verified email, and sign the session.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const fallbackBase = getAppBaseUrl(request.url);
  const loginFailure = (reason: string) =>
    NextResponse.redirect(new URL(`/en/auth/login?oauth=${reason}`, fallbackBase));

  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  if (!checkRateLimit(`google-callback:${ip}`, 10, 60_000).allowed) {
    return loginFailure("rate_limited");
  }

  if (!isGoogleConfigured()) {
    return loginFailure("not_configured");
  }

  const errorParam = url.searchParams.get("error");
  if (errorParam) {
    return loginFailure(errorParam === "access_denied" ? "cancelled" : "oauth_error");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieToken = request.headers.get("cookie")?.split(OAUTH_COOKIE_NAME + "=")[1]?.split(";")[0]?.trim();

  if (!code || !state || !cookieToken) return loginFailure("invalid_state");

  const sealed = await openOAuthState(decodeURIComponent(cookieToken));
  if (!sealed || sealed.state !== state) return loginFailure("invalid_state");

  const clearCookie = (res: NextResponse) => {
    res.cookies.set(OAUTH_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return res;
  };

  let googleProfile;
  try {
    const tokens = await exchangeCodeForTokens({
      code,
      redirectUri: `${fallbackBase}/api/auth/google/callback`,
      codeVerifier: sealed.verifier,
    });
    googleProfile = await fetchGoogleProfile(tokens.access_token);
  } catch {
    return clearCookie(loginFailure("exchange_failed"));
  }

  const email = googleProfile.email.trim().toLowerCase();
  if (!googleProfile.email_verified) {
    return clearCookie(loginFailure("email_not_verified"));
  }

  try {
    const db = await ensureDatabaseReady();
    let profile = await db
      .prepare("SELECT * FROM profiles WHERE email = ? AND deleted_at IS NULL")
      .bind(email)
      .first<ProfileRow>();

    let created = false;
    if (!profile) {
      const userId = generateId("usr");
      const fullName = (googleProfile.name ?? email.split("@")[0]).slice(0, 100);
      // Password column is NOT NULL; store an unmatchable marker (no password exists for Google users).
      await db
        .prepare(
          `INSERT INTO profiles (id, email, password_hash, role, full_name, preferred_language, email_verified)
           VALUES (?, ?, ?, 'customer', ?, ?, 1)`
        )
        .bind(userId, email, `google-oauth:${randomToken(16)}`, fullName, sealed.locale)
        .run();
      profile = await db.prepare("SELECT * FROM profiles WHERE id = ?").bind(userId).first<ProfileRow>();
      created = true;
    }

    if (!profile) return clearCookie(loginFailure("oauth_error"));

    await createSessionCookie(profile);
    await logAudit(profile.id, created ? "auth.signup" : "auth.login", "profile", profile.id, {
      via: "google_oauth",
    });

    return clearCookie(
      NextResponse.redirect(new URL(roleHomePath(profile.role, sealed.locale), fallbackBase))
    );
  } catch {
    return clearCookie(loginFailure("oauth_error"));
  }
}
