import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db/client";
import type { ProfileRow } from "@/lib/db/types";
import { sha256Hex } from "@/lib/auth/crypto";
import { createSessionCookie, roleHomePath } from "@/lib/auth/session";

export const runtime = "edge";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawToken = url.searchParams.get("token");
  const type = url.searchParams.get("type") ?? "verify_email";
  const locale = url.searchParams.get("locale") ?? "en";

  if (!rawToken) {
    return NextResponse.redirect(new URL(`/${locale}/auth/login?error=invalid_token`, url.origin));
  }

  const db = await ensureDatabaseReady();
  const tokenHash = await sha256Hex(rawToken);
  const record = await db
    .prepare("SELECT * FROM auth_tokens WHERE token_hash = ? AND type = ? AND used_at IS NULL")
    .bind(tokenHash, type)
    .first<{ id: string; user_id: string; expires_at: string }>();

  if (!record || new Date(record.expires_at).getTime() < Date.now()) {
    return NextResponse.redirect(new URL(`/${locale}/auth/login?error=expired_token`, url.origin));
  }

  await db
    .prepare("UPDATE auth_tokens SET used_at = datetime('now') WHERE id = ?")
    .bind(record.id)
    .run();

  await db
    .prepare("UPDATE profiles SET email_verified = 1, updated_at = datetime('now') WHERE id = ?")
    .bind(record.user_id)
    .run();

  const profile = await db
    .prepare("SELECT * FROM profiles WHERE id = ? AND deleted_at IS NULL")
    .bind(record.user_id)
    .first<ProfileRow>();

  if (!profile) {
    return NextResponse.redirect(new URL(`/${locale}/auth/login?error=not_found`, url.origin));
  }

  await createSessionCookie(profile);
  return NextResponse.redirect(new URL(roleHomePath(profile.role, locale), url.origin));
}
