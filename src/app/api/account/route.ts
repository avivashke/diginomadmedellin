import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { clearSessionCookie, createSessionCookie, getCurrentUser } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/crypto";
import type { ProfileRow } from "@/lib/db/types";
import { logAudit } from "@/lib/db/queries";
import { isSameOriginRequest } from "@/lib/security/csrf";

export const runtime = "edge";

// GDPR / Colombian Habeas Data export (JSON)
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await ensureDatabaseReady();
  const [bookings, messages, reviews, provider] = await Promise.all([
    db.prepare("SELECT * FROM bookings WHERE customer_id = ?").bind(user.id).all(),
    db.prepare("SELECT * FROM messages WHERE sender_id = ?").bind(user.id).all(),
    db.prepare("SELECT * FROM reviews WHERE customer_id = ?").bind(user.id).all(),
    db.prepare("SELECT * FROM providers WHERE user_id = ?").bind(user.id).first(),
  ]);

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    profile: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      preferred_language: user.preferred_language,
      phone: user.phone,
      email_verified: Boolean(user.email_verified),
      created_at: user.created_at,
    },
    provider: provider ?? null,
    bookings: bookings.results ?? [],
    messages: messages.results ?? [],
    reviews: reviews.results ?? [],
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="nomadhub-data-${user.id}.json"`,
    },
  });
}

const updateSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  preferredLanguage: z.enum(["en", "es", "he", "ru"]).optional(),
  phone: z.string().max(40).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const db = await ensureDatabaseReady();
  let newHash = user.password_hash;

  if (parsed.data.newPassword) {
    if (!parsed.data.currentPassword) {
      return NextResponse.json({ error: "Current password is required." }, { status: 400 });
    }
    const valid = await verifyPassword(parsed.data.currentPassword, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }
    newHash = await hashPassword(parsed.data.newPassword);
  }

  await db
    .prepare(
      `UPDATE profiles
       SET full_name = ?, preferred_language = ?, phone = ?, password_hash = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(
      parsed.data.fullName?.trim() ?? user.full_name,
      parsed.data.preferredLanguage ?? user.preferred_language,
      parsed.data.phone ?? user.phone,
      newHash,
      user.id
    )
    .run();

  const updated = await db.prepare("SELECT * FROM profiles WHERE id = ?").bind(user.id).first<ProfileRow>();
  if (updated) await createSessionCookie(updated);
  await logAudit(user.id, "account.update", "profile", user.id);

  return NextResponse.json({ ok: true });
}

// Amendment 13 & Habeas Data permanent deletion / anonymization
export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await ensureDatabaseReady();
  const anonEmail = `deleted_${user.id}@anonymized.nomadhub.local`;
  const provider = await db
    .prepare("SELECT id FROM providers WHERE user_id = ?")
    .bind(user.id)
    .first<{ id: string }>();

  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `UPDATE profiles
         SET email = ?, full_name = 'Deleted User', phone = NULL, deleted_at = datetime('now'), updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(anonEmail, user.id),
    db
      .prepare("UPDATE providers SET status = 'suspended', available = 0, whatsapp_phone = NULL WHERE user_id = ?")
      .bind(user.id),
    db
      .prepare("UPDATE bookings SET notes = '[REDACTED]' WHERE customer_id = ?")
      .bind(user.id),
    db
      .prepare("UPDATE messages SET body = '[REDACTED]' WHERE sender_id = ?")
      .bind(user.id),
    db
      .prepare("DELETE FROM auth_tokens WHERE user_id = ?")
      .bind(user.id),
  ];

  if (provider) {
    stmts.push(
      db.prepare("DELETE FROM provider_documents WHERE provider_id = ?").bind(provider.id)
    );
  }

  await db.batch(stmts);

  await logAudit(user.id, "account.delete", "profile", user.id);
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
