import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady, getEnvVar } from "@/lib/db/client";
import type { ProfileRow } from "@/lib/db/types";
import { randomToken, sha256Hex } from "@/lib/auth/crypto";
import { getAppBaseUrl, sendNotificationEmail } from "@/lib/notifications";
import { isSameOriginRequest } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { generateId } from "@/lib/utils";

export const runtime = "edge";

const schema = z.object({
  email: z.string().email(),
  type: z.enum(["magic_link", "password_reset"]),
  locale: z.enum(["en", "es", "he", "ru"]).optional().default("en"),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  if (!checkRateLimit(`token:${ip}`, 10, 60_000).allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait." }, { status: 429 });
  }

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const db = await ensureDatabaseReady();
  const email = parsed.data.email.trim().toLowerCase();
  const profile = await db
    .prepare("SELECT * FROM profiles WHERE email = ? AND deleted_at IS NULL")
    .bind(email)
    .first<ProfileRow>();

  const genericResponse = {
    ok: true,
    message: "If an account exists for that email, check your inbox for a secure link.",
  };

  if (!profile) {
    return NextResponse.json(genericResponse);
  }

  const rawToken = randomToken(24);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  await db
    .prepare("INSERT INTO auth_tokens (id, user_id, token_hash, type, expires_at) VALUES (?, ?, ?, ?, ?)")
    .bind(generateId("tok"), profile.id, tokenHash, parsed.data.type, expiresAt)
    .run();

  const baseUrl = getAppBaseUrl(request.url);
  const link =
    parsed.data.type === "magic_link"
      ? `${baseUrl}/api/auth/verify?token=${rawToken}&type=magic_link&locale=${parsed.data.locale}`
      : `${baseUrl}/${parsed.data.locale}/auth/reset-password?token=${rawToken}`;

  const mail = await sendNotificationEmail({
    to: email,
    subject:
      parsed.data.type === "magic_link"
        ? "Your ColomBase Magic Login Link"
        : "Reset your ColomBase Password",
    html: `<p>Click here to continue: <a href="${link}">${link}</a> (expires in 30 minutes).</p>`,
  });

  const allowDemoLinks =
    getEnvVar("ALLOW_DEMO_AUTH_LINKS") === "true" &&
    profile.role !== "admin" &&
    mail.mode === "demo";

  return NextResponse.json({
    ...genericResponse,
    demoLink: allowDemoLinks ? link : undefined,
  });
}
