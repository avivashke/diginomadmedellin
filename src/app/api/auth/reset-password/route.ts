import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { hashPassword, sha256Hex } from "@/lib/auth/crypto";

export const runtime = "edge";

const schema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  const db = await ensureDatabaseReady();
  const tokenHash = await sha256Hex(parsed.data.token);
  const record = await db
    .prepare("SELECT * FROM auth_tokens WHERE token_hash = ? AND type = 'password_reset' AND used_at IS NULL")
    .bind(tokenHash)
    .first<{ id: string; user_id: string; expires_at: string }>();

  if (!record || new Date(record.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "This reset link is invalid or expired." }, { status: 400 });
  }

  const newHash = await hashPassword(parsed.data.password);
  await db.batch([
    db.prepare("UPDATE auth_tokens SET used_at = datetime('now') WHERE id = ?").bind(record.id),
    db
      .prepare("UPDATE profiles SET password_hash = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(newHash, record.user_id),
  ]);

  return NextResponse.json({ ok: true });
}
