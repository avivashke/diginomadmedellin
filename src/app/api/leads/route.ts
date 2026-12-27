import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { ensureDatabaseReady, getEnvVar } from "@/lib/db/client";
import { logAudit } from "@/lib/db/queries";
import type { LeadInquiryRow } from "@/lib/db/types";
import { getAppBaseUrl } from "@/lib/notifications";
import { enqueueNotification } from "@/lib/notifications/queue";
import { enforceApiRateLimit, isSameOriginRequest } from "@/lib/security/csrf";
import { formatUsd, generateId } from "@/lib/utils";

export const runtime = "edge";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const db = await ensureDatabaseReady();
  const rows = await db
    .prepare(
      `SELECT l.*, p.display_name AS provider_name
       FROM lead_inquiries l
       LEFT JOIN providers p ON p.id = l.provider_id
       ORDER BY l.created_at DESC
       LIMIT 50`
    )
    .all<LeadInquiryRow>();

  return NextResponse.json({ leads: rows.results ?? [] });
}

const MAX_LEAD_BODY_BYTES = 8192;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const leadSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  whatsappPhone: z.string().trim().max(40).optional(),
  inquiryType: z.enum(["quote", "booking", "bundle"]).default("quote"),
  providerId: z.string().trim().max(80).optional(),
  serviceId: z.string().trim().max(80).optional(),
  bundleId: z.string().trim().max(80).optional(),
  preferredDate: z.string().trim().max(40).optional(),
  notes: z.string().trim().min(4).max(1500),
  locale: z.enum(["en", "es", "he", "ru"]).optional().default("he"),
  // Honeypot fields — legitimate clients leave these empty
  website: z.string().max(200).optional(),
  honeypot: z.string().max(200).optional(),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  if (!enforceApiRateLimit(request, "leads", 10, 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please try again in a minute." }, { status: 429 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_LEAD_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    const rawText = await request.text();
    if (new TextEncoder().encode(rawText).byteLength > MAX_LEAD_BODY_BYTES) {
      return NextResponse.json({ error: "Payload too large." }, { status: 413 });
    }
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  try {
    const parsed = leadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please complete all required fields." },
        { status: 400 }
      );
    }

    if (parsed.data.website?.trim() || parsed.data.honeypot?.trim()) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const db = await ensureDatabaseReady();
    let title = "Medellín Concierge Inquiry";
    let estimatedCents = 0;
    let providerId: string | null = parsed.data.providerId ?? null;
    const serviceId: string | null = parsed.data.serviceId ?? null;
    const bundleId: string | null = parsed.data.bundleId ?? null;

    if (bundleId) {
      const bundle = await db
        .prepare("SELECT id, title_en, price_cents FROM bundles WHERE id = ? AND active = 1")
        .bind(bundleId)
        .first<{ id: string; title_en: string; price_cents: number }>();
      if (!bundle) return NextResponse.json({ error: "Bundle not found." }, { status: 404 });
      title = `Bundle Inquiry: ${bundle.title_en}`;
      estimatedCents = bundle.price_cents;
    } else if (serviceId) {
      const svc = await db
        .prepare("SELECT id, provider_id, title, price_cents FROM services WHERE id = ? AND active = 1")
        .bind(serviceId)
        .first<{ id: string; provider_id: string; title: string; price_cents: number }>();
      if (!svc) return NextResponse.json({ error: "Service not found." }, { status: 404 });
      title = `Service Inquiry: ${svc.title}`;
      estimatedCents = svc.price_cents;
      providerId = svc.provider_id;
    } else if (providerId) {
      const prov = await db
        .prepare("SELECT id, display_name, starting_price_cents FROM providers WHERE id = ? AND status = 'approved'")
        .bind(providerId)
        .first<{ id: string; display_name: string; starting_price_cents: number }>();
      if (!prov) return NextResponse.json({ error: "Provider not found." }, { status: 404 });
      title = `Quote Request: ${prov.display_name}`;
      estimatedCents = prov.starting_price_cents;
    }

    const leadId = generateId("lead");
    const cleanEmail = parsed.data.email.trim().toLowerCase();
    const cleanName = parsed.data.fullName.trim();
    const cleanWa = parsed.data.whatsappPhone?.trim() || null;

    await db
      .prepare(
        `INSERT INTO lead_inquiries (
          id, full_name, email, whatsapp_phone, provider_id, service_id, bundle_id,
          inquiry_type, title, notes, preferred_date, locale, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`
      )
      .bind(
        leadId,
        cleanName,
        cleanEmail,
        cleanWa,
        providerId,
        serviceId,
        bundleId,
        parsed.data.inquiryType,
        title,
        parsed.data.notes.trim(),
        parsed.data.preferredDate ?? null,
        parsed.data.locale
      )
      .run();

    await logAudit(null, "lead.create", "lead_inquiry", leadId, {
      title,
      email: cleanEmail,
      estimatedCents,
    });

    const safeTitle = escapeHtml(title);
    const safeName = escapeHtml(cleanName);
    const safeEmail = escapeHtml(cleanEmail);
    const safeWa = escapeHtml(cleanWa ?? "Not provided");
    const safeDate = escapeHtml(parsed.data.preferredDate ?? "Flexible");
    const safeNotes = escapeHtml(parsed.data.notes.trim());

    const baseUrl = getAppBaseUrl(request.url);
    const adminRecipient = getEnvVar("ADMIN_EMAIL")?.trim() || "admin-inbox";

    await Promise.all([
      enqueueNotification(db, {
        channel: "email",
        recipient: adminRecipient,
        replyTo: cleanEmail,
        subject: `[ColomBase Lead] ${title} — ${cleanName}`,
        entityType: "lead_inquiry",
        entityId: leadId,
        bodyHtml: `
          <h2>New ColomBase Lead (${leadId})</h2>
          <p><strong>Request:</strong> ${safeTitle} (${estimatedCents > 0 ? formatUsd(estimatedCents) : "Custom quote"})</p>
          <p><strong>Customer:</strong> ${safeName} (${safeEmail})</p>
          <p><strong>WhatsApp / Phone:</strong> ${safeWa}</p>
          <p><strong>Preferred Date:</strong> ${safeDate}</p>
          <p><strong>Notes:</strong><br/>${safeNotes}</p>
          <p><a href="${baseUrl}/he/admin">Open Admin Control Center →</a></p>
        `,
      }),
      enqueueNotification(db, {
        channel: "email",
        recipient: cleanEmail,
        subject: `We received your ColomBase request: ${title}`,
        entityType: "lead_inquiry",
        entityId: leadId,
        bodyHtml: `
          <p>Hi ${safeName},</p>
          <p>Thank you for submitting your request on <strong>ColomBase</strong> (<code>${leadId}</code>) for <strong>${safeTitle}</strong>.</p>
          <p>Our Medellín coordination team is reviewing your details and will reply by email${cleanWa ? " / WhatsApp" : ""} with availability and next steps.</p>
          <p>Want to track messages and quotes in your dashboard? <a href="${baseUrl}/${parsed.data.locale}/auth/signup">Create a free ColomBase account</a> using this email address.</p>
        `,
      }),
    ]);

    return NextResponse.json({ ok: true, leadId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not submit inquiry." },
      { status: 500 }
    );
  }
}
