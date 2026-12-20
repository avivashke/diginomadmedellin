import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db/client";
import { capturePayPalOrder } from "@/lib/payments";
import { logAudit, getAutoReleaseDays } from "@/lib/db/queries";
import { generateId } from "@/lib/utils";

export const runtime = "edge";

// PayPal Checkout return callback: captures approved order and marks booking escrow as held
export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderId = url.searchParams.get("token");
  const bookingId = url.searchParams.get("bookingId");
  const locale = url.searchParams.get("locale") ?? "he";

  if (!orderId || !bookingId) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard?payment=invalid`, url.origin));
  }

  try {
    const capture = await capturePayPalOrder(orderId);
    const db = await ensureDatabaseReady();
    const booking = await db
      .prepare("SELECT * FROM bookings WHERE id = ?")
      .bind(bookingId)
      .first<{ id: string; customer_id: string; amount_cents: number; platform_fee_cents: number }>();

    if (!booking) {
      return NextResponse.redirect(new URL(`/${locale}/dashboard?payment=not_found`, url.origin));
    }

    const autoReleaseAt = new Date(Date.now() + (await getAutoReleaseDays()) * 86400_000).toISOString();
    await db.batch([
      db
        .prepare(
          `UPDATE bookings
           SET status = 'confirmed', escrow_status = 'held', auto_release_at = ?, updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(autoReleaseAt, booking.id),
      db
        .prepare(
          `INSERT INTO payments (id, booking_id, provider_name, external_id, amount_cents, platform_fee_cents, status)
           VALUES (?, ?, 'stripe_connect', ?, ?, ?, 'captured')`
        )
        .bind(
          generateId("pay"),
          booking.id,
          `paypal_${capture.captureId}`,
          booking.amount_cents,
          booking.platform_fee_cents
        ),
    ]);

    await logAudit(booking.customer_id, "payment.paypal_captured", "booking", booking.id, {
      orderId,
      captureId: capture.captureId,
    });

    return NextResponse.redirect(new URL(`/${locale}/bookings/${booking.id}?paid=1`, url.origin));
  } catch {
    return NextResponse.redirect(new URL(`/${locale}/bookings/${bookingId}?payment=failed`, url.origin));
  }
}
