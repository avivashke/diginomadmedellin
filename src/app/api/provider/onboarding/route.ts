import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/session";
import { enforceApiRateLimit, isSameOriginRequest } from "@/lib/security/csrf";
import { MAX_UPLOAD_BYTES, validateDocumentUpload } from "@/lib/security/rate-limit";
import { generateId, slugify } from "@/lib/utils";
import { logAudit } from "@/lib/db/queries";

export const runtime = "edge";

function decodedBase64Bytes(dataUrlOrBase64: string): number {
  const raw = dataUrlOrBase64.includes(",") ? dataUrlOrBase64.split(",")[1] ?? "" : dataUrlOrBase64;
  const clean = raw.replace(/\s+/g, "");
  const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

const onboardingSchema = z.object({
  displayName: z.string().min(2).max(100),
  headline: z.string().min(8).max(160),
  bio: z.string().min(20).max(2000),
  categoryId: z.string().min(2),
  neighborhoodId: z.string().min(2),
  languages: z.array(z.enum(["en", "es", "he", "ru"])).min(1),
  startingPriceUsd: z.number().min(10).max(50000),
  responseTimeHours: z.number().min(1).max(72).default(4),
  availabilityNote: z.string().min(3).max(160).default("Mon-Fri 9:00-18:00 COT"),
  whatsappPhone: z.string().max(40).optional(),
  firstServiceTitle: z.string().min(4).max(120),
  firstServiceDescription: z.string().min(10).max(600),
  firstServiceDuration: z.string().min(2).max(60).default("Fixed package"),
  document: z
    .object({
      docType: z.enum(["cedula", "license", "reference", "other"]),
      fileName: z.string(),
      mimeType: z.string(),
      sizeBytes: z.number(),
      dataBase64: z.string(),
    })
    .optional(),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  if (!enforceApiRateLimit(request, "onboarding", 15, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "provider" && user.role !== "admin") {
    return NextResponse.json({ error: "Provider account required." }, { status: 403 });
  }

  const body = await request.json();
  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid onboarding details." },
      { status: 400 }
    );
  }

  if (parsed.data.document) {
    const actualBytes = decodedBase64Bytes(parsed.data.document.dataBase64);
    if (actualBytes <= 0 || actualBytes > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Document payload exceeds the 5 MB limit." }, { status: 413 });
    }
    const check = validateDocumentUpload({
      fileName: parsed.data.document.fileName,
      mimeType: parsed.data.document.mimeType,
      sizeBytes: actualBytes,
    });
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
  }

  const db = await ensureDatabaseReady();
  const existing = await db
    .prepare("SELECT id FROM providers WHERE user_id = ?")
    .bind(user.id)
    .first<{ id: string }>();

  const providerId = existing?.id ?? generateId("prov");
  const slug = `${slugify(parsed.data.displayName)}-${providerId.slice(-5)}`;
  const priceCents = Math.round(parsed.data.startingPriceUsd * 100);

  if (existing) {
    await db
      .prepare(
        `UPDATE providers
         SET display_name = ?, headline = ?, bio = ?, category_id = ?, neighborhood_id = ?,
             languages_json = ?, starting_price_cents = ?, response_time_hours = ?,
             availability_note = ?, whatsapp_phone = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(
        parsed.data.displayName.trim(),
        parsed.data.headline.trim(),
        parsed.data.bio.trim(),
        parsed.data.categoryId,
        parsed.data.neighborhoodId,
        JSON.stringify(parsed.data.languages),
        priceCents,
        parsed.data.responseTimeHours,
        parsed.data.availabilityNote.trim(),
        parsed.data.whatsappPhone ?? null,
        providerId
      )
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO providers (
          id, user_id, slug, display_name, headline, bio, city_id, neighborhood_id, category_id,
          languages_json, status, verified_badge, response_time_hours, starting_price_cents,
          availability_note, whatsapp_phone
        ) VALUES (?, ?, ?, ?, ?, ?, 'city_medellin', ?, ?, ?, 'pending', 0, ?, ?, ?, ?)`
      )
      .bind(
        providerId,
        user.id,
        slug,
        parsed.data.displayName.trim(),
        parsed.data.headline.trim(),
        parsed.data.bio.trim(),
        parsed.data.neighborhoodId,
        parsed.data.categoryId,
        JSON.stringify(parsed.data.languages),
        parsed.data.responseTimeHours,
        priceCents,
        parsed.data.availabilityNote.trim(),
        parsed.data.whatsappPhone ?? null
      )
      .run();

    await db
      .prepare(
        `INSERT INTO services (id, provider_id, title, description, price_cents, duration_label, pricing_type, active)
         VALUES (?, ?, ?, ?, ?, ?, 'fixed', 1)`
      )
      .bind(
        generateId("svc"),
        providerId,
        parsed.data.firstServiceTitle.trim(),
        parsed.data.firstServiceDescription.trim(),
        priceCents,
        parsed.data.firstServiceDuration.trim()
      )
      .run();
  }

  if (parsed.data.document) {
    await db
      .prepare(
        `INSERT INTO provider_documents (id, provider_id, doc_type, file_name, mime_type, size_bytes, data_base64, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
      )
      .bind(
        generateId("doc"),
        providerId,
        parsed.data.document.docType,
        parsed.data.document.fileName,
        parsed.data.document.mimeType,
        parsed.data.document.sizeBytes,
        parsed.data.document.dataBase64
      )
      .run();
  }

  await logAudit(user.id, "provider.onboarding.submit", "provider", providerId);
  return NextResponse.json({ ok: true, providerId });
}
