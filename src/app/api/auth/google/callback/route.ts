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

/** Read one cookie by exact name; ignore malformed percent-encoding. */
function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() !== name) continue;
    const raw = part.slice(idx + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

/**
 * Google redirects back here with ?code=...&state=...
 * We verify the sealed state cookie, exchange the code, find or create the
 * profile by verified email, and sign the session.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const fallbackBase = getAppBaseUrl(request.url);

  // Every exit clears the short-lived state cookie so it cannot be replayed.
  const finish = (res: NextResponse) => {
    res.cookies.set(OAUTH_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return res;
  };
  const loginFailure = (reason: string) =>
    finish(NextResponse.redirect(new URL(`/en/auth/login?oauth=${reason}`, fallbackBase)));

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
  const cookieToken = readCookie(request.headers.get("cookie"), OAUTH_COOKIE_NAME);

  if (!code || !state || !cookieToken) return loginFailure("invalid_state");

  const sealed = await openOAuthState(cookieToken);
  if (!sealed || sealed.state !== state) return loginFailure("invalid_state");

  let googleProfile;
  try {
    const tokens = await exchangeCodeForTokens({
      code,
      redirectUri: `${fallbackBase}/api/auth/google/callback`,
      codeVerifier: sealed.verifier,
    });
    googleProfile = await fetchGoogleProfile(tokens.access_token);
  } catch {
    return loginFailure("exchange_failed");
  }

  const email = googleProfile.email.trim().toLowerCase();
  if (!googleProfile.email_verified) {
    return loginFailure("email_not_verified");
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

    if (!profile) return loginFailure("oauth_error");

    await createSessionCookie(profile);
    await logAudit(profile.id, created ? "auth.signup" : "auth.login", "profile", profile.id, {
      via: "google_oauth",
    });

    return finish(
      NextResponse.redirect(new URL(roleHomePath(profile.role, sealed.locale), fallbackBase))
    );
  } catch {
    return loginFailure("oauth_error");
  }
}
