import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@cloudflare/next-on-pages", () => ({
  getRequestContext: () => ({ env: {} }),
}));

import type { DueEscrowBooking } from "@/lib/escrow/release";
import {
  isCronAuthorized,
  releaseDueEscrows,
  secretsMatch,
  selectDueEscrows,
} from "@/lib/escrow/release";

type Booking = DueEscrowBooking & { status: string; escrow_status: string };
type Payout = { id: string; booking_id: string; provider_id: string | null; amount_cents: number; external_id: string };
type Audit = { id: string; actor_id: string | null; action: string; entity_id: string | null };

/** Minimal in-memory D1 fake covering only the SQL the release lib issues. */
class FakeD1 {
  bookings: Booking[] = [];
  payments = new Map<string, { id: string; external_id: string; status: string }>();
  payouts: Payout[] = [];
  audits: Audit[] = [];
  updateBookingChanges = 1;

  prepare(sql: string) {
    const self = this;
    const stmt = {
      params: [] as unknown[],
      bind(...params: unknown[]) {
        stmt.params = params;
        return stmt;
      },
      async all<T>() {
        if (sql.includes("FROM bookings") && sql.includes("escrow_status = 'held'")) {
          const [nowISO, limit] = stmt.params as [string, number];
          const rows = self.bookings
            .filter(
            (b) =>
              b.escrow_status === "held" &&
              b.auto_release_at !== null &&
              b.auto_release_at <= nowISO &&
              b.status !== "disputed" &&
              b.status !== "cancelled" &&
              b.status !== "completed"
          )
            .sort((a, b) => String(a.auto_release_at).localeCompare(String(b.auto_release_at)));
          return { results: rows.slice(0, limit) as T[] };
        }
        throw new Error(`Unhandled .all(): ${sql}`);
      },
      async first<T>() {
        if (sql.includes("FROM payments")) {
          const [bookingId] = stmt.params as [string];
          const found = [...self.payments.entries()].find(([id]) => id === `pay_${bookingId}`);
          return (found ? { id: found[0], external_id: found[1].external_id } : null) as unknown as T;
        }
        throw new Error(`Unhandled .first(): ${sql}`);
      },
      async run() {
        if (
          sql.includes("UPDATE bookings") &&
          sql.includes("escrow_status = 'held'") &&
          sql.includes("completed_at = NULL")
        ) {
          // Revert after a failed provider payout.
          const [prevStatus, bookingId] = stmt.params as [string, string];
          const b = self.bookings.find((x) => x.id === bookingId);
          if (!b || b.escrow_status !== "released") return { meta: { changes: 0 } };
          b.status = prevStatus;
          b.escrow_status = "held";
          return { meta: { changes: 1 } };
        }
        if (sql.includes("UPDATE bookings")) {
          const [bookingId] = stmt.params as [string];
          const b = self.bookings.find((x) => x.id === bookingId);
          if (!b || b.escrow_status !== "held") return { meta: { changes: 0 } };
          b.status = "completed";
          b.escrow_status = "released";
          return { meta: { changes: 1 } };
        }
        if (sql.includes("INSERT INTO payouts")) {
          const [id, booking_id, provider_id, amount_cents, external_id] = stmt.params as [
            string, string, string, number, string,
          ];
          self.payouts.push({ id, booking_id, provider_id, amount_cents, external_id });
          return { meta: { changes: 1 } };
        }
        if (sql.includes("INSERT INTO audit_log")) {
          // SQL: INSERT INTO audit_log (id, actor_id, action, entity_type, entity_id, metadata_json) with action literal
          const [id, actor_id, , , entity_id] = stmt.params as [string, string | null, string, string, string];
          self.audits.push({ id, actor_id, action: "booking.escrow_released", entity_id });
          return { meta: { changes: 1 } };
        }
        if (sql.includes("UPDATE payments")) {
          return { meta: { changes: 1 } };
        }
        throw new Error(`Unhandled .run(): ${sql}`);
      },
    };
    return stmt;
  }

  async batch(statements: { run(): Promise<unknown> }[]) {
    const results = [];
    for (const s of statements) results.push(await s.run());
    return results;
  }
}

function seedBooking(partial: Partial<Booking>): Booking {
  return {
    id: "bk_test",
    provider_id: "prov_1",
    provider_payout_cents: 8800,
    amount_cents: 10000,
    auto_release_at: "2026-01-01T00:00:00.000Z",
    status: "in_progress",
    escrow_status: "held",
    ...partial,
  };
}

const NOW = new Date("2026-01-15T00:00:00.000Z");

