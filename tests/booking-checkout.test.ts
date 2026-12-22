import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@cloudflare/next-on-pages", () => ({
  getRequestContext: () => ({ env: {} }),
}));

type Booking = {
  id: string;
  customer_id: string;
  provider_id: string | null;
  service_id?: string | null;
  bundle_id?: string | null;
  booking_type: string;
  title: string;
  notes: string;
  preferred_date: string | null;
  amount_cents: number;
  commission_rate_bps: number;
  platform_fee_cents: number;
  provider_payout_cents: number;
  status: string;
  escrow_status: string;
  auto_release_at: string | null;
  completed_at: string | null;
  paypal_order_id?: string | null;
  paypal_capture_id?: string | null;
};

type Payment = {
  id: string;
  booking_id: string;
  provider_name: string;
  external_id: string;
  amount_cents: number;
  platform_fee_cents: number;
  status: string;
};

type Payout = {
  id: string;
  booking_id: string;
  provider_id: string;
  amount_cents: number;
  external_id: string;
};

type Audit = {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata?: unknown;
};

type QueueRow = {
  id: string;
  booking_id: string;
  channel: string;
  recipient_role: string;
  recipient_email: string | null;
  template_key: string;
  subject: string;
  body: string;
  status: string;
};

type FakeUser = {
  id: string;
  role: "customer" | "provider" | "admin";
  email: string;
  full_name: string;
  preferred_language: "en" | "es" | "he";
};

const state = vi.hoisted(() => ({
  db: null as unknown as FakeD1,
  user: null as FakeUser | null,
  paypalConfigured: false,
  quoteCheckout: false,
  createOrderCalls: 0,
  createOrderImpl: null as (() => Promise<{ orderId: string; approveUrl: string }>) | null,
  captureCalls: 0,
  captureImpl: null as ((input: { bookingId: string }) => Promise<unknown>) | null,
  releaseCalls: 0,
  releaseImpl: null as ((input: { externalPaymentId: string }) => Promise<{ payoutExternalId: string }>) | null,
  refundCalls: 0,
  refundImpl: null as ((input: { externalPaymentId: string }) => Promise<{ refundExternalId: string }>) | null,
  capturePayPalCalls: 0,
  captureBookingId: "",
  capturePayPalImpl: null as
    | ((orderId: string) => Promise<{
        captureId: string;
        status: string;
        orderId?: string;
        customId?: string | null;
        referenceId?: string | null;
        amountValue?: string | null;
        currencyCode?: string | null;
      }>)
    | null,
}));

class FakeD1 {
  bookings: Booking[] = [];
  payments: Payment[] = [];
  payouts: Payout[] = [];
  audits: Audit[] = [];
  notifications: QueueRow[] = [];
  messages: Array<{ id: string; booking_id: string; sender_id: string; body: string }> = [];
  providers = [
    {
      id: "prov_1",
      user_id: "usr_provider",
      provider_email: "prov@test.local",
      display_name: "Test Provider",
      slug: "test-provider",
      status: "approved",
      starting_price_cents: 10000,
      rating_avg: 5,
    },
  ];
  services = [
    {
      id: "svc_1",
      provider_id: "prov_1",
      title: "Consultation",
      description: "One hour session",
      price_cents: 20000,
      duration_label: "1 hour",
      pricing_type: "fixed",
      active: 1,
    },
  ];

  getBookingDetail(id: string) {
    const booking = this.bookings.find((b) => b.id === id);
    if (!booking) return null;
    return {
      ...booking,
      customer_name: "Test Customer",
      customer_email: "cust@test.local",
      provider_name: "Test Provider",
      provider_slug: "test-provider",
      provider_user_id: "usr_provider",
      messages: [],
      has_review: false,
    };
  }

