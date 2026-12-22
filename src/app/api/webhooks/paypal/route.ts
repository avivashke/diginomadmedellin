import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getAutoReleaseDays, logAudit } from "@/lib/db/queries";
import {
  isPayPalWebhookEnabled,
  verifyPayPalWebhookSignature,
  type PayPalWebhookHeaders,
} from "@/lib/payments";
import { generateId } from "@/lib/utils";

export const runtime = "edge";

type PayPalEvent = {
  id?: string;
  event_type?: string;
  resource?: Record<string, unknown>;
};

export function extractBookingIdFromCaptureResource(resource: Record<string, unknown>): string | null {
  if (typeof resource.custom_id === "string" && resource.custom_id) return resource.custom_id;
  const purchaseUnits = resource.purchase_units;
  if (Array.isArray(purchaseUnits)) {
    const first = purchaseUnits[0] as Record<string, unknown> | undefined;
    if (first && typeof first.reference_id === "string" && first.reference_id) {
      return first.reference_id;
    }
    if (first && typeof first.custom_id === "string" && first.custom_id) {
      return first.custom_id;
    }
  }
  return null;
}

export function extractCaptureAmount(resource: Record<string, unknown>): {
  currencyCode: string | null;
  value: string | null;
} {
  const direct = resource.amount as Record<string, unknown> | undefined;
  if (direct && typeof direct.currency_code === "string" && typeof direct.value === "string") {
    return { currencyCode: direct.currency_code, value: direct.value };
  }
  const purchaseUnits = resource.purchase_units;
  if (Array.isArray(purchaseUnits)) {
    const first = purchaseUnits[0] as Record<string, unknown> | undefined;
    const nested = first?.amount as Record<string, unknown> | undefined;
    if (nested && typeof nested.currency_code === "string" && typeof nested.value === "string") {
      return { currencyCode: nested.currency_code, value: nested.value };
    }
  }
  return { currencyCode: null, value: null };
}

// PayPal webhook: verify signature, then hold escrow for approved orders that
// were never captured by the browser return callback.
export async function POST(request: Request) {
  if (!isPayPalWebhookEnabled()) {
    return NextResponse.json({ error: "PayPal webhook is not enabled." }, { status: 503 });
  }

  const rawBody = await request.text();
  let event: PayPalEvent;
  try {
    event = JSON.parse(rawBody) as PayPalEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (!event || typeof event.id !== "string" || typeof event.event_type !== "string") {
    return NextResponse.json({ error: "Invalid webhook event." }, { status: 400 });
  }

  const headers: PayPalWebhookHeaders = {
    "paypal-auth-algo": request.headers.get("paypal-auth-algo"),
    "paypal-cert-url": request.headers.get("paypal-cert-url"),
    "paypal-transmission-id": request.headers.get("paypal-transmission-id"),
    "paypal-transmission-sig": request.headers.get("paypal-transmission-sig"),
    "paypal-transmission-time": request.headers.get("paypal-transmission-time"),
  };

  let verification: { valid: boolean; stub: boolean };
  try {
    verification = await verifyPayPalWebhookSignature({ headers, event });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook verification failed." },
      { status: 503 }
    );
  }
  if (!verification.valid) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  if (event.event_type !== "PAYMENT.CAPTURE.COMPLETED") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const resource = event.resource ?? {};
  const bookingId = extractBookingIdFromCaptureResource(resource);
  const captureId = typeof resource.id === "string" ? resource.id : null;
  if (!bookingId || !captureId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const db = await ensureDatabaseReady();
    const booking = await db
      .prepare(
        "SELECT id, customer_id, status, escrow_status, amount_cents, platform_fee_cents FROM bookings WHERE id = ?"
      )
      .bind(bookingId)
      .first<{
        id: string;
        customer_id: string;
        status: string;
        escrow_status: string;
        amount_cents: number;
        platform_fee_cents: number;
      }>();

    if (!booking) {
      return NextResponse.json({ ok: true, ignored: true });
    }
    if (booking.escrow_status !== "unpaid" || booking.status === "cancelled" || booking.status === "completed") {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    // The captured payment must be completed and match the booking amount in USD.
    if (typeof resource.status === "string" && resource.status !== "COMPLETED") {
      return NextResponse.json({ ok: true, ignored: true });
    }
    const capturedAmount = extractCaptureAmount(resource);
    const capturedCents = Math.round(Number(capturedAmount.value) * 100);
    if (
      capturedAmount.currencyCode !== "USD" ||
      !Number.isFinite(capturedCents) ||
      capturedCents !== booking.amount_cents
    ) {
      return NextResponse.json({ ok: true, ignored: true, reason: "amount_mismatch" });
    }

    const autoReleaseAt = new Date(Date.now() + (await getAutoReleaseDays()) * 86400_000).toISOString();
    const claim = await db
      .prepare(
        `UPDATE bookings
         SET status = 'confirmed', escrow_status = 'held', auto_release_at = ?, updated_at = datetime('now')
         WHERE id = ? AND escrow_status = 'unpaid' AND status NOT IN ('cancelled', 'completed')`
      )
      .bind(autoReleaseAt, booking.id)
      .run();
    const claimResult = claim as { meta?: { changes?: number } } | undefined;
    if (claimResult?.meta && claimResult.meta.changes === 0) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    await db
      .prepare(
        `INSERT INTO payments (id, booking_id, provider_name, external_id, amount_cents, platform_fee_cents, status)
         VALUES (?, ?, 'paypal', ?, ?, ?, 'captured')`
      )
      .bind(
        generateId("pay"),
        booking.id,
        `paypal_${captureId}`,
        booking.amount_cents,
        booking.platform_fee_cents
      )
      .run();

    await db
      .prepare("UPDATE bookings SET paypal_capture_id = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(captureId, booking.id)
      .run();

    await logAudit(booking.customer_id, "payment.paypal_webhook_captured", "booking", booking.id, {
      eventId: event.id,
      captureId,
      stub: verification.stub,
    });

    return NextResponse.json({ ok: true, bookingId: booking.id });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
