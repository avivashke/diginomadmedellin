import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/db/queries";
import { generateId, slugify } from "@/lib/utils";

export const runtime = "edge";

const adminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set_provider_status"),
    providerId: z.string().min(2),
    status: z.enum(["approved", "suspended", "pending"]),
  }),
  z.object({
    action: z.literal("set_commission"),
    commissionPercent: z.number().min(0).max(40),
  }),
  z.object({
    action: z.literal("create_bundle"),
    titleEn: z.string().min(4).max(120),
    titleEs: z.string().min(4).max(120),
    titleHe: z.string().min(2).max(120),
    descriptionEn: z.string().min(10).max(500),
    priceUsd: z.number().min(20).max(20000),
    items: z.array(z.string().min(3)).min(1),
  }),
  z.object({
    action: z.literal("toggle_bundle"),
    bundleId: z.string().min(2),
    active: z.boolean(),
  }),
  z.object({
    action: z.literal("create_category"),
    nameEn: z.string().min(2).max(80),
    nameEs: z.string().min(2).max(80),
    nameHe: z.string().min(2).max(80),
    descriptionEn: z.string().min(5).max(240),
  }),
]);

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin privileges required." }, { status: 403 });
  }

  const body = await request.json();
  const parsed = adminActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid admin action." }, { status: 400 });
  }

  const db = await ensureDatabaseReady();

  if (parsed.data.action === "set_provider_status") {
    const verified = parsed.data.status === "approved" ? 1 : 0;
    await db.batch([
      db
        .prepare("UPDATE providers SET status = ?, verified_badge = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(parsed.data.status, verified, parsed.data.providerId),
      db
        .prepare("UPDATE provider_documents SET status = ? WHERE provider_id = ?")
        .bind(parsed.data.status === "approved" ? "verified" : "pending", parsed.data.providerId),
    ]);
    await logAudit(user.id, "admin.provider_status", "provider", parsed.data.providerId, {
      status: parsed.data.status,
    });
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "set_commission") {
    const bps = Math.round(parsed.data.commissionPercent * 100);
    await db
      .prepare(
        "INSERT INTO platform_settings (key, value, updated_at) VALUES ('commission_rate_bps', ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
      )
      .bind(String(bps))
      .run();
    await logAudit(user.id, "admin.commission_update", "platform_settings", "commission_rate_bps", { bps });
    return NextResponse.json({ ok: true, bps });
  }

  if (parsed.data.action === "create_bundle") {
    const bundleId = generateId("bundle");
    const slug = `${slugify(parsed.data.titleEn)}-${bundleId.slice(-4)}`;
    const stmts: D1PreparedStatement[] = [
      db
        .prepare(
          `INSERT INTO bundles (id, slug, title_en, title_es, title_he, description_en, description_es, description_he, city_id, price_cents, active, featured)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'city_medellin', ?, 1, 1)`
        )
        .bind(
          bundleId,
          slug,
          parsed.data.titleEn.trim(),
          parsed.data.titleEs.trim(),
          parsed.data.titleHe.trim(),
          parsed.data.descriptionEn.trim(),
          parsed.data.descriptionEn.trim(),
          parsed.data.descriptionEn.trim(),
          Math.round(parsed.data.priceUsd * 100)
        ),
    ];
    parsed.data.items.forEach((label, idx) => {
      stmts.push(
        db
          .prepare(
            "INSERT INTO bundle_items (id, bundle_id, label_en, label_es, label_he, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
          )
          .bind(generateId("bi"), bundleId, label.trim(), label.trim(), label.trim(), idx + 1)
      );
    });
    await db.batch(stmts);
    await logAudit(user.id, "admin.bundle_create", "bundle", bundleId);
    return NextResponse.json({ ok: true, bundleId });
  }

  if (parsed.data.action === "toggle_bundle") {
    await db
      .prepare("UPDATE bundles SET active = ? WHERE id = ?")
      .bind(parsed.data.active ? 1 : 0, parsed.data.bundleId)
      .run();
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "create_category") {
    const catId = generateId("cat");
    const slug = slugify(parsed.data.nameEn);
    await db
      .prepare(
        `INSERT INTO categories (id, slug, name_en, name_es, name_he, description_en, icon, sort_order, active)
         VALUES (?, ?, ?, ?, ?, ?, 'briefcase', 99, 1)`
      )
      .bind(
        catId,
        slug,
        parsed.data.nameEn.trim(),
        parsed.data.nameEs.trim(),
        parsed.data.nameHe.trim(),
        parsed.data.descriptionEn.trim()
      )
      .run();
    await logAudit(user.id, "admin.category_create", "category", catId);
    return NextResponse.json({ ok: true, catId });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
