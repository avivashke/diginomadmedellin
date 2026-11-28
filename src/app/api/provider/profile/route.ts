import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/session";
import { generateId } from "@/lib/utils";

export const runtime = "edge";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_profile"),
    displayName: z.string().min(2).max(100),
    headline: z.string().min(5).max(160),
    bio: z.string().min(10).max(2000),
    availabilityNote: z.string().min(2).max(160),
    available: z.boolean(),
    responseTimeHours: z.number().min(1).max(72),
  }),
  z.object({
    action: z.literal("add_service"),
    title: z.string().min(3).max(120),
    description: z.string().min(8).max(600),
    priceUsd: z.number().min(5).max(50000),
    durationLabel: z.string().min(2).max(60),
    pricingType: z.enum(["fixed", "quote"]).default("fixed"),
  }),
  z.object({
    action: z.literal("delete_service"),
    serviceId: z.string().min(2),
  }),
]);

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await ensureDatabaseReady();
  const provider = await db
    .prepare("SELECT id FROM providers WHERE user_id = ?")
    .bind(user.id)
    .first<{ id: string }>();
  if (!provider) {
    return NextResponse.json({ error: "Complete onboarding first." }, { status: 404 });
  }

  const body = await request.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }

  if (parsed.data.action === "update_profile") {
    await db
      .prepare(
        `UPDATE providers
         SET display_name = ?, headline = ?, bio = ?, availability_note = ?,
             available = ?, response_time_hours = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(
        parsed.data.displayName.trim(),
        parsed.data.headline.trim(),
        parsed.data.bio.trim(),
        parsed.data.availabilityNote.trim(),
        parsed.data.available ? 1 : 0,
        parsed.data.responseTimeHours,
        provider.id
      )
      .run();
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "add_service") {
    const priceCents = Math.round(parsed.data.priceUsd * 100);
    await db
      .prepare(
        `INSERT INTO services (id, provider_id, title, description, price_cents, duration_label, pricing_type, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .bind(
        generateId("svc"),
        provider.id,
        parsed.data.title.trim(),
        parsed.data.description.trim(),
        priceCents,
        parsed.data.durationLabel.trim(),
        parsed.data.pricingType
      )
      .run();

    // Update starting price to lowest active service
    const minRow = await db
      .prepare("SELECT MIN(price_cents) AS m FROM services WHERE provider_id = ? AND active = 1")
      .bind(provider.id)
      .first<{ m: number | null }>();
    if (minRow?.m) {
      await db
        .prepare("UPDATE providers SET starting_price_cents = ? WHERE id = ?")
        .bind(minRow.m, provider.id)
        .run();
    }
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "delete_service") {
    await db
      .prepare("UPDATE services SET active = 0 WHERE id = ? AND provider_id = ?")
      .bind(parsed.data.serviceId, provider.id)
      .run();
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