  prepare(sql: string) {
    const self = this;
    const stmt = {
      params: [] as unknown[],
      bind(...params: unknown[]) {
        stmt.params = params;
        return stmt;
      },
      async all() {
        throw new Error(`Unhandled .all(): ${sql}`);
      },
      async first<T>() {
        const p = stmt.params;
        if (sql.includes("FROM bundles")) {
          return (null as unknown) as T;
        }
        if (sql.includes("FROM services")) {
          const [id] = p as [string];
          return (self.services.find((s) => s.id === id && s.active === 1) ?? null) as unknown as T;
        }
        if (sql.includes("FROM providers")) {
          if (sql.includes("status = 'approved'") && p.length === 0) {
            return (self.providers[0] ?? null) as unknown as T;
          }
          const [id] = p as [string];
          return (self.providers.find((x) => x.id === id && x.status === "approved") ?? null) as unknown as T;
        }
        if (sql.includes("FROM payments")) {
          const [bookingId] = p as [string];
          const found = [...self.payments].reverse().find((x) => x.booking_id === bookingId);
          return (found ?? null) as unknown as T;
        }
        if (sql.includes("FROM bookings")) {
          const [id] = p as [string];
          return (self.bookings.find((b) => b.id === id) ?? null) as unknown as T;
        }
        throw new Error(`Unhandled .first(): ${sql}`);
      },
      async run() {
        const p = stmt.params;
        if (sql.includes("INSERT INTO bookings")) {
          const [
            id,
            customer_id,
            provider_id,
            service_id,
            bundle_id,
            booking_type,
            title,
            notes,
            preferred_date,
            amount_cents,
            commission_rate_bps,
            platform_fee_cents,
            provider_payout_cents,
          ] = p as [
            string,
            string,
            string | null,
            string | null,
            string | null,
            string,
            string,
            string,
            string | null,
            number,
            number,
            number,
            number,
          ];
          self.bookings.push({
            id,
            customer_id,
            provider_id,
            service_id,
            bundle_id,
            booking_type,
            title,
            notes,
            preferred_date,
            amount_cents,
            commission_rate_bps,
            platform_fee_cents,
            provider_payout_cents,
            status: "requested",
            escrow_status: "unpaid",
            auto_release_at: null,
            completed_at: null,
          });
          return { meta: { changes: 1 } };
        }
        if (sql.includes("INSERT INTO notification_queue")) {
          const [
            id,
            booking_id,
            channel,
            recipient_role,
            recipient_email,
            template_key,
            subject,
            body,
            status,
          ] = p as [string, string, string, string, string | null, string, string, string, string];
          self.notifications.push({
            id,
            booking_id,
            channel,
            recipient_role,
            recipient_email,
            template_key,
            subject,
            body,
            status,
          });
          return { meta: { changes: 1 } };
        }
        if (sql.includes("INSERT INTO messages")) {
          const [id, booking_id, sender_id, body] = p as [string, string, string, string];
          self.messages.push({ id, booking_id, sender_id, body });
          return { meta: { changes: 1 } };
        }
        if (sql.includes("INSERT INTO payments")) {
          if (sql.includes("'paypal'")) {
            const [id, booking_id, external_id, amount_cents, platform_fee_cents] = p as [
              string,
              string,
              string,
              number,
              number,
            ];
            self.payments.push({
              id,
              booking_id,
              provider_name: "paypal",
              external_id,
              amount_cents,
              platform_fee_cents,
              status: "captured",
            });
          } else {
            const [id, booking_id, provider_name, external_id, amount_cents, platform_fee_cents] = p as [
              string,
              string,
              string,
              string,
              number,
              number,
            ];
            self.payments.push({
              id,
              booking_id,
              provider_name,
              external_id,
              amount_cents,
              platform_fee_cents,
              status: "captured",
            });
          }
          return { meta: { changes: 1 } };
        }
        if (sql.includes("INSERT INTO payouts")) {
          const [id, booking_id, provider_id, amount_cents, external_id] = p as [
            string,
            string,
            string,
            number,
            string,
          ];
          self.payouts.push({ id, booking_id, provider_id, amount_cents, external_id });
          return { meta: { changes: 1 } };
        }
        if (sql.includes("INSERT INTO audit_log")) {
          if (sql.includes("'booking.escrow_released'")) {
            const [id, actor_id, entity_id, metadata_json] = p as [
              string,
              string | null,
              string | null,
              string | null,
            ];
            self.audits.push({
              actorId: actor_id,
              action: "booking.escrow_released",
              entityType: "booking",
              entityId: entity_id,
              metadata: metadata_json ? JSON.parse(metadata_json) : undefined,
            });
            void id;
          } else {
            throw new Error(`Unhandled audit insert: ${sql}`);
          }
          return { meta: { changes: 1 } };
        }
        if (sql.includes("UPDATE payments")) {
          const [id] = p as [string];
          const status = /SET status = '([a-z]+)'/.exec(sql)?.[1] ?? "captured";
          const pay = self.payments.find((x) => x.id === id);
          if (pay) pay.status = status;
          return { meta: { changes: pay ? 1 : 0 } };
        }
        if (sql.includes("UPDATE bookings")) {
          if (sql.includes("SET paypal_order_id = ?")) {
            const [orderId, id] = p as [string, string];
            const b = self.bookings.find((x) => x.id === id);
            if (b) b.paypal_order_id = orderId;
            return { meta: { changes: b ? 1 : 0 } };
          }
          if (sql.includes("SET paypal_capture_id = ?")) {
            const [captureId, id] = p as [string, string];
            const b = self.bookings.find((x) => x.id === id);
            if (b) b.paypal_capture_id = captureId;
            return { meta: { changes: b ? 1 : 0 } };
          }
          if (sql.includes("SET status = 'confirmed', escrow_status = 'held'")) {
            const [autoReleaseAt, id] = p as [string, string];
            const b = self.bookings.find((x) => x.id === id);
            if (!b || b.escrow_status !== "unpaid" || b.status === "cancelled" || b.status === "completed") {
              return { meta: { changes: 0 } };
            }
            b.status = "confirmed";
            b.escrow_status = "held";
            b.auto_release_at = autoReleaseAt;
            return { meta: { changes: 1 } };
          }
          if (sql.includes("SET status = ?, escrow_status = 'unpaid'")) {
            const [prevStatus, id] = p as [string, string];
            const b = self.bookings.find((x) => x.id === id);
            if (!b || b.escrow_status !== "held") return { meta: { changes: 0 } };
            b.status = prevStatus;
            b.escrow_status = "unpaid";
            b.auto_release_at = null;
            return { meta: { changes: 1 } };
          }
          if (sql.includes("SET status = 'completed', escrow_status = 'released'")) {
            const [id] = p as [string];
            const b = self.bookings.find((x) => x.id === id);
            if (!b || b.escrow_status !== "held") return { meta: { changes: 0 } };
            b.status = "completed";
            b.escrow_status = "released";
            b.completed_at = new Date().toISOString();
            return { meta: { changes: 1 } };
          }
          if (sql.includes("escrow_status = 'held', completed_at = NULL")) {
            const [prevStatus, id] = p as [string, string];
            const b = self.bookings.find((x) => x.id === id);
            if (!b || b.escrow_status !== "released") return { meta: { changes: 0 } };
            b.status = prevStatus;
            b.escrow_status = "held";
            b.completed_at = null;
            return { meta: { changes: 1 } };
          }
          if (sql.includes("SET amount_cents = ?")) {
            const [amount, rate, fee, payout, id] = p as [number, number, number, number, string];
            const b = self.bookings.find((x) => x.id === id);
            if (!b) return { meta: { changes: 0 } };
            b.amount_cents = amount;
            b.commission_rate_bps = rate;
            b.platform_fee_cents = fee;
            b.provider_payout_cents = payout;
            b.status = "quoted";
            return { meta: { changes: 1 } };
          }
          if (sql.includes("SET status = 'in_progress'")) {
            const [id] = p as [string];
            const b = self.bookings.find((x) => x.id === id);
            if (b) b.status = "in_progress";
            return { meta: { changes: b ? 1 : 0 } };
          }
          if (sql.includes("SET status = 'disputed'")) {
            const [id] = p as [string];
            const b = self.bookings.find((x) => x.id === id);
            if (b) b.status = "disputed";
            return { meta: { changes: b ? 1 : 0 } };
          }
          if (sql.includes("escrow_status = 'refunded'")) {
            const [id] = p as [string];
            const b = self.bookings.find((x) => x.id === id);
            if (b) {
              b.status = "cancelled";
              b.escrow_status = "refunded";
            }
            return { meta: { changes: b ? 1 : 0 } };
          }
          if (sql.includes("SET status = 'cancelled'")) {
            const [id] = p as [string];
            const b = self.bookings.find((x) => x.id === id);
            if (b) b.status = "cancelled";
            return { meta: { changes: b ? 1 : 0 } };
          }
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

vi.mock("@/lib/db/client", () => ({
  ensureDatabaseReady: async () => state.db,
  getEnvVar: () => undefined,
}));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: async () => state.user,
}));

vi.mock("@/lib/db/queries", () => ({
  getBookingDetail: async (id: string) => state.db.getBookingDetail(id),
  getAutoReleaseDays: async () => 14,
  getCommissionRateBps: async () => 1200,
  logAudit: async (
    actorId: string | null,
    action: string,
    entityType: string,
    entityId: string | null,
    metadata?: unknown
  ) => {
    state.db.audits.push({ actorId, action, entityType, entityId, metadata });
  },
}));

vi.mock("@/lib/notifications", () => ({
  getAppBaseUrl: (requestUrl: string) => new URL(requestUrl).origin,
}));

vi.mock("@/lib/payments", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/payments")>();
  return {
    ...actual,
    isPayPalConfigured: () => state.paypalConfigured,
    isQuoteCheckoutEnabled: () => state.paypalConfigured && state.quoteCheckout,
    createPayPalOrder: async (input: { bookingId: string }) => {
      state.createOrderCalls += 1;
      if (state.createOrderImpl) return state.createOrderImpl();
      return {
        orderId: `order_${state.createOrderCalls}`,
        approveUrl: `https://paypal.test/approve?token=order_${state.createOrderCalls}&bookingId=${input.bookingId}`,
      };
    },
    capturePayPalOrder: async (orderId: string) => {
      state.capturePayPalCalls += 1;
      if (!state.capturePayPalImpl) throw new Error("no capture mock");
      const result = await state.capturePayPalImpl(orderId);
      if (result.orderId !== undefined || result.customId !== undefined) return result;
      const booking = state.db.bookings.find((b) => b.id === state.captureBookingId);
      return {
        ...result,
        orderId,
        customId: state.captureBookingId || null,
        referenceId: state.captureBookingId || null,
        amountValue: booking ? (booking.amount_cents / 100).toFixed(2) : null,
        currencyCode: "USD",
      };
    },
    getPaymentProvider: () => ({
      name: "mock" as const,
      captureEscrow: async (input: { bookingId: string }) => {
        state.captureCalls += 1;
        if (state.captureImpl) return state.captureImpl(input);
        return { providerName: "mock" as const, externalId: `direct_${input.bookingId}`, mode: "direct" as const };
      },
      releaseEscrow: async (input: { externalPaymentId: string }) => {
        state.releaseCalls += 1;
        if (state.releaseImpl) return state.releaseImpl(input);
        return { payoutExternalId: `payout_${input.externalPaymentId}` };
      },
      refundEscrow: async (input: { externalPaymentId: string }) => {
        state.refundCalls += 1;
        if (state.refundImpl) return state.refundImpl(input);
        return { refundExternalId: `refund_${input.externalPaymentId}` };
      },
    }),
  };
});

import { POST as createBooking } from "@/app/api/bookings/route";
import { PATCH as patchBooking } from "@/app/api/bookings/[id]/route";
import { GET as paypalReturn } from "@/app/api/payments/paypal/route";

const ORIGIN = "http://localhost";
const customer: FakeUser = {
  id: "usr_cust",
  role: "customer",
  email: "cust@test.local",
  full_name: "Test Customer",
  preferred_language: "en",
};
const provider: FakeUser = {
  id: "usr_provider",
  role: "provider",
  email: "prov@test.local",
  full_name: "Test Provider",
  preferred_language: "en",
};
const admin: FakeUser = {
  id: "usr_admin",
  role: "admin",
  email: "admin@test.local",
  full_name: "Admin",
  preferred_language: "en",
};

function createBookingRequest(body: Record<string, unknown>) {
  return createBooking(
    new Request(`${ORIGIN}/api/bookings`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify(body),
    })
  );
}

