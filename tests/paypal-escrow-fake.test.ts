import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

vi.mock("@cloudflare/next-on-pages", () => ({
  getRequestContext: () => ({ env: {} }),
}));

type BookingRow = {
  id: string;
  customer_id: string;
  provider_id: string | null;
  title: string;
  status: string;
  escrow_status: string;
  amount_cents: number;
  platform_fee_cents: number;
  auto_release_at: string | null;
  paypal_order_id?: string | null;
  paypal_capture_id?: string | null;
};

type PaymentRow = {
  id: string;
  booking_id: string;
  provider_name: string;
  external_id: string;
  amount_cents: number;
  platform_fee_cents: number;
  status: string;
};

const hoisted = vi.hoisted(() => ({
  env: {} as Record<string, string | undefined>,
  db: null as unknown as FakeDb,
  user: { id: "usr_cust", role: "customer" as const },
}));

class FakeDb {
  bookings: BookingRow[] = [];
  payments: PaymentRow[] = [];

  prepare(sql: string) {
    const self = this;
    const stmt = {
      params: [] as unknown[],
      bind(...params: unknown[]) {
        stmt.params = params;
        return stmt;
      },
      async first<T>() {
        if (sql.includes("FROM bookings")) {
          const [id] = stmt.params as [string];
          return (self.bookings.find((b) => b.id === id) ?? null) as unknown as T;
        }
        throw new Error(`Unhandled .first(): ${sql}`);
      },
      async run() {
        if (sql.includes("UPDATE bookings") && sql.includes("SET paypal_order_id = ?")) {
          const [orderId, id] = stmt.params as [string, string];
          const b = self.bookings.find((x) => x.id === id);
          if (b) b.paypal_order_id = orderId;
          return { meta: { changes: b ? 1 : 0 } };
        }
        if (sql.includes("UPDATE bookings") && sql.includes("SET paypal_capture_id = ?")) {
          const [captureId, id] = stmt.params as [string, string];
          const b = self.bookings.find((x) => x.id === id);
          if (b) b.paypal_capture_id = captureId;
          return { meta: { changes: b ? 1 : 0 } };
        }
        if (sql.includes("UPDATE bookings") && sql.includes("SET status = 'confirmed', escrow_status = 'held'")) {
          const [autoReleaseAt, id] = stmt.params as [string, string];
          const b = self.bookings.find((x) => x.id === id);
          if (!b || b.escrow_status !== "unpaid" || b.status === "cancelled" || b.status === "completed") {
            return { meta: { changes: 0 } };
          }
          b.status = "confirmed";
          b.escrow_status = "held";
          b.auto_release_at = autoReleaseAt;
          return { meta: { changes: 1 } };
        }
        if (sql.includes("UPDATE bookings") && sql.includes("SET status = ?, escrow_status = 'unpaid'")) {
          const [prevStatus, id] = stmt.params as [string, string];
          const b = self.bookings.find((x) => x.id === id);
          if (!b || b.escrow_status !== "held") return { meta: { changes: 0 } };
          b.status = prevStatus;
          b.escrow_status = "unpaid";
          b.auto_release_at = null;
          return { meta: { changes: 1 } };
        }
        if (sql.includes("INSERT INTO payments")) {
          const [id, booking_id, external_id, amount_cents, platform_fee_cents] = stmt.params as [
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
          return { meta: { changes: 1 } };
        }
        throw new Error(`Unhandled .run(): ${sql}`);
      },
    };
    return stmt;
  }
}

vi.mock("@/lib/db/client", () => ({
  ensureDatabaseReady: async () => hoisted.db,
  getEnvVar: (key: string) => hoisted.env[key],
}));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: async () => hoisted.user,
}));

vi.mock("@/lib/db/queries", () => ({
  getAutoReleaseDays: async () => 14,
  getCommissionRateBps: async () => 1200,
  getBookingDetail: async (id: string) => hoisted.db.bookings.find((b) => b.id === id) ?? null,
  logAudit: async () => undefined,
}));

