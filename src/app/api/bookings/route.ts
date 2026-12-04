import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/session";
import { getCommissionRateBps, logAudit } from "@/lib/db/queries";
import { calculateCommission, getPaymentProvider } from "@/lib/payments";
import { enforceApiRateLimit, isSameOriginRequest } from "@/lib/security/csrf";
import { generateId } from "@/lib/utils";

export const runtime = "edge";

const createBookingSchema = z.object({
  bookingType: z.enum(["booking", "quote", "bundle"]),
  providerId: z.string().optional(),
  serviceId: z.string().optional(),
  bundleId: z.string().optional(),
  preferredDate: z.string().max(40).optional(),
  notes: z.string().min(4).max(1500),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  if (!enforceApiRateLimit(request, "bookings", 20, 60_000)) {
    return NextResponse.json({ error: "Too many booking requests. Please wait." }, { status: 429 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in to book a service." }, { status: 401 });

  const body = await request.json();
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid booking request." }, { status: 400 });
  }

  const db = await ensureDatabaseReady();
  const rateBps = await getCommissionRateBps();

  let title = "Service Request";
  let amountCents = 0;
  let providerId: string | null = parsed.data.providerId ?? null;
  const serviceId: string | null = parsed.data.serviceId ?? null;
  const bundleId: string | null = parsed.data.bundleId ?? null;

  if (parsed.data.bookingType === "bundle" && bundleId) {
    const bundle = await db
      .prepare("SELECT * FROM bundles WHERE id = ? AND active = 1")
      .bind(bundleId)
      .first<{ id: string; title_en: string; price_cents: number }>();
    if (!bundle) return NextResponse.json({ error: "Bundle not found." }, { status: 404 });
    title = `Bundle: ${bundle.title_en}`;
    amountCents = bundle.price_cents;
    // Assign default concierge provider if available
    const concierge = await db
      .prepare("SELECT id FROM providers WHERE status = 'approved' ORDER BY rating_avg DESC LIMIT 1")
      .first<{ id: string }>();
    providerId = concierge?.id ?? null;
  } else if (serviceId) {
    const svc = await db
      .prepare("SELECT * FROM services WHERE id = ? AND active = 1")
      .bind(serviceId)
      .first<{ id: string; provider_id: string; title: string; price_cents: number }>();
    if (!svc) return NextResponse.json({ error: "Service not found." }, { status: 404 });
    title = svc.title;
    amountCents = svc.price_cents;
    providerId = svc.provider_id;
  } else if (providerId) {
    const prov = await db
      .prepare("SELECT id, display_name, starting_price_cents FROM providers WHERE id = ? AND status = 'approved'")
      .bind(providerId)
      .first<{ id: string; display_name: string; starting_price_cents: number }>();
    if (!prov) return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    title = `Custom Quote: ${prov.display_name}`;
    amountCents = prov.starting_price_cents;
  } else {
    return NextResponse.json({ error: "Select a service, provider, or bundle." }, { status: 400 });
  }

  const breakdown = calculateCommission(amountCents, rateBps);
  const bookingId = generateId("bk");
  const isInstantEscrow = parsed.data.bookingType !== "quote" && amountCents > 0;
  const status = isInstantEscrow ? "confirmed" : "requested";
  const escrowStatus = isInstantEscrow ? "held" : "unpaid";
  const autoReleaseAt = isInstantEscrow
    ? new Date(Date.now() + 14 * 86400_000).toISOString()
    : null;

  await db
    .prepare(
      `INSERT INTO bookings (
        id, customer_id, provider_id, service_id, bundle_id, booking_type, title, notes,
        preferred_date, amount_cents, commission_rate_bps, platform_fee_cents,
        provider_payout_cents, status, escrow_status, auto_release_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      bookingId,
      user.id,
      providerId,
      serviceId,
      bundleId,
      parsed.data.bookingType,
      title,
      parsed.data.notes.trim(),
      parsed.data.preferredDate ?? null,
      breakdown.amountCents,
      breakdown.commissionRateBps,
      breakdown.platformFeeCents,
      breakdown.providerPayoutCents,
      status,
      escrowStatus,
      autoReleaseAt
    )
    .run();

  if (isInstantEscrow) {
    const paymentProvider = getPaymentProvider();
    const capture = await paymentProvider.captureEscrow({
      bookingId,
      amountCents: breakdown.amountCents,
      platformFeeCents: breakdown.platformFeeCents,
      customerEmail: user.email,
    });
    await db
      .prepare(
        `INSERT INTO payments (id, booking_id, provider_name, external_id, amount_cents, platform_fee_cents, status)
         VALUES (?, ?, ?, ?, ?, ?, 'captured')`
      )
      .bind(
        generateId("pay"),
        bookingId,
        capture.providerName,
        capture.externalId,
        breakdown.amountCents,
        breakdown.platformFeeCents
      )
      .run();
  }

  // Initial message in thread
  await db
    .prepare("INSERT INTO messages (id, booking_id, sender_id, body) VALUES (?, ?, ?, ?)")
    .bind(generateId("msg"), bookingId, user.id, parsed.data.notes.trim())
    .run();

  await logAudit(user.id, "booking.create", "booking", bookingId, {
    bookingType: parsed.data.bookingType,
    amountCents: breakdown.amountCents,
  });

  return NextResponse.json({ ok: true, bookingId });
}