describe("Escrow auto-release sweep", () => {
  let db: FakeD1;

  beforeEach(() => {
    db = new FakeD1();
    db.bookings = [
      seedBooking({ id: "bk_due" }),
      seedBooking({ id: "bk_due2", auto_release_at: "2026-01-14T00:00:00.000Z" }),
      seedBooking({ id: "bk_future", auto_release_at: "2026-02-01T00:00:00.000Z" }),
      seedBooking({ id: "bk_disputed", status: "disputed" }),
      seedBooking({ id: "bk_done", escrow_status: "released", status: "completed" }),
      seedBooking({ id: "bk_no_date", auto_release_at: null }),
    ];
    db.payments.set("pay_bk_due", { id: "pay_bk_due", external_id: "cap_1", status: "captured" });
  });

  it("selects only held bookings past their release date (disputed excluded)", async () => {
    const due = await selectDueEscrows(db as unknown as D1Database, NOW.toISOString());
    // ordered by auto_release_at ascending
    expect(due.map((d) => d.id)).toEqual(["bk_due", "bk_due2"]);
  });

  it("releases due bookings, creates payouts, and writes the audit log", async () => {
    const result = await releaseDueEscrows(db as unknown as D1Database, { now: NOW });
    expect(result.released.map((r) => r.bookingId)).toEqual(["bk_due", "bk_due2"]);
    expect(result.failed).toEqual([]);
    expect(db.payouts).toHaveLength(2);
    expect(db.payouts.map((p) => p.amount_cents)).toEqual([8800, 8800]);
    expect(db.audits).toHaveLength(2);
    expect(db.audits[0].actor_id).toBeNull();
    expect(db.audits[0].action).toBe("booking.escrow_released");
    expect(db.bookings.find((b) => b.id === "bk_due")?.escrow_status).toBe("released");
  });

  it("is idempotent: a second sweep releases nothing again", async () => {
    await releaseDueEscrows(db as unknown as D1Database, { now: NOW });
    const second = await releaseDueEscrows(db as unknown as D1Database, { now: NOW });
    expect(second.released).toEqual([]);
    expect(db.payouts).toHaveLength(2);
  });

  it("keeps going when one provider call fails", async () => {
    const failingProvider = {
      name: "mock" as const,
      captureEscrow: async () => ({ providerName: "mock" as const, externalId: "x", mode: "direct" as const }),
      releaseEscrow: async ({ externalPaymentId }: { externalPaymentId: string }) => {
        if (externalPaymentId === "cap_1") throw new Error("PayPal temporary failure");
        return { payoutExternalId: "po_ok" };
      },
      refundEscrow: async () => ({ refundExternalId: "r" }),
    };
    const result = await releaseDueEscrows(db as unknown as D1Database, {
      now: NOW,
      paymentProvider: failingProvider,
    });
    expect(result.released.map((r) => r.bookingId)).toEqual(["bk_due2"]);
    expect(result.failed).toHaveLength(1);
    expect(result.failed[0].bookingId).toBe("bk_due");
    // failed booking stays held for the next retry
    expect(db.bookings.find((b) => b.id === "bk_due")?.escrow_status).toBe("held");
  });
  it("integration: overdue released once, disputed/future held, second run idempotent", async () => {
    const db = new FakeD1();
    db.bookings = [
      seedBooking({ id: "bk_overdue" }),
      seedBooking({ id: "bk_disputed", status: "disputed" }),
      seedBooking({ id: "bk_future", auto_release_at: "2026-02-01T00:00:00.000Z" }),
      seedBooking({ id: "bk_done", escrow_status: "released", status: "completed" }),
      seedBooking({ id: "bk_no_date", auto_release_at: null }),
    ];
    db.payments.set("pay_bk_overdue", { id: "pay_bk_overdue", external_id: "cap_1", status: "captured" });

    const first = await releaseDueEscrows(db as unknown as D1Database, { now: NOW });
    expect(first.released.map((r) => r.bookingId)).toEqual(["bk_overdue"]);
    expect(first.failed).toEqual([]);
    expect(db.payouts).toHaveLength(1);
    expect(db.payouts[0].amount_cents).toBe(8800);
    expect(db.audits).toHaveLength(1);
    expect(db.bookings.find((b) => b.id === "bk_overdue")?.escrow_status).toBe("released");

    const second = await releaseDueEscrows(db as unknown as D1Database, { now: NOW });
    expect(second.released).toEqual([]);
    expect(db.payouts).toHaveLength(1);

    expect(db.bookings.find((b) => b.id === "bk_disputed")?.escrow_status).toBe("held");
    expect(db.bookings.find((b) => b.id === "bk_future")?.escrow_status).toBe("held");
  });

});

describe("Cron request authorization", () => {
  const original = process.env.CRON_SECRET;

  it("compares secrets in constant time and rejects wrong values", async () => {
    expect(await secretsMatch("correct-horse-battery", "correct-horse-battery")).toBe(true);
    expect(await secretsMatch("correct-horse-battery", "wrong")).toBe(false);
    expect(await secretsMatch("", "x")).toBe(false);
  });

  it("accepts Bearer and X-Cron-Secret headers when CRON_SECRET is set", async () => {
    process.env.CRON_SECRET = "s3cret-value";
    try {
      expect(
        await isCronAuthorized(new Request("http://x/", { headers: { Authorization: "Bearer s3cret-value" } }))
      ).toBe(true);
      expect(
        await isCronAuthorized(new Request("http://x/", { headers: { "X-Cron-Secret": "s3cret-value" } }))
      ).toBe(true);
      expect(
        await isCronAuthorized(new Request("http://x/", { headers: { Authorization: "Bearer nope" } }))
      ).toBe(false);
      expect(await isCronAuthorized(new Request("http://x/"))).toBe(false);
    } finally {
      if (original === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = original;
    }
  });
});