vi.mock("@/lib/notifications", () => ({
  getAppBaseUrl: (url: string) => new URL(url).origin,
}));

import { PATCH as patchBooking } from "@/app/api/bookings/[id]/route";
import { GET as paypalReturn } from "@/app/api/payments/paypal/route";

const ORIGIN = "http://localhost";
const HOSTS: string[] = [];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Fake PayPal sandbox: every call stays in memory. No real network request.
function installFakeSandbox(options: { captureFails?: boolean } = {}) {
  const calls: string[] = [];
  const mock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    HOSTS.push(new URL(url).hostname);
    if (url.endsWith("/v1/oauth2/token")) {
      return jsonResponse({ access_token: "tok_fake" });
    }
    if (url === "https://api-m.sandbox.paypal.com/v2/checkout/orders") {
      return jsonResponse({
        id: "ORDER-FAKE-1",
        links: [
          {
            rel: "approve",
            href: "https://www.sandbox.paypal.com/checkoutnow?token=ORDER-FAKE-1",
          },
        ],
      });
    }
    if (url.endsWith("/v2/checkout/orders/ORDER-FAKE-1/capture")) {
      if (options.captureFails) {
        return jsonResponse({ name: "UNPROCESSABLE_ENTITY" }, 422);
      }
      return jsonResponse({
        id: "ORDER-FAKE-1",
        status: "COMPLETED",
        purchase_units: [
          {
            custom_id: "bk_fake_1",
            reference_id: "bk_fake_1",
            amount: { currency_code: "USD", value: "125.00" },
            payments: { captures: [{ id: "CAP-FAKE-1" }] },
          },
        ],
      });
    }
    throw new Error(`Unexpected PayPal URL: ${url}`);
  });
  vi.stubGlobal("fetch", mock);
  return { calls, mock };
}

function seedQuotedBooking(escrow: "unpaid" | "held" = "unpaid") {
  const db = new FakeDb();
  db.bookings.push({
    id: "bk_fake_1",
    customer_id: "usr_cust",
    provider_id: "prov_1",
    title: "Airport pickup",
    status: escrow === "held" ? "confirmed" : "quoted",
    escrow_status: escrow,
    amount_cents: 12500,
    platform_fee_cents: 1500,
    auto_release_at: null,
    paypal_order_id: null,
    paypal_capture_id: null,
  });
  hoisted.db = db;
  return db;
}

