import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady, getEnvVar } from "@/lib/db/client";
import type { ProfileRow } from "@/lib/db/types";
import { hashPassword, randomToken, sha256Hex } from "@/lib/auth/crypto";
import { createSessionCookie } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isSameOriginRequest } from "@/lib/security/csrf";
import { getAppBaseUrl, sendNotificationEmail } from "@/lib/notifications";
import { logAudit } from "@/lib/db/queries";
import { generateId } from "@/lib/utils";

export const runtime = "edge";

// Admin role can NEVER be self-assigned via signup
const signupSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  preferredLanguage: z.enum(["en", "es", "he", "ru"]).default("en"),
  role: z.enum(["customer", "provider"]).default("customer"),
  consentAccepted: z.boolean().optional(),
  marketingOptIn: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  const rl = checkRateLimit(`signup:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many signup attempts. Please wait a minute." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid signup details." },
        { status: 400 }
      );
    }

    const db = await ensureDatabaseReady();
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await db.prepare("SELECT id FROM profiles WHERE email = ?").bind(email).first();
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const userId = generateId("usr");
    const pwHash = await hashPassword(parsed.data.password);

    await db
      .prepare(
        `INSERT INTO profiles (id, email, password_hash, role, full_name, preferred_language, email_verified)
         VALUES (?, ?, ?, ?, ?, ?, 0)`
      )
      .bind(userId, email, pwHash, parsed.data.role, parsed.data.fullName.trim(), parsed.data.preferredLanguage)
      .run();

    // Generate email verification token
    const rawToken = randomToken(24);
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    await db
      .prepare(
        "INSERT INTO auth_tokens (id, user_id, token_hash, type, expires_at) VALUES (?, ?, ?, 'verify_email', ?)"
      )
      .bind(generateId("tok"), userId, tokenHash, expiresAt)
      .run();

    const baseUrl = getAppBaseUrl(request.url);
    const verifyUrl = `${baseUrl}/api/auth/verify?token=${rawToken}&type=verify_email&locale=${parsed.data.preferredLanguage}`;

    const mail = await sendNotificationEmail({
      to: email,
      subject: "Verify your ColomBase email",
      html: `<p>Hi ${parsed.data.fullName},</p><p>Verify your email: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
    });

    const profile = await db
      .prepare("SELECT * FROM profiles WHERE id = ?")
      .bind(userId)
      .first<ProfileRow>();
    if (profile) {
      await createSessionCookie(profile);
    }

    await logAudit(userId, "auth.signup", "profile", userId, {
      role: parsed.data.role,
      marketingOptIn: Boolean(parsed.data.marketingOptIn),
    });

    const redirectTo =
      parsed.data.role === "provider"
        ? `/${parsed.data.preferredLanguage}/provider/onboarding`
        : `/${parsed.data.preferredLanguage}/dashboard`;

    const allowDemoVerify =
      getEnvVar("ALLOW_DEMO_AUTH_LINKS") === "true" && mail.mode === "demo";

    return NextResponse.json({
      ok: true,
      redirectTo,
      emailMode: mail.mode,
      demoVerifyUrl: allowDemoVerify ? verifyUrl : undefined,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Signup failed" },
      { status: 500 }
    );
  }
}
