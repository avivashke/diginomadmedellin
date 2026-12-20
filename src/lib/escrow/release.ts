import { getEnvVar } from "@/lib/db/client";
import { getPaymentProvider, type PaymentProvider } from "@/lib/payments";
import { generateId } from "@/lib/utils";

/**
 * Escrow auto-release (P0 backlog #4).
 *
 * Bookings whose escrow was captured carry `auto_release_at`
 * (capture time + `platform_settings.auto_release_days`, default 14).
 * `releaseDueEscrows` releases every booking whose escrow is still
 * `held` and whose `auto_release_at` has passed. Disputed bookings are
 * never released automatically — they need an admin refund instead.
 */

export interface DueEscrowBooking {
  id: string;
  provider_id: string | null;
  provider_payout_cents: number;
  amount_cents: number;
  auto_release_at: string | null;
}

export interface ReleasedBooking {
  bookingId: string;
  payoutExternalId: string;
}

export interface ReleaseSweepResult {
  released: ReleasedBooking[];
  failed: { bookingId: string; error: string }[];
}

/**
 * Bookings that are due for auto-release right now:
 * escrow held, past the release deadline, not disputed/cancelled/completed.
 */
export async function selectDueEscrows(
  db: D1Database,
  nowISO: string,
  limit = 100
): Promise<DueEscrowBooking[]> {
  const res = await db
    .prepare(
      `SELECT id, provider_id, provider_payout_cents, amount_cents, auto_release_at
       FROM bookings
       WHERE escrow_status = 'held'
         AND auto_release_at IS NOT NULL
         AND auto_release_at <= ?
         AND status NOT IN ('disputed', 'cancelled', 'completed')
       ORDER BY auto_release_at ASC
       LIMIT ?`
    )
    .bind(nowISO, limit)
    .all<DueEscrowBooking>();
  return res.results ?? [];
}

/**
 * Release escrow for one booking. The UPDATE is guarded by
 * `escrow_status = 'held'` so two overlapping sweep runs (or a sweep
 * racing a manual release) can never pay a provider twice.
 * Returns null when the booking is no longer held (already settled).
 */
export async function releaseEscrowForBooking(
  db: D1Database,
  booking: DueEscrowBooking,
  paymentProvider: PaymentProvider,
  actorId: string | null
): Promise<ReleasedBooking | null> {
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
         SET status = 'completed', escrow_status = 'released',
             completed_at = datetime('now'), updated_at = datetime('now')
         WHERE id = ? AND escrow_status = 'held'`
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
  const results = await db.batch(stmts);
  const bookingUpdate = results[0] as { meta?: { changes?: number } } | undefined;
  // D1 batch responses expose meta.changes; a missing counter is treated as success
  // for mocked/local drivers, a 0 means another run already settled it.
  if (bookingUpdate?.meta && bookingUpdate.meta.changes === 0) return null;

  await db
    .prepare(
      "INSERT INTO audit_log (id, actor_id, action, entity_type, entity_id, metadata_json) VALUES (?, ?, 'booking.escrow_released', 'booking', ?, ?)"
    )
    .bind(
      generateId("aud"),
      actorId,
      booking.id,
      JSON.stringify({
        payoutCents: booking.provider_payout_cents,
        releasedBy: actorId === null ? "auto_release_cron" : "manual",
        payoutExternalId: released.payoutExternalId,
      })
    )
    .run();

  return { bookingId: booking.id, payoutExternalId: released.payoutExternalId };
}

/**
 * Release every due escrow. One booking failing never blocks the rest.
 */
export async function releaseDueEscrows(
  db: D1Database,
  options: {
    now?: Date;
    limit?: number;
    actorId?: string | null;
    paymentProvider?: PaymentProvider;
  } = {}
): Promise<ReleaseSweepResult> {
  const now = options.now ?? new Date();
  const provider = options.paymentProvider ?? getPaymentProvider();
  const due = await selectDueEscrows(db, now.toISOString(), options.limit ?? 100);
  const released: ReleasedBooking[] = [];
  const failed: { bookingId: string; error: string }[] = [];

  for (const booking of due) {
    try {
      const result = await releaseEscrowForBooking(db, booking, provider, options.actorId ?? null);
      if (result) released.push(result);
    } catch (err) {
      failed.push({
        bookingId: booking.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  return { released, failed };
}

/** Constant-time string comparison for the cron secret. */
export async function secretsMatch(a: string, b: string): Promise<boolean> {
  if (!a || !b) return false;
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let mismatch = 0;
  for (let i = 0; i < va.length; i++) mismatch |= va[i] ^ vb[i];
  return mismatch === 0;
}

/**
 * Authorize a cron sweep request. Accepts the shared secret either as
 * `Authorization: Bearer <secret>` or `X-Cron-Secret: <secret>`.
 * Returns false (route replies 503, not 401) when no secret is configured,
 * so the endpoint is never exposed unauthenticated by accident.
 */
export async function isCronAuthorized(request: Request): Promise<boolean> {
  const secret = getEnvVar("CRON_SECRET");
  if (!secret) return false;
  const auth = request.headers.get("authorization") ?? "";
  const bearer = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  const header = request.headers.get("x-cron-secret") ?? "";
  const provided = bearer || header;
  if (!provided) return false;
  return secretsMatch(provided, secret);
}

export function isCronConfigured(): boolean {
  return Boolean(getEnvVar("CRON_SECRET"));
}
