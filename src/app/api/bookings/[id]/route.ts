import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/session";
import { getBookingDetail, getCommissionRateBps, getAutoReleaseDays, logAudit } from "@/lib/db/queries";
import { releaseEscrowForBooking } from "@/lib/escrow/release";
import {
  calculateCommission,
  createPayPalOrder,
  getPaymentProvider,
  isPayPalConfigured,
  isQuoteCheckoutEnabled,
} from "@/lib/payments";
import { getAppBaseUrl } from "@/lib/notifications";
import { isSameOriginRequest } from "@/lib/security/csrf";
import { generateId } from "@/lib/utils";

export const runtime = "edge";

const messageSchema = z.object({
  body: z.string().min(1).max(2000),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const booking = await getBookingDetail(id);
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });

  const isParticipant =
    booking.customer_id === user.id ||
    booking.provider_user_id === user.id ||
    user.role === "admin";
  if (!isParticipant) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const json = await request.json();
  const parsed = messageSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Message cannot be empty." }, { status: 400 });
  }

  const db = await ensureDatabaseReady();
  await db
    .prepare("INSERT INTO messages (id, booking_id, sender_id, body) VALUES (?, ?, ?, ?)")
    .bind(generateId("msg"), booking.id, user.id, parsed.data.body.trim())
    .run();

  return NextResponse.json({ ok: true });
}

const patchSchema = z.object({
  action: z.enum([
    "send_quote",
    "pay_escrow",
    "start_work",
    "confirm_completion",
    "open_dispute",
    "refund",
    "cancel",
  ]),
  quotedAmountUsd: z.number().min(5).max(50000).optional(),
  locale: z.enum(["en", "es", "he", "ru"]).optional().default("en"),
});

