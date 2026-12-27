import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import type { ProfileRow } from "@/lib/db/types";
import { verifyPassword } from "@/lib/auth/crypto";
import { createSessionCookie, roleHomePath } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isSameOriginRequest } from "@/lib/security/csrf";
import { logAudit } from "@/lib/db/queries";

export const runtime = "edge";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  locale: z.enum(["en", "es", "he", "ru"]).optional().default("en"),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  const rl = checkRateLimit(`login:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many login attempts. Try again shortly." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid email and password." }, { status: 400 });
    }

    const db = await ensureDatabaseReady();
    const email = parsed.data.email.trim().toLowerCase();
    const profile = await db
      .prepare("SELECT * FROM profiles WHERE email = ? AND deleted_at IS NULL")
      .bind(email)
      .first<ProfileRow>();

    if (!profile) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (profile.password_hash === "UNCLAIMED") {
      return NextResponse.json(
        {
          error: "Admin password has not been set yet. Complete the one-time Admin Setup.",
          needsAdminSetup: true,
        },
        { status: 409 }
      );
    }

    const ok = await verifyPassword(parsed.data.password, profile.password_hash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createSessionCookie(profile);
    await logAudit(profile.id, "auth.login", "profile", profile.id);

    return NextResponse.json({
      ok: true,
      role: profile.role,
      redirectTo: roleHomePath(profile.role, parsed.data.locale),
    });
  } catch {
    return NextResponse.json(
      { error: "Login failed" },
      { status: 500 }
    );
  }
}