function payRequest(id: string) {
  return patchBooking(
    new Request(`${ORIGIN}/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify({ action: "pay_escrow", locale: "en" }),
    }),
    { params: Promise.resolve({ id }) }
  );
}

function returnRequest(bookingId: string) {
  return paypalReturn(
    new Request(`${ORIGIN}/api/payments/paypal?token=ORDER-FAKE-1&bookingId=${bookingId}&locale=en`)
  );
}

describe("Escrow checkout with a fake PayPal sandbox (no network)", () => {
  beforeEach(() => {
    HOSTS.length = 0;
    hoisted.env = {
      PAYPAL_CLIENT_ID: "fake-sandbox-id",
      PAYPAL_CLIENT_SECRET: "fake-sandbox-secret",
      PAYPAL_ENV: "sandbox",
      PAYPAL_QUOTE_CHECKOUT_ENABLED: "true",
    };
    seedQuotedBooking();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates a sandbox order on pay_escrow and captures it on return", async () => {
    const sandbox = installFakeSandbox();
    const db = hoisted.db;

    const pay = await payRequest("bk_fake_1");
    expect(pay.status).toBe(200);
    const payData = (await pay.json()) as { paypalApproveUrl?: string };
    expect(payData.paypalApproveUrl).toBe(
      "https://www.sandbox.paypal.com/checkoutnow?token=ORDER-FAKE-1"
    );
    // The booking stays unpaid until the return callback captures the order.
    expect(db.bookings[0].escrow_status).toBe("unpaid");
    expect(db.bookings[0].paypal_order_id).toBe("ORDER-FAKE-1");
    expect(db.payments).toHaveLength(0);

    const callback = await returnRequest("bk_fake_1");
    expect(callback.status).toBe(307);
    expect(callback.headers.get("location")).toBe(`${ORIGIN}/en/bookings/bk_fake_1?paid=1`);
    expect(db.bookings[0].status).toBe("confirmed");
    expect(db.bookings[0].escrow_status).toBe("held");
    expect(db.bookings[0].paypal_order_id).toBe("ORDER-FAKE-1");
    expect(db.bookings[0].paypal_capture_id).toBe("CAP-FAKE-1");
    expect(db.payments).toHaveLength(1);
    expect(db.payments[0].provider_name).toBe("paypal");
    expect(db.payments[0].external_id).toBe("paypal_CAP-FAKE-1");
    expect(db.payments[0].amount_cents).toBe(12500);

    // All calls went to the sandbox host; never the live host.
    expect(sandbox.calls.length).toBeGreaterThan(0);
    expect(HOSTS).toEqual(HOSTS.map(() => "api-m.sandbox.paypal.com"));
    expect(sandbox.calls.some((u) => u.includes("api-m.paypal.com"))).toBe(false);
  });

  it("capture failure returns the booking to unpaid and records no payment", async () => {
    const sandbox = installFakeSandbox({ captureFails: true });
    const db = hoisted.db;

    const pay = await payRequest("bk_fake_1");
    expect(pay.status).toBe(200);

    const callback = await returnRequest("bk_fake_1");
    expect(callback.status).toBe(307);
    expect(callback.headers.get("location")).toBe(
      `${ORIGIN}/en/bookings/bk_fake_1?payment=failed`
    );
    expect(db.bookings[0].status).toBe("quoted");
    expect(db.bookings[0].escrow_status).toBe("unpaid");
    expect(db.payments).toHaveLength(0);
    expect(HOSTS.every((h) => h === "api-m.sandbox.paypal.com")).toBe(true);
    expect(sandbox.calls.some((u) => u.includes("api-m.paypal.com"))).toBe(false);
  });

  it("return with an order token that is not the saved order is refused before capture", async () => {
    const sandbox = installFakeSandbox();
    const db = hoisted.db;

    const pay = await payRequest("bk_fake_1");
    expect(pay.status).toBe(200);
    // Simulate a stale or foreign token: the saved order id does not match.
    db.bookings[0].paypal_order_id = "ORDER-OTHER";

    const callback = await returnRequest("bk_fake_1");
    expect(callback.status).toBe(307);
    expect(callback.headers.get("location")).toBe(
      `${ORIGIN}/en/bookings/bk_fake_1?payment=mismatch`
    );
    expect(sandbox.calls.some((u) => u.includes("/capture"))).toBe(false);
    expect(db.bookings[0].escrow_status).toBe("unpaid");
    expect(db.bookings[0].paypal_capture_id).toBeNull();
    expect(db.payments).toHaveLength(0);
  });

  it("sandbox off (no keys): pay_escrow is refused with 400 and makes zero requests", async () => {
    hoisted.env = {};
    const fetchMock = vi.fn(() => {
      throw new Error("no request may leave the app when PayPal is off");
    });
    vi.stubGlobal("fetch", fetchMock);

    const pay = await payRequest("bk_fake_1");
    expect(pay.status).toBe(400);
    expect(hoisted.db.bookings[0].escrow_status).toBe("unpaid");
    expect(hoisted.db.payments).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keys set but PAYPAL_QUOTE_CHECKOUT_ENABLED off: pay_escrow is refused with 400 and zero requests", async () => {
    delete hoisted.env.PAYPAL_QUOTE_CHECKOUT_ENABLED;
    const fetchMock = vi.fn(() => {
      throw new Error("no request may leave the app when the flag is off");
    });
    vi.stubGlobal("fetch", fetchMock);

    const pay = await payRequest("bk_fake_1");
    expect(pay.status).toBe(400);
    expect(hoisted.db.bookings[0].escrow_status).toBe("unpaid");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