function patchBookingRequest(id: string, body: Record<string, unknown>) {
  return patchBooking(
    new Request(`${ORIGIN}/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) }
  );
}

function paypalRequest(query: string) {
  state.captureBookingId = new URL(`http://localhost/?${query}`).searchParams.get("bookingId") ?? "";
  return paypalReturn(new Request(`${ORIGIN}/api/payments/paypal?${query}`));
}

async function newQuoteBooking() {
  const res = await createBookingRequest({
    bookingType: "quote",
    providerId: "prov_1",
    notes: "Need help in Laureles",
    locale: "en",
  });
  const data = (await res.json()) as { bookingId: string };
  return data.bookingId;
}

// Quote acceptance: pay_escrow creates a PayPal order, then the buyer returns
// to /api/payments/paypal and the route captures the order.
async function payQuoteBooking(bookingId: string) {
  const pay = await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" });
  expect(pay.status).toBe(200);
  const data = (await pay.json()) as { paypalApproveUrl?: string };
  expect(data.paypalApproveUrl).toBeTruthy();
  // The saved order is the one created by the pay_escrow call just above.
  const callback = await paypalRequest(
    `token=order_${state.createOrderCalls}&bookingId=${bookingId}&locale=en`
  );
  expect(callback.status).toBe(307);
  return callback;
}

function resetPayPalCapture() {
  state.capturePayPalCalls = 0;
  state.capturePayPalImpl = async () => ({ captureId: "cap_1", status: "COMPLETED" });
}

describe("Booking checkout and escrow state machine", () => {
  beforeEach(() => {
    state.db = new FakeD1();
    state.user = customer;
    // Escrow mode: PayPal keys are set and quote checkout is enabled.
    state.paypalConfigured = true;
    state.quoteCheckout = true;
    state.createOrderCalls = 0;
    state.createOrderImpl = null;
    state.captureCalls = 0;
    state.captureImpl = null;
    state.releaseCalls = 0;
    state.releaseImpl = null;
    state.refundCalls = 0;
    state.refundImpl = null;
    resetPayPalCapture();
  });

  it("happy path: create quote -> accept (PayPal order) -> return capture -> start work -> confirm completion releases payout", async () => {
    const res = await createBookingRequest({
      bookingType: "quote",
      providerId: "prov_1",
      notes: "Need help in Laureles",
      locale: "en",
    });
    expect(res.status).toBe(200);
    const { bookingId } = (await res.json()) as { bookingId: string };
    const created = state.db.bookings.find((b) => b.id === bookingId)!;
    expect(created.status).toBe("requested");
    expect(created.escrow_status).toBe("unpaid");
    expect(created.amount_cents).toBe(10000);
    expect(created.platform_fee_cents).toBe(1200);
    expect(created.provider_payout_cents).toBe(8800);

    state.user = customer;
    const pay = await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" });
    expect(pay.status).toBe(200);
    const payData = (await pay.json()) as { ok: boolean; paypalApproveUrl: string };
    expect(payData.paypalApproveUrl).toContain("https://paypal.test/approve");
    expect(state.createOrderCalls).toBe(1);
    expect(state.db.payments).toHaveLength(0);
    expect(state.db.bookings.find((b) => b.id === bookingId)!.escrow_status).toBe("unpaid");
    expect(state.db.bookings.find((b) => b.id === bookingId)!.paypal_order_id).toBe("order_1");

    const callback = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(callback.status).toBe(307);
    expect(callback.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?paid=1`);
    expect(state.capturePayPalCalls).toBe(1);

    let booking = state.db.bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("confirmed");
    expect(booking.escrow_status).toBe("held");
    expect(booking.auto_release_at).toBeTruthy();
    expect(booking.paypal_order_id).toBe("order_1");
    expect(booking.paypal_capture_id).toBe("cap_1");
    expect(state.db.payments).toHaveLength(1);
    expect(state.db.payments[0].status).toBe("captured");
    expect(state.db.payments[0].provider_name).toBe("paypal");
    expect(state.db.payments[0].external_id).toBe("paypal_cap_1");

    state.user = provider;
    const start = await patchBookingRequest(bookingId, { action: "start_work" });
    expect(start.status).toBe(200);
    booking = state.db.bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("in_progress");

    state.user = customer;
    const done = await patchBookingRequest(bookingId, { action: "confirm_completion" });
    expect(done.status).toBe(200);
    booking = state.db.bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("completed");
    expect(booking.escrow_status).toBe("released");
    expect(state.db.payments[0].status).toBe("released");
    expect(state.db.payouts).toHaveLength(1);
    expect(state.db.payouts[0].amount_cents).toBe(8800);
    expect(state.releaseCalls).toBe(1);
    expect(state.db.audits.map((a) => a.action)).toContain("payment.paypal_captured");
    expect(state.db.audits.map((a) => a.action)).toContain("booking.escrow_released");
  });

  it("rejects whitespace-only notes without creating a booking", async () => {
    const res = await createBookingRequest({
      bookingType: "quote",
      providerId: "prov_1",
      notes: "      ",
      locale: "en",
    });
    expect(res.status).toBe(400);
    expect(state.db.bookings).toHaveLength(0);
  });

  it("repeated pay_escrow creates orders but no payment; repeated callback captures only once", async () => {
    const bookingId = await newQuoteBooking();
    state.user = customer;

    const first = await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" });
    const second = await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" });
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(state.createOrderCalls).toBe(2);
    expect(state.capturePayPalCalls).toBe(0);
    expect(state.db.payments).toHaveLength(0);

    // Only the newest saved order (order_2) can be captured. The stale order_1 token is refused.
    const cb1 = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(cb1.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?payment=mismatch`);
    expect(state.capturePayPalCalls).toBe(0);
    const cb2 = await paypalRequest(`token=order_2&bookingId=${bookingId}&locale=en`);
    expect(cb2.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?paid=1`);
    expect(state.capturePayPalCalls).toBe(1);
    expect(state.db.payments).toHaveLength(1);
    expect(state.db.bookings[0].escrow_status).toBe("held");

    // Once held, pay_escrow is refused again.
    const again = await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" });
    expect(again.status).toBe(400);
    expect(state.createOrderCalls).toBe(2);
    expect(state.db.payments).toHaveLength(1);
  });

  it("rejects pay_escrow when PayPal keys exist but PAYPAL_QUOTE_CHECKOUT_ENABLED is off", async () => {
    state.quoteCheckout = false;
    const bookingId = await newQuoteBooking();
    state.user = customer;
    const res = await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" });
    expect(res.status).toBe(400);
    const data = (await res.json()) as { error: string };
    expect(data.error).toMatch(/not enabled/i);
    expect(state.createOrderCalls).toBe(0);
    expect(state.captureCalls).toBe(0);
    expect(state.db.payments).toHaveLength(0);
    const booking = state.db.bookings.find((b) => b.id === bookingId)!;
    expect(booking.escrow_status).toBe("unpaid");
  });

  it("failed PayPal order creation keeps the booking unpaid and records no payment", async () => {
    const bookingId = await newQuoteBooking();
    state.user = customer;
    state.createOrderImpl = async () => {
      throw new Error("PayPal down");
    };
    const res = await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" });
    expect(res.status).toBe(502);
    const booking = state.db.bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("requested");
    expect(booking.escrow_status).toBe("unpaid");
    expect(state.db.payments).toHaveLength(0);
  });

  it("failed capture on return reverts the booking to unpaid and a retry succeeds", async () => {
    const bookingId = await newQuoteBooking();
    state.user = customer;
    const pay = await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" });
    expect(pay.status).toBe(200);

    state.capturePayPalImpl = async () => {
      throw new Error("card declined");
    };
    const failed = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(failed.status).toBe(307);
    expect(failed.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?payment=failed`);
    expect(state.capturePayPalCalls).toBe(1);
    expect(state.db.payments).toHaveLength(0);
    let booking = state.db.bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("requested");
    expect(booking.escrow_status).toBe("unpaid");
    expect(booking.auto_release_at).toBeNull();

    // The buyer clicks Pay again, which saves a new order (order_2).
    expect((await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" })).status).toBe(200);
    state.capturePayPalImpl = async () => ({ captureId: "cap_2", status: "COMPLETED" });
    const retry = await paypalRequest(`token=order_2&bookingId=${bookingId}&locale=en`);
    expect(retry.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?paid=1`);
    booking = state.db.bookings.find((b) => b.id === bookingId)!;
    expect(booking.escrow_status).toBe("held");
    expect(state.db.payments).toHaveLength(1);
    expect(state.capturePayPalCalls).toBe(2);
  });

  it("duplicate confirm_completion releases escrow and payout only once", async () => {
    const bookingId = await newQuoteBooking();
    state.user = customer;
    await payQuoteBooking(bookingId);
    state.capturePayPalCalls = 0;

    const [a, b] = await Promise.all([
      patchBookingRequest(bookingId, { action: "confirm_completion" }),
      patchBookingRequest(bookingId, { action: "confirm_completion" }),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 400]);
    expect(state.releaseCalls).toBe(1);
    expect(state.db.payouts).toHaveLength(1);
    expect(state.db.bookings[0].escrow_status).toBe("released");
  });

  it("blocks invalid escrow transitions", async () => {
    const bookingId = await newQuoteBooking();
    state.user = provider;
    expect((await patchBookingRequest(bookingId, { action: "start_work" })).status).toBe(400);
    state.user = customer;
    expect((await patchBookingRequest(bookingId, { action: "confirm_completion" })).status).toBe(400);
    expect((await patchBookingRequest(bookingId, { action: "open_dispute" })).status).toBe(400);

    // Pay, dispute, then completion must be refused while disputed.
    await payQuoteBooking(bookingId);
    expect((await patchBookingRequest(bookingId, { action: "open_dispute" })).status).toBe(200);
    const blocked = await patchBookingRequest(bookingId, { action: "confirm_completion" });
    expect(blocked.status).toBe(400);
    expect(state.db.bookings[0].escrow_status).toBe("held");
    expect(state.db.payouts).toHaveLength(0);

    // Completed bookings cannot be cancelled.
    state.capturePayPalImpl = async () => ({ captureId: "cap_2", status: "COMPLETED" });
    const secondId = await newQuoteBooking();
    state.user = customer;
    await payQuoteBooking(secondId);
    expect((await patchBookingRequest(secondId, { action: "confirm_completion" })).status).toBe(200);
    const cancel = await patchBookingRequest(secondId, { action: "cancel" });
    expect(cancel.status).toBe(400);
    expect(state.db.bookings.find((b) => b.id === secondId)!.escrow_status).toBe("released");
  });

  it("cancelling held escrow refunds once; unpaid cancelled booking cannot be paid", async () => {
    const heldId = await newQuoteBooking();
    state.user = customer;
    await payQuoteBooking(heldId);
    const cancel = await patchBookingRequest(heldId, { action: "cancel" });
    expect(cancel.status).toBe(200);
    expect((await cancel.json()) as { refunded: boolean }).toEqual({ ok: true, refunded: true });
    expect(state.refundCalls).toBe(1);
    expect(state.db.payments[0].status).toBe("refunded");
    expect(state.db.bookings.find((b) => b.id === heldId)!.escrow_status).toBe("refunded");

    // Duplicate cancel is idempotent and does not refund again.
    const cancelAgain = await patchBookingRequest(heldId, { action: "cancel" });
    expect(cancelAgain.status).toBe(200);
    expect(state.refundCalls).toBe(1);

    const unpaidId = await newQuoteBooking();
    state.user = customer;
    expect((await patchBookingRequest(unpaidId, { action: "cancel" })).status).toBe(200);
    const payCancelled = await patchBookingRequest(unpaidId, { action: "pay_escrow", locale: "en" });
    expect(payCancelled.status).toBe(400);
    expect(state.createOrderCalls).toBe(1); // only the held booking requested an order
  });

  it("admin refund requires held escrow", async () => {
    const bookingId = await newQuoteBooking();
    state.user = admin;
    expect((await patchBookingRequest(bookingId, { action: "refund" })).status).toBe(400);
    state.user = customer;
    await payQuoteBooking(bookingId);
    state.user = admin;
    const refund = await patchBookingRequest(bookingId, { action: "refund" });
    expect(refund.status).toBe(200);
    expect(state.refundCalls).toBe(1);
    expect(state.db.bookings[0].escrow_status).toBe("refunded");
    expect((await patchBookingRequest(bookingId, { action: "refund" })).status).toBe(400);
    expect(state.refundCalls).toBe(1);
  });

  it("confirm_completion fails loudly when provider payout is not implemented and keeps escrow held", async () => {
    const bookingId = await newQuoteBooking();
    state.user = customer;
    await payQuoteBooking(bookingId);
    state.releaseImpl = async () => {
      throw new Error("PayPal provider payout release is not implemented.");
    };
    const res = await patchBookingRequest(bookingId, { action: "confirm_completion" });
    expect(res.status).toBe(501);
    const data = (await res.json()) as { error: string };
    expect(data.error).toMatch(/not implemented/i);
    const booking = state.db.bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("confirmed");
    expect(booking.escrow_status).toBe("held");
    expect(state.db.payouts).toHaveLength(0);
  });

  it("refund fails loudly when the provider refund fails and keeps escrow held", async () => {
    const bookingId = await newQuoteBooking();
    state.user = customer;
    await payQuoteBooking(bookingId);
    state.user = admin;
    state.refundImpl = async () => {
      throw new Error("PayPal refund failed (422): capture already refunded");
    };
    const res = await patchBookingRequest(bookingId, { action: "refund" });
    expect(res.status).toBe(502);
    const booking = state.db.bookings.find((b) => b.id === bookingId)!;
    expect(booking.status).toBe("confirmed");
    expect(booking.escrow_status).toBe("held");
    expect(state.db.payments[0].status).toBe("captured");
  });
});

describe("direct_quote mode (no PayPal keys)", () => {
  beforeEach(() => {
    state.db = new FakeD1();
    state.user = customer;
    state.paypalConfigured = false;
    state.quoteCheckout = false;
    state.createOrderCalls = 0;
    state.createOrderImpl = null;
    state.captureCalls = 0;
    state.captureImpl = null;
    state.releaseCalls = 0;
    state.releaseImpl = null;
    state.refundCalls = 0;
    state.refundImpl = null;
    resetPayPalCapture();
  });

  it("rejects pay_escrow and records no mock payment", async () => {
    const id = await newQuoteBooking();
    state.user = customer;
    const res = await patchBookingRequest(id, { action: "pay_escrow" });
    expect(res.status).toBe(400);
    const data = (await res.json()) as { error: string };
    expect(data.error).toMatch(/not enabled/i);
    expect(state.createOrderCalls).toBe(0);
    expect(state.captureCalls).toBe(0);
    expect(state.db.payments).toHaveLength(0);
    const booking = state.db.bookings.find((b) => b.id === id)!;
    expect(booking.status).toBe("requested");
    expect(booking.escrow_status).toBe("unpaid");
    expect(booking.auto_release_at).toBeNull();
  });

  it("rejects admin pay_escrow too", async () => {
    const id = await newQuoteBooking();
    state.user = admin;
    const res = await patchBookingRequest(id, { action: "pay_escrow" });
    expect(res.status).toBe(400);
    expect(state.createOrderCalls).toBe(0);
    expect(state.captureCalls).toBe(0);
    expect(state.db.payments).toHaveLength(0);
  });

  it("queues a dry-run provider notification and sends nothing externally", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      const res = await createBookingRequest({
        bookingType: "quote",
        providerId: "prov_1",
        preferredDate: "2026-12-25",
        notes: "Need help in Laureles",
        locale: "en",
      });
      expect(res.status).toBe(200);
      const { bookingId } = (await res.json()) as { bookingId: string };

      // One rendered notification is stored with status 'dry_run'.
      expect(state.db.notifications).toHaveLength(1);
      const row = state.db.notifications[0];
      expect(row.booking_id).toBe(bookingId);
      expect(row.status).toBe("dry_run");
      expect(row.channel).toBe("email");
      expect(row.recipient_role).toBe("provider");
      expect(row.recipient_email).toBe("prov@test.local");
      expect(row.template_key).toBe("lead_new_request");
      expect(row.subject).toContain("New ColomBase request");
      expect(row.body).toContain("Need help in Laureles");
      expect(row.body).toContain(`/en/bookings/${bookingId}`);
      expect(row.body).toContain("DRY RUN");

      // No external call is made and no payment is recorded.
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(state.db.payments).toHaveLength(0);
      expect(state.captureCalls).toBe(0);
      const booking = state.db.bookings.find((b) => b.id === bookingId)!;
      expect(booking.status).toBe("requested");
      expect(booking.escrow_status).toBe("unpaid");
      expect(state.db.audits.map((a) => a.action)).toContain("notification.dry_run_queued");
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("does not queue a dry-run notification when PayPal escrow mode is on", async () => {
    state.paypalConfigured = true;
    const res = await createBookingRequest({
      bookingType: "quote",
      providerId: "prov_1",
      notes: "Quote in escrow mode",
      locale: "en",
    });
    expect(res.status).toBe(200);
    expect(state.db.notifications).toHaveLength(0);
  });
});

describe("PayPal checkout return callback", () => {
  beforeEach(() => {
    state.db = new FakeD1();
    state.user = customer;
    state.paypalConfigured = true;
    state.quoteCheckout = true;
    state.createOrderCalls = 0;
    state.createOrderImpl = null;
    state.captureCalls = 0;
    state.captureImpl = null;
    state.releaseCalls = 0;
    state.releaseImpl = null;
    state.refundCalls = 0;
    state.refundImpl = null;
    resetPayPalCapture();
  });

  async function createPaypalBooking() {
    const res = await createBookingRequest({
      bookingType: "booking",
      providerId: "prov_1",
      serviceId: "svc_1",
      notes: "Airport pickup for two",
      locale: "en",
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { bookingId: string; paypalApproveUrl?: string };
    expect(data.paypalApproveUrl).toBeTruthy();
    return data.bookingId;
  }

  it("happy path captures and holds escrow with provider_name 'paypal'", async () => {
    const bookingId = await createPaypalBooking();
    expect(state.db.bookings[0].escrow_status).toBe("unpaid");
    expect(state.db.bookings[0].amount_cents).toBe(20000);

    const res = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?paid=1`);
    expect(state.capturePayPalCalls).toBe(1);

    const booking = state.db.bookings[0];
    expect(booking.status).toBe("confirmed");
    expect(booking.escrow_status).toBe("held");
    expect(booking.auto_release_at).toBeTruthy();
    expect(state.db.payments).toHaveLength(1);
    expect(state.db.payments[0].provider_name).toBe("paypal");
    expect(state.db.payments[0].external_id).toBe("paypal_cap_1");
    expect(state.db.payments[0].amount_cents).toBe(20000);
    expect(state.db.audits.map((a) => a.action)).toContain("payment.paypal_captured");
  });

  it("duplicate callback (refresh) does not capture or insert a second payment", async () => {
    const bookingId = await createPaypalBooking();
    expect((await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`)).status).toBe(307);

    const again = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(again.status).toBe(307);
    expect(again.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?paid=1`);
    expect(state.capturePayPalCalls).toBe(1);
    expect(state.db.payments).toHaveLength(1);
  });

  it("failed or expired payment leaves booking unpaid and allows a retry", async () => {
    const bookingId = await createPaypalBooking();
    state.capturePayPalImpl = async () => {
      throw new Error("ORDER_EXPIRED");
    };
    const failed = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(failed.status).toBe(307);
    expect(failed.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?payment=failed`);
    expect(state.db.bookings[0].status).toBe("requested");
    expect(state.db.bookings[0].escrow_status).toBe("unpaid");
    expect(state.db.payments).toHaveLength(0);

    // Retry with the saved order: a non-COMPLETED capture status is treated as a failure too.
    state.capturePayPalImpl = async () => ({ captureId: "cap_2", status: "PENDING" });
    const pending = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(pending.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?payment=failed`);
    expect(state.db.bookings[0].escrow_status).toBe("unpaid");

    // Pay again to save a new order (order_2), then the capture succeeds.
    expect((await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" })).status).toBe(200);
    state.capturePayPalImpl = async () => ({ captureId: "cap_3", status: "COMPLETED" });
    const ok = await paypalRequest(`token=order_2&bookingId=${bookingId}&locale=en`);
    expect(ok.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?paid=1`);
    expect(state.db.bookings[0].escrow_status).toBe("held");
    expect(state.db.payments).toHaveLength(1);
  });

  it("rejects another user's callback without capturing", async () => {    const bookingId = await createPaypalBooking();
    state.user = { ...customer, id: "usr_other" };
    const res = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(res.headers.get("location")).toBe(`${ORIGIN}/en/dashboard?payment=forbidden`);
    expect(state.capturePayPalCalls).toBe(0);
    expect(state.db.bookings[0].escrow_status).toBe("unpaid");
  });

  it("refuses a captured order that belongs to another booking", async () => {
    const bookingId = await createPaypalBooking();
    state.capturePayPalImpl = async (orderId) => ({
      captureId: "cap_other",
      status: "COMPLETED",
      orderId,
      customId: "bk_other",
      referenceId: "bk_other",
      amountValue: "200.00",
      currencyCode: "USD",
    });
    const res = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?payment=mismatch`);
    expect(state.db.payments).toHaveLength(0);
    expect(state.db.bookings[0].status).toBe("requested");
    expect(state.db.bookings[0].escrow_status).toBe("unpaid");
    expect(state.db.bookings[0].auto_release_at).toBeNull();
  });

  it("refuses a captured order whose amount does not match the booking", async () => {
    const bookingId = await createPaypalBooking();
    state.capturePayPalImpl = async (orderId) => ({
      captureId: "cap_under",
      status: "COMPLETED",
      orderId,
      customId: bookingId,
      referenceId: bookingId,
      amountValue: "1.00",
      currencyCode: "USD",
    });
    const res = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?payment=mismatch`);
    expect(state.db.payments).toHaveLength(0);
    expect(state.db.bookings[0].status).toBe("requested");
    expect(state.db.bookings[0].escrow_status).toBe("unpaid");
    expect(state.db.bookings[0].auto_release_at).toBeNull();

    // A different returned order id is refused too.
    state.capturePayPalImpl = async () => ({
      captureId: "cap_wrong_order",
      status: "COMPLETED",
      orderId: "order_other",
      customId: bookingId,
      referenceId: bookingId,
      amountValue: "200.00",
      currencyCode: "USD",
    });
    const wrongOrder = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(wrongOrder.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?payment=mismatch`);
    expect(state.db.payments).toHaveLength(0);
    expect(state.db.bookings[0].escrow_status).toBe("unpaid");
  });

  it("refuses a return whose order token is not the saved order", async () => {
    const bookingId = await createPaypalBooking(); // saves order_1
    const pay = await patchBookingRequest(bookingId, { action: "pay_escrow", locale: "en" });
    expect(pay.status).toBe(200); // saves order_2
    const stale = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(stale.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?payment=mismatch`);
    expect(state.capturePayPalCalls).toBe(0);
    expect(state.db.bookings[0].escrow_status).toBe("unpaid");
    expect(state.db.payments).toHaveLength(0);

    const ok = await paypalRequest(`token=order_2&bookingId=${bookingId}&locale=en`);
    expect(ok.headers.get("location")).toBe(`${ORIGIN}/en/bookings/${bookingId}?paid=1`);
    expect(state.db.bookings[0].paypal_order_id).toBe("order_2");
    expect(state.db.bookings[0].paypal_capture_id).toBe("cap_1");
  });

  it("requires login and sanitizes the locale to stop open redirects", async () => {
    const bookingId = await createPaypalBooking();
    state.user = null;
    const anon = await paypalRequest(`token=order_1&bookingId=${bookingId}&locale=en`);
    expect(anon.headers.get("location")).toContain("/en/auth/login?next=");
    expect(state.db.bookings[0].escrow_status).toBe("unpaid");

    const evil = await paypalRequest(`bookingId=${bookingId}&locale=%2F%2Fevil.test`);
    expect(evil.status).toBe(307);
    const location = new URL(evil.headers.get("location")!);
    expect(location.origin).toBe(ORIGIN);
    expect(location.pathname).toContain("/en/");
  });
});
