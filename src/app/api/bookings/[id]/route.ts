import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDatabaseReady } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/auth/session";
import { getBookingDetail, getCommissionRateBps, logAudit } from "@/lib/db/queries";
import { calculateCommission, getPaymentProvider } from "@/lib/payments";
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
});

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
    if (booking.escrow_status !== "unpaid") {
      return NextResponse.json({ error: "Escrow already captured." }, { status: 400 });
    }
    const capture = await paymentProvider.captureEscrow({
      bookingId: booking.id,
      amountCents: booking.amount_cents,
      platformFeeCents: booking.platform_fee_cents,
      customerEmail: booking.customer_email,
    });
    const autoReleaseAt = new Date(Date.now() + 14 * 86400_000).toISOString();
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
           VALUES (?, ?, ?, ?, ?, ?, 'captured')`
        )
        .bind(
          generateId("pay"),
          booking.id,
          capture.providerName,
          capture.externalId,
          booking.amount_cents,
          booking.platform_fee_cents
        ),
    ]);
    await logAudit(user.id, "booking.escrow_captured", "booking", booking.id);
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "start_work") {
    if (!isProvider && !isAdmin) return NextResponse.json({ error: "Provider only." }, { status: 403 });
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
    const payment = await db
      .prepare("SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1")
      .bind(booking.id)
      .first<{ id: string; external_id: string }>();

    const released = payment
      ? await paymentProvider.releaseEscrow({
          externalPaymentId: payment.external_id,
          providerPayoutCents: booking.provider_payout_cents,
        })
      : { payoutExternalId: `mock_po_${generateId().slice(0, 8)}` };

    const stmts: D1PreparedStatement[] = [
      db
        .prepare(
          `UPDATE bookings
           SET status = 'completed', escrow_status = 'released', completed_at = datetime('now'), updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(booking.id),
    ];
    if (payment) {
      stmts.push(
        db
          .prepare("UPDATE payments SET status = 'released', updated_at = datetime('now') WHERE id = ?")
          .bind(payment.id)
      );
    }
    if (booking.provider_id) {
      stmts.push(
        db
          .prepare(
            `INSERT INTO payouts (id, booking_id, provider_id, amount_cents, status, external_id, paid_at)
             VALUES (?, ?, ?, ?, 'paid', ?, datetime('now'))`
          )
          .bind(generateId("po"), booking.id, booking.provider_id, booking.provider_payout_cents, released.payoutExternalId)
      );
    }
    await db.batch(stmts);
    await logAudit(user.id, "booking.escrow_released", "booking", booking.id, {
      payoutCents: booking.provider_payout_cents,
    });
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "open_dispute") {
    await db
      .prepare("UPDATE bookings SET status = 'disputed', updated_at = datetime('now') WHERE id = ?")
      .bind(booking.id)
      .run();
    await logAudit(user.id, "booking.dispute", "booking", booking.id);
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.action === "refund") {
    if (!isAdmin) return NextResponse.json({ error: "Admin only." }, { status: 403 });
    const payment = await db
      .prepare("SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1")
      .bind(booking.id)
      .first<{ id: string; external_id: string }>();
    if (payment) {
      await paymentProvider.refundEscrow({ externalPaymentId: payment.external_id });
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
    if (booking.escrow_status === "held") {
      const payment = await db
        .prepare("SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1")
        .bind(booking.id)
        .first<{ id: string; external_id: string }>();
      if (payment) {
        await paymentProvider.refundEscrow({ externalPaymentId: payment.external_id });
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
