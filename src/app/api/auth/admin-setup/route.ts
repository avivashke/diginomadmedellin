import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady, getEnvVar } from "@/lib/db/client";
import type { ProfileRow } from "@/lib/db/types";
import { hashPassword } from "@/lib/auth/crypto";
import { createSessionCookie, roleHomePath } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { logAudit } from "@/lib/db/queries";

export const runtime = "edge";

const setupSchema = z.object({
  email: z.string().email(),
  setupCode: z.string().min(8),
  password: z.string().min(10, "Admin password must be at least 10 characters.").max(128),
  locale: z.enum(["en", "es", "he", "ru"]).optional().default("he"),
});

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function POST(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  const rl = checkRateLimit(`admin-setup:${ip}`, 5, 5 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many attempts. Please wait 5 minutes." }, { status: 429 });
  }

  const configuredEmail = getEnvVar("ADMIN_EMAIL")?.trim().toLowerCase();
  const configuredCode = getEnvVar("ADMIN_SETUP_CODE")?.trim();

  if (!configuredEmail || !configuredCode) {
    return NextResponse.json(
      { error: "Admin setup is not configured in Cloudflare environment secrets." },
      { status: 503 }
    );
  }

  const body = await request.json();
  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 }
    );
  }

  const db = await ensureDatabaseReady();

  // Check if one-time setup has already been completed
  const claimedFlag = await db
    .prepare("SELECT value FROM platform_settings WHERE key = 'admin_password_claimed'")
    .first<{ value: string }>();

  if (claimedFlag?.value === "1") {
    return NextResponse.json(
      { error: "Admin password was already claimed. One-time setup is permanently locked." },
      { status: 410 }
    );
  }

  const inputEmail = parsed.data.email.trim().toLowerCase();
  if (
    !constantTimeEquals(inputEmail, configuredEmail) ||
    !constantTimeEquals(parsed.data.setupCode.trim(), configuredCode)
  ) {
    return NextResponse.json({ error: "Invalid admin email or one-time setup code." }, { status: 403 });
  }

  const profile = await db
    .prepare("SELECT * FROM profiles WHERE email = ? AND role = 'admin' AND deleted_at IS NULL")
    .bind(configuredEmail)
    .first<ProfileRow>();

  if (!profile) {
    return NextResponse.json({ error: "Admin profile not found." }, { status: 404 });
  }

  if (profile.password_hash !== "UNCLAIMED") {
    return NextResponse.json(
      { error: "Admin password has already been set. Please log in normally." },
      { status: 410 }
    );
  }

  const pwHash = await hashPassword(parsed.data.password);

  await db.batch([
    db
      .prepare(
        "UPDATE profiles SET password_hash = ?, email_verified = 1, updated_at = datetime('now') WHERE id = ?"
      )
      .bind(pwHash, profile.id),
    db
      .prepare(
        "INSERT INTO platform_settings (key, value, updated_at) VALUES ('admin_password_claimed', '1', datetime('now')) ON CONFLICT(key) DO UPDATE SET value = '1', updated_at = datetime('now')"
      ),
  ]);

  const updated = await db.prepare("SELECT * FROM profiles WHERE id = ?").bind(profile.id).first<ProfileRow>();
  if (updated) {
    await createSessionCookie(updated);
  }

  await logAudit(profile.id, "admin.password_claimed_once", "profile", profile.id);

  return NextResponse.json({
    ok: true,
    redirectTo: roleHomePath("admin", parsed.data.locale),
  });
}
