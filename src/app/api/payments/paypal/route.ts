import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/session";
import { capturePayPalOrder } from "@/lib/payments";
import { logAudit, getAutoReleaseDays } from "@/lib/db/queries";
import { generateId } from "@/lib/utils";

export const runtime = "edge";

type SafeLocale = "en" | "es" | "he" | "ru";

function safeLocale(value: string | null): SafeLocale {
  return value === "en" || value === "es" || value === "he" || value === "ru" ? value : "en";
}

// PayPal Checkout return callback: captures approved order and marks booking escrow as held
export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderId = url.searchParams.get("token");
  const bookingId = url.searchParams.get("bookingId");
  const locale = safeLocale(url.searchParams.get("locale"));

  if (!orderId || !bookingId) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard?payment=invalid`, url.origin));
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(
      new URL(`/${locale}/auth/login?next=/${locale}/bookings/${encodeURIComponent(bookingId)}`, url.origin)
    );
  }

  try {
    const db = await ensureDatabaseReady();
    const booking = await db
      .prepare("SELECT * FROM bookings WHERE id = ?")
      .bind(bookingId)
      .first<{
        id: string;
        customer_id: string;
        status: string;
        escrow_status: string;
        amount_cents: number;
        platform_fee_cents: number;
        paypal_order_id: string | null;
      }>();

    if (!booking) {
      return NextResponse.redirect(new URL(`/${locale}/dashboard?payment=not_found`, url.origin));
    }

    if (booking.customer_id !== user.id && user.role !== "admin") {
      return NextResponse.redirect(new URL(`/${locale}/dashboard?payment=forbidden`, url.origin));
    }

    // A repeated callback (browser refresh or double submit) must not capture again.
    if (booking.escrow_status !== "unpaid") {
      return NextResponse.redirect(new URL(`/${locale}/bookings/${booking.id}?paid=1`, url.origin));
    }
    if (booking.status === "cancelled" || booking.status === "completed") {
      return NextResponse.redirect(
        new URL(`/${locale}/bookings/${booking.id}?payment=unavailable`, url.origin)
      );
    }

    // The returned order must be the order saved for this booking (QuietFold
    // pattern). A stale or foreign order token is refused before any capture.
    if (booking.paypal_order_id && booking.paypal_order_id !== orderId) {
      return NextResponse.redirect(
        new URL(`/${locale}/bookings/${booking.id}?payment=mismatch`, url.origin)
      );
    }

    const previousStatus = booking.status;
    // Claim the booking before calling PayPal so two callbacks cannot both capture.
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
      return NextResponse.redirect(new URL(`/${locale}/bookings/${booking.id}?paid=1`, url.origin));
    }

    let capture: Awaited<ReturnType<typeof capturePayPalOrder>>;
    let mismatch = false;
    try {
      capture = await capturePayPalOrder(orderId);
      if (capture.status && capture.status !== "COMPLETED") {
        throw new Error(`PayPal capture not completed: ${capture.status}`);
      }
      // The captured order must belong to this booking and match its amount.
      const capturedBookingId = capture.customId ?? capture.referenceId;
      const expectedCents = Math.round(Number(capture.amountValue) * 100);
      if (
        capture.orderId !== orderId ||
        capturedBookingId !== booking.id ||
        capture.currencyCode !== "USD" ||
        !Number.isFinite(expectedCents) ||
        expectedCents !== booking.amount_cents
      ) {
        mismatch = true;
        throw new Error("PayPal capture mismatch: order, booking or amount does not match.");
      }
    } catch {
      // Failed, cancelled, expired, or mismatched payment: return the booking to unpaid.
      await db
        .prepare(
          `UPDATE bookings
           SET status = ?, escrow_status = 'unpaid', auto_release_at = NULL, updated_at = datetime('now')
           WHERE id = ? AND escrow_status = 'held'`
        )
        .bind(previousStatus, booking.id)
        .run();
      return NextResponse.redirect(
        new URL(`/${locale}/bookings/${booking.id}?payment=${mismatch ? "mismatch" : "failed"}`, url.origin)
      );
    }

    await db
      .prepare(
        `INSERT INTO payments (id, booking_id, provider_name, external_id, amount_cents, platform_fee_cents, status)
         VALUES (?, ?, 'paypal', ?, ?, ?, 'captured')`
      )
      .bind(
        generateId("pay"),
        booking.id,
        `paypal_${capture.captureId}`,
        booking.amount_cents,
        booking.platform_fee_cents
      )
      .run();

    await db
      .prepare("UPDATE bookings SET paypal_capture_id = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(capture.captureId, booking.id)
      .run();

    await logAudit(booking.customer_id, "payment.paypal_captured", "booking", booking.id, {
      orderId,
      captureId: capture.captureId,
    });

    return NextResponse.redirect(new URL(`/${locale}/bookings/${booking.id}?paid=1`, url.origin));
  } catch {
    return NextResponse.redirect(new URL(`/${locale}/bookings/${bookingId}?payment=failed`, url.origin));
  }
}
