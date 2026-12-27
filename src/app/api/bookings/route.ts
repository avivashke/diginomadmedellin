import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/session";
import { getCommissionRateBps, logAudit } from "@/lib/db/queries";
import { calculateCommission, createPayPalOrder, isPayPalConfigured } from "@/lib/payments";
import { getAppBaseUrl } from "@/lib/notifications";
import { enqueueLeadNotification } from "@/lib/notifications/lead-queue";
import { generateId } from "@/lib/utils";

export const runtime = "edge";

const createBookingSchema = z.object({
  bookingType: z.enum(["booking", "quote", "bundle"]),
  providerId: z.string().optional(),
  serviceId: z.string().optional(),
  bundleId: z.string().optional(),
  preferredDate: z.string().max(40).optional(),
  notes: z.string().trim().min(4).max(1500),
  locale: z.enum(["en", "es", "he", "ru"]).optional().default("he"),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const db = await ensureDatabaseReady();
  const rows =
    user.role === "admin"
      ? await db
          .prepare("SELECT id, title, booking_type, status, amount_cents, created_at FROM bookings ORDER BY created_at DESC LIMIT 50")
          .all()
      : await db
          .prepare(
            `SELECT b.id, b.title, b.booking_type, b.status, b.amount_cents, b.created_at
             FROM bookings b
             LEFT JOIN providers p ON p.id = b.provider_id
             WHERE b.customer_id = ? OR p.user_id = ?
             ORDER BY b.created_at DESC
             LIMIT 50`
          )
          .bind(user.id, user.id)
          .all();

  return NextResponse.json({ bookings: rows.results ?? [] });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in to submit a request." }, { status: 401 });

  const body = await request.json();
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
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
    title = `Quote Request: ${prov.display_name}`;
    amountCents = prov.starting_price_cents;
  } else {
    return NextResponse.json({ error: "Select a service, provider, or bundle." }, { status: 400 });
  }

  const breakdown = calculateCommission(amountCents, rateBps);
  const bookingId = generateId("bk");

  // Direct Quote / Lead by default; if PayPal is configured and user chose fixed booking/bundle, initiate PayPal Checkout
  await db
    .prepare(
      `INSERT INTO bookings (
        id, customer_id, provider_id, service_id, bundle_id, booking_type, title, notes,
        preferred_date, amount_cents, commission_rate_bps, platform_fee_cents,
        provider_payout_cents, status, escrow_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', 'unpaid')`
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
      breakdown.providerPayoutCents
    )
    .run();

  // Initial message in thread
  await db
    .prepare("INSERT INTO messages (id, booking_id, sender_id, body) VALUES (?, ?, ?, ?)")
    .bind(generateId("msg"), bookingId, user.id, parsed.data.notes.trim())
    .run();

  await logAudit(user.id, "booking.create", "booking", bookingId, {
    bookingType: parsed.data.bookingType,
    amountCents: breakdown.amountCents,
  });

  if (parsed.data.bookingType !== "quote" && breakdown.amountCents > 0 && isPayPalConfigured()) {
    const baseUrl = getAppBaseUrl(request.url);
    const order = await createPayPalOrder({
      bookingId,
      title,
      amountCents: breakdown.amountCents,
      returnUrl: `${baseUrl}/api/payments/paypal?bookingId=${bookingId}&locale=${parsed.data.locale}`,
      cancelUrl: `${baseUrl}/${parsed.data.locale}/bookings/${bookingId}?payment=cancelled`,
    });
    // Save the order id so the return callback can check the returned order.
    await db
      .prepare("UPDATE bookings SET paypal_order_id = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(order.orderId, bookingId)
      .run();
    return NextResponse.json({ ok: true, bookingId, paypalApproveUrl: order.approveUrl });
  }

  // Direct quote mode: store a dry-run provider notification. It is rendered from a
  // template and saved with status 'dry_run'. Nothing is sent to any provider.
  if (!isPayPalConfigured() && providerId) {
    try {
      const recipient = await db
        .prepare(
          "SELECT p.display_name, u.email AS provider_email FROM providers p JOIN profiles u ON u.id = p.user_id WHERE p.id = ?"
        )
        .bind(providerId)
        .first<{ display_name: string; provider_email: string | null }>();
      const baseUrl = getAppBaseUrl(request.url);
      const queued = await enqueueLeadNotification(db, {
        bookingId,
        title,
        bookingType: parsed.data.bookingType,
        locale: parsed.data.locale,
        customerName: user.full_name,
        customerEmail: user.email,
        providerName: recipient?.display_name ?? null,
        providerEmail: recipient?.provider_email ?? null,
        preferredDate: parsed.data.preferredDate ?? null,
        notes: parsed.data.notes.trim(),
        bookingUrl: `${baseUrl}/${parsed.data.locale}/bookings/${bookingId}`,
      });
      await logAudit(user.id, "notification.dry_run_queued", "booking", bookingId, {
        notificationId: queued.id,
        templateKey: queued.templateKey,
      });
    } catch {
      // The dry-run queue must never block a booking request.
    }
  }

  return NextResponse.json({ ok: true, bookingId });
}