function providerErrorResponse(err: unknown, fallback: string): NextResponse {
  const message = err instanceof Error ? err.message : fallback;
  const notImplemented = /not implemented/i.test(message);
  return NextResponse.json(
    {
      error: notImplemented
        ? "Provider payout is not implemented yet. The escrow stays held."
        : message || fallback,
    },
    { status: notImplemented ? 501 : 502 }
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const booking = await getBookingDetail(id);
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });

  const isCustomer = booking.customer_id === user.id;
  const isProvider = booking.provider_user_id === user.id;
  const isAdmin = user.role === "admin";

  if (!isCustomer && !isProvider && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const json = await request.json();
  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const db = await ensureDatabaseReady();
  const paymentProvider = getPaymentProvider();

  if (parsed.data.action === "send_quote") {
    if (!isProvider && !isAdmin) return NextResponse.json({ error: "Only provider can quote." }, { status: 403 });
    if (!parsed.data.quotedAmountUsd) {
      return NextResponse.json({ error: "Enter a quote amount in USD." }, { status: 400 });
    }
    const rateBps = await getCommissionRateBps();
    const bd = calculateCommission(Math.round(parsed.data.quotedAmountUsd * 100), rateBps);
    await db
      .prepare(
        `UPDATE bookings
         SET amount_cents = ?, commission_rate_bps = ?, platform_fee_cents = ?,
             provider_payout_cents = ?, status = 'quoted', updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(bd.amountCents, bd.commissionRateBps, bd.platformFeeCents, bd.providerPayoutCents, booking.id)
      .run();
    await logAudit(user.id, "booking.quote", "booking", booking.id, { amountCents: bd.amountCents });
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "pay_escrow") {
    if (!isCustomer && !isAdmin) return NextResponse.json({ error: "Only customer can pay." }, { status: 403 });
    // In direct_quote mode no online payment exists. Refuse the action so no
    // fake captured payment is ever recorded.
    if (!isPayPalConfigured()) {
      return NextResponse.json(
        {
          error:
            "Online payment is not enabled yet. Agree the quote with the provider in this thread and pay them directly.",
        },
        { status: 400 }
      );
    }
    // PayPal keys exist but quote checkout is not switched on: do not fall back
    // to the internal mock tracker. Fail with a clear message instead.
    if (!isQuoteCheckoutEnabled()) {
      return NextResponse.json(
        { error: "Online quote payment is not enabled. Agree the quote with the provider in this thread." },
        { status: 400 }
      );
    }
    if (booking.status === "cancelled") {
      return NextResponse.json({ error: "Cancelled booking cannot be paid." }, { status: 400 });
    }
    if (booking.escrow_status !== "unpaid") {
      return NextResponse.json({ error: "Escrow already captured." }, { status: 400 });
    }
    if (booking.amount_cents <= 0) {
      return NextResponse.json({ error: "Booking has no amount to charge yet." }, { status: 400 });
    }

    // Quote acceptance: create a real PayPal order. The booking stays unpaid
    // until the buyer approves and PayPal returns to /api/payments/paypal
    // (or the capture webhook arrives).
    const locale = parsed.data.locale;
    const baseUrl = getAppBaseUrl(request.url);
    let order: { orderId: string; approveUrl: string };
    try {
      order = await createPayPalOrder({
        bookingId: booking.id,
        title: booking.title,
        amountCents: booking.amount_cents,
        returnUrl: `${baseUrl}/api/payments/paypal?bookingId=${booking.id}&locale=${locale}`,
        cancelUrl: `${baseUrl}/${locale}/bookings/${booking.id}?payment=cancelled`,
      });
    } catch {
      return NextResponse.json(
        { error: "Could not start PayPal checkout. No money was held. Please try again." },
        { status: 502 }
      );
    }
    // Save the order id so the return callback can check the returned order.
    await db
      .prepare("UPDATE bookings SET paypal_order_id = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(order.orderId, booking.id)
      .run();
    await logAudit(user.id, "booking.paypal_order_created", "booking", booking.id, {
      orderId: order.orderId,
    });
    return NextResponse.json({ ok: true, paypalApproveUrl: order.approveUrl });
  }

  if (parsed.data.action === "start_work") {
    if (!isProvider && !isAdmin) return NextResponse.json({ error: "Provider only." }, { status: 403 });
    if (booking.escrow_status !== "held") {
      return NextResponse.json({ error: "Escrow must be held before work starts." }, { status: 400 });
    }
    if (booking.status !== "confirmed") {
      return NextResponse.json({ error: "Only confirmed bookings can start." }, { status: 400 });
    }
    await db
      .prepare("UPDATE bookings SET status = 'in_progress', updated_at = datetime('now') WHERE id = ?")
      .bind(booking.id)
      .run();
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "confirm_completion") {
    if (!isCustomer && !isAdmin) {
      return NextResponse.json({ error: "Only the customer or admin can release escrow." }, { status: 403 });
    }
    if (booking.escrow_status !== "held") {
      return NextResponse.json({ error: "Escrow is not held." }, { status: 400 });
    }
    if (booking.status === "disputed") {
      return NextResponse.json(
        { error: "This booking is disputed. An admin must resolve the dispute first." },
        { status: 400 }
      );
    }
    let released: Awaited<ReturnType<typeof releaseEscrowForBooking>>;
    try {
      released = await releaseEscrowForBooking(
        db,
        {
          id: booking.id,
          provider_id: booking.provider_id,
          provider_payout_cents: booking.provider_payout_cents,
          amount_cents: booking.amount_cents,
          auto_release_at: booking.auto_release_at,
        },
        paymentProvider,
        user.id
      );
    } catch (err) {
      // releaseEscrowForBooking already put the booking back into held.
      return providerErrorResponse(err, "Escrow release failed. Escrow stays held.");
    }
    if (!released) {
      return NextResponse.json({ error: "Escrow was already settled." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "open_dispute") {
    if (booking.status === "disputed") return NextResponse.json({ ok: true });
    if (booking.escrow_status !== "held") {
      return NextResponse.json({ error: "Only held escrow can be disputed." }, { status: 400 });
    }
    await db
      .prepare("UPDATE bookings SET status = 'disputed', updated_at = datetime('now') WHERE id = ?")
      .bind(booking.id)
      .run();
    await logAudit(user.id, "booking.dispute", "booking", booking.id);
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "refund") {
    if (!isAdmin) return NextResponse.json({ error: "Admin only." }, { status: 403 });
    if (booking.escrow_status !== "held") {
      return NextResponse.json({ error: "Escrow is not held." }, { status: 400 });
    }
    const payment = await db
      .prepare("SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1")
      .bind(booking.id)
      .first<{ id: string; external_id: string }>();
    if (payment) {
      try {
        await paymentProvider.refundEscrow({ externalPaymentId: payment.external_id });
      } catch (err) {
        // Refund failed (or is not implemented): keep the escrow held.
        return providerErrorResponse(err, "Refund failed. Escrow stays held.");
      }
      await db
        .prepare("UPDATE payments SET status = 'refunded', updated_at = datetime('now') WHERE id = ?")
        .bind(payment.id)
        .run();
    }
    await db
      .prepare(
        "UPDATE bookings SET status = 'cancelled', escrow_status = 'refunded', updated_at = datetime('now') WHERE id = ?"
      )
      .bind(booking.id)
      .run();
    await logAudit(user.id, "booking.refund", "booking", booking.id);
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "cancel") {
    if (!isCustomer && !isAdmin) {
      return NextResponse.json({ error: "Only the customer or admin may cancel a booking." }, { status: 403 });
    }
    if (booking.status === "cancelled") {
      return NextResponse.json({ ok: true });
    }
    if (booking.status === "completed" || booking.escrow_status === "released") {
      return NextResponse.json({ error: "Completed booking cannot be cancelled." }, { status: 400 });
    }
    if (booking.escrow_status === "held") {
      const payment = await db
        .prepare("SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1")
        .bind(booking.id)
        .first<{ id: string; external_id: string }>();
      if (payment) {
        try {
          await paymentProvider.refundEscrow({ externalPaymentId: payment.external_id });
        } catch (err) {
          return providerErrorResponse(err, "Refund failed. Booking stays held.");
        }
        await db
          .prepare("UPDATE payments SET status = 'refunded', updated_at = datetime('now') WHERE id = ?")
          .bind(payment.id)
          .run();
      }
      await db
        .prepare("UPDATE bookings SET status = 'cancelled', escrow_status = 'refunded', updated_at = datetime('now') WHERE id = ?")
        .bind(booking.id)
        .run();
      await logAudit(user.id, "booking.cancelled_refunded", "booking", booking.id);
      return NextResponse.json({ ok: true, refunded: true });
    }
    await db
      .prepare("UPDATE bookings SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?")
      .bind(booking.id)
      .run();
    await logAudit(user.id, "booking.cancelled", "booking", booking.id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
