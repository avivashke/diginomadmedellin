import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

vi.mock("@cloudflare/next-on-pages", () => ({
  getRequestContext: () => ({ env: {} }),
}));

type BookingRow = {
  id: string;
  customer_id: string;
  status: string;
  escrow_status: string;
  amount_cents: number;
  platform_fee_cents: number;
  auto_release_at: string | null;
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
  audits: [] as Array<{ actorId: string | null; action: string; entityId: string | null; metadata?: unknown }>,
  autoReleaseDays: 14,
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
        if (sql.includes("UPDATE bookings") && sql.includes("SET paypal_capture_id = ?")) {
          const [captureId, id] = stmt.params as [string, string];
          const b = self.bookings.find((x) => x.id === id);
          if (b) b.paypal_capture_id = captureId;
          return { meta: { changes: b ? 1 : 0 } };
        }
        if (sql.includes("UPDATE bookings") && sql.includes("escrow_status = 'held'")) {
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
        if (sql.includes("INSERT INTO payments")) {
          if (!sql.includes("'paypal'")) throw new Error("payments insert must save provider_name 'paypal'");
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

vi.mock("@/lib/db/queries", () => ({
  getAutoReleaseDays: async () => hoisted.autoReleaseDays,
  logAudit: async (
    actorId: string | null,
    action: string,
    _entityType: string,
    entityId: string | null,
    metadata?: unknown
  ) => {
    hoisted.audits.push({ actorId, action, entityId, metadata });
  },
}));

import {
  assertPayPalKeysPresent,
  capturePayPalOrder,
  isPayPalConfigured,
  isPayPalWebhookEnabled,
  isQuoteCheckoutEnabled,
  createPayPalOrder,
  getPayPalApiBase,
  getPayPalConfig,
  getPayPalEnv,
  getPaymentProvider,
  refundPayPalCapture,
  verifyPayPalWebhookSignature,
  type PayPalWebhookHeaders,
} from "@/lib/payments";
import {
  extractBookingIdFromCaptureResource,
  extractCaptureAmount,
  POST as paypalWebhook,
} from "@/app/api/webhooks/paypal/route";

const SANDBOX_ENV: Record<string, string> = {
  PAYPAL_CLIENT_ID: "sandbox-client-id",
  PAYPAL_CLIENT_SECRET: "sandbox-client-secret",
  PAYPAL_ENV: "sandbox",
};

const SIGNATURE_HEADERS: PayPalWebhookHeaders = {
  "paypal-auth-algo": "SHA256withRSA",
  "paypal-cert-url": "https://api.sandbox.paypal.com/v1/notifications/certs/CERT-1",
  "paypal-transmission-id": "tx-1",
  "paypal-transmission-sig": "sig-1",
  "paypal-transmission-time": "2026-12-22T00:00:00Z",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function installFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const mock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/v1/oauth2/token")) {
      return jsonResponse({ access_token: "tok_test" });
    }
    return handler(url, init);
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

function webhookRequest(body: string, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/webhooks/paypal", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
}

function stubEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: "WH-EVT-1",
    event_type: "PAYMENT.CAPTURE.COMPLETED",
    resource: {
      id: "CAP-1",
      status: "COMPLETED",
      custom_id: "bk_webhook_1",
      amount: { currency_code: "USD", value: "100.00" },
    },
    ...overrides,
  };
}

describe("PayPal Orders v2 with mocked HTTP", () => {
  beforeEach(() => {
    hoisted.env = { ...SANDBOX_ENV };
    hoisted.db = new FakeDb();
    hoisted.audits = [];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("createPayPalOrder sends a sandbox order with booking custom_id and returns the approve URL", async () => {
    const fetchMock = installFetch((url) => {
      if (url === "https://api-m.sandbox.paypal.com/v2/checkout/orders") {
        return jsonResponse({
          id: "ORDER-1",
          links: [
            { rel: "self", href: "https://api.sandbox.paypal.com/v2/checkout/orders/ORDER-1" },
            { rel: "approve", href: "https://www.sandbox.paypal.com/checkoutnow?token=ORDER-1" },
          ],
        });
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    const order = await createPayPalOrder({
      bookingId: "bk_1",
      title: "Airport pickup",
      amountCents: 12500,
      returnUrl: "http://localhost/api/payments/paypal?bookingId=bk_1&locale=en",
      cancelUrl: "http://localhost/en/bookings/bk_1?payment=cancelled",
    });

    expect(order).toEqual({
      orderId: "ORDER-1",
      approveUrl: "https://www.sandbox.paypal.com/checkoutnow?token=ORDER-1",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [orderUrl, orderInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(orderUrl).toBe("https://api-m.sandbox.paypal.com/v2/checkout/orders");
    expect((orderInit.headers as Record<string, string>).Authorization).toBe("Bearer tok_test");
    const sent = JSON.parse(String(orderInit.body)) as {
      intent: string;
      purchase_units: Array<{ reference_id: string; custom_id: string; amount: { currency_code: string; value: string } }>;
    };
    expect(sent.intent).toBe("CAPTURE");
    expect(sent.purchase_units[0].reference_id).toBe("bk_1");
    expect(sent.purchase_units[0].custom_id).toBe("bk_1");
    expect(sent.purchase_units[0].amount).toEqual({ currency_code: "USD", value: "125.00" });
  });

  it("capturePayPalOrder returns the capture id and throws on a PayPal error", async () => {
    installFetch((url) => {
      if (url.endsWith("/v2/checkout/orders/ORDER-1/capture")) {
        return jsonResponse({
          id: "ORDER-1",
          status: "COMPLETED",
          purchase_units: [
            {
              custom_id: "bk_1",
              reference_id: "bk_1",
              amount: { currency_code: "USD", value: "125.00" },
              payments: { captures: [{ id: "CAP-9" }] },
            },
          ],
        });
      }
      return jsonResponse({ name: "UNPROCESSABLE_ENTITY" }, 422);
    });

    await expect(capturePayPalOrder("ORDER-1")).resolves.toEqual({
      captureId: "CAP-9",
      status: "COMPLETED",
      orderId: "ORDER-1",
      customId: "bk_1",
      referenceId: "bk_1",
      amountValue: "125.00",
      currencyCode: "USD",
    });
    await expect(capturePayPalOrder("ORDER-BAD")).rejects.toThrow(/PayPal capture failed \(422\)/);
  });

  it("refundPayPalCapture calls the sandbox refund endpoint for the capture", async () => {
    const fetchMock = installFetch((url) => {
      if (url === "https://api-m.sandbox.paypal.com/v2/payments/captures/CAP-9/refund") {
        return jsonResponse({ id: "REFUND-7", status: "COMPLETED" });
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    await expect(refundPayPalCapture("CAP-9")).resolves.toEqual({ refundId: "REFUND-7", status: "COMPLETED" });
    const [refundUrl, refundInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(refundUrl).toBe("https://api-m.sandbox.paypal.com/v2/payments/captures/CAP-9/refund");
    expect(refundInit.method).toBe("POST");
  });
});

describe("PayPal env config and sandbox guard", () => {
  beforeEach(() => {
    hoisted.env = {};
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defaults to sandbox/off with no env and no keys (direct_quote)", () => {
    expect(getPayPalEnv()).toBe("sandbox");
    expect(getPayPalConfig()).toEqual({
      env: "sandbox",
      sandbox: true,
      configured: false,
      quoteCheckoutEnabled: false,
      webhookEnabled: false,
    });
    expect(getPayPalApiBase()).toBe("https://api-m.sandbox.paypal.com");
    expect(getPaymentProvider().name).toBe("mock");
  });

  it("reads PAYPAL_ENV: live/production select the live host", () => {
    hoisted.env = { PAYPAL_ENV: "live" };
    expect(getPayPalEnv()).toBe("live");
    expect(getPayPalApiBase()).toBe("https://api-m.paypal.com");
    hoisted.env = { PAYPAL_ENV: "production" };
    expect(getPayPalEnv()).toBe("live");
    hoisted.env = { PAYPAL_ENV: "sandbox" };
    expect(getPayPalEnv()).toBe("sandbox");
  });

  it("trims whitespace in client keys and flags", () => {
    hoisted.env = {
      PAYPAL_CLIENT_ID: "  sandbox-client-id  ",
      PAYPAL_CLIENT_SECRET: "  sandbox-client-secret  ",
      PAYPAL_QUOTE_CHECKOUT_ENABLED: "  true  ",
      PAYPAL_WEBHOOK_ENABLED: "  true  ",
      PAYPAL_WEBHOOK_VERIFY_STUB: "  true  ",
    };
    expect(isPayPalConfigured()).toBe(true);
    expect(isQuoteCheckoutEnabled()).toBe(true);
    expect(isPayPalWebhookEnabled()).toBe(true);
    expect(getPaymentProvider().name).toBe("paypal");
  });

  it("treats whitespace-only client keys as not configured", () => {
    hoisted.env = {
      PAYPAL_CLIENT_ID: "   ",
      PAYPAL_CLIENT_SECRET: "   ",
    };
    expect(isPayPalConfigured()).toBe(false);
    expect(isQuoteCheckoutEnabled()).toBe(false);
    expect(isPayPalWebhookEnabled()).toBe(false);
    expect(getPaymentProvider().name).toBe("mock");
  });

  it("refuses live and sandbox calls before any fetch when keys are absent", async () => {
    const fetchMock = vi.fn(() => {
      throw new Error("no network call is allowed without keys");
    });
    vi.stubGlobal("fetch", fetchMock);

    hoisted.env = { PAYPAL_ENV: "live" };
    expect(() => assertPayPalKeysPresent()).toThrow(/Live PayPal calls are refused/i);
    await expect(
      createPayPalOrder({
        bookingId: "bk_1",
        title: "Airport pickup",
        amountCents: 1000,
        returnUrl: "http://localhost/return",
        cancelUrl: "http://localhost/cancel",
      })
    ).rejects.toThrow(/Live PayPal calls are refused/i);
    await expect(capturePayPalOrder("ORDER-1")).rejects.toThrow(/Live PayPal calls are refused/i);
    await expect(refundPayPalCapture("CAP-1")).rejects.toThrow(/Live PayPal calls are refused/i);

    hoisted.env = {};
    expect(() => assertPayPalKeysPresent()).toThrow(/sandbox calls are refused/i);
    await expect(capturePayPalOrder("ORDER-1")).rejects.toThrow(/sandbox calls are refused/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("getPaymentProvider switches on PayPal keys", () => {
  beforeEach(() => {
    hoisted.env = { ...SANDBOX_ENV };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the mock tracker only when PayPal keys are missing (direct_quote)", () => {
    expect(getPaymentProvider().name).toBe("paypal");
    hoisted.env = {};
    expect(getPaymentProvider().name).toBe("mock");
  });

  it("uses PayPal when keys are set: real refund, explicit not-implemented errors for release and capture", async () => {
    installFetch((url) => {
      if (url.endsWith("/v2/payments/captures/CAP-1/refund")) {
        return jsonResponse({ id: "REFUND-1", status: "COMPLETED" });
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    const provider = getPaymentProvider();
    expect(provider.name).toBe("paypal");

    await expect(provider.refundEscrow({ externalPaymentId: "paypal_CAP-1" })).resolves.toEqual({
      refundExternalId: "paypal_REFUND-1",
    });
    await expect(provider.refundEscrow({ externalPaymentId: "mock_1" })).rejects.toThrow(
      /needs a PayPal capture id/
    );
    await expect(
      provider.releaseEscrow({ externalPaymentId: "paypal_CAP-1", providerPayoutCents: 8800 })
    ).rejects.toThrow(/not implemented/i);
    await expect(
      provider.captureEscrow({
        bookingId: "bk_1",
        amountCents: 1000,
        platformFeeCents: 120,
        customerEmail: "c@test.local",
      })
    ).rejects.toThrow(/return callback or webhook/i);
  });
});

describe("PayPal webhook signature verification", () => {
  beforeEach(() => {
    hoisted.env = { ...SANDBOX_ENV };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sandbox stub accepts only requests with all five signature headers", async () => {
    hoisted.env.PAYPAL_WEBHOOK_VERIFY_STUB = "true";
    await expect(
      verifyPayPalWebhookSignature({ headers: SIGNATURE_HEADERS, event: stubEvent() })
    ).resolves.toEqual({ valid: true, stub: true });
    await expect(
      verifyPayPalWebhookSignature({
        headers: { ...SIGNATURE_HEADERS, "paypal-transmission-sig": null },
        event: stubEvent(),
      })
    ).resolves.toEqual({ valid: false, stub: true });
  });

  it("sandbox stub is refused when PAYPAL_ENV is live", async () => {
    hoisted.env.PAYPAL_WEBHOOK_VERIFY_STUB = "true";
    hoisted.env.PAYPAL_ENV = "live";
    await expect(
      verifyPayPalWebhookSignature({ headers: SIGNATURE_HEADERS, event: stubEvent() })
    ).rejects.toThrow(/only allowed in sandbox/i);
  });

  it("real verification calls PayPal with PAYPAL_WEBHOOK_ID and reads verification_status", async () => {
    hoisted.env.PAYPAL_WEBHOOK_ID = "WH-CONFIG-1";
    let status = "SUCCESS";
    const fetchMock = installFetch((url, init) => {
      expect(url).toBe("https://api-m.sandbox.paypal.com/v1/notifications/verify-webhook-signature");
      const body = JSON.parse(String(init?.body)) as { webhook_id: string; transmission_id: string };
      expect(body.webhook_id).toBe("WH-CONFIG-1");
      expect(body.transmission_id).toBe("tx-1");
      return jsonResponse({ verification_status: status });
    });

    await expect(
      verifyPayPalWebhookSignature({ headers: SIGNATURE_HEADERS, event: stubEvent() })
    ).resolves.toEqual({ valid: true, stub: false });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    status = "FAILURE";
    await expect(
      verifyPayPalWebhookSignature({ headers: SIGNATURE_HEADERS, event: stubEvent() })
    ).resolves.toEqual({ valid: false, stub: false });
  });

  it("throws when neither the stub nor PAYPAL_WEBHOOK_ID is configured", async () => {
    await expect(
      verifyPayPalWebhookSignature({ headers: SIGNATURE_HEADERS, event: stubEvent() })
    ).rejects.toThrow(/webhook ID is not configured/i);
  });
});

describe("PayPal webhook route", () => {
  const headers = {
    "paypal-auth-algo": SIGNATURE_HEADERS["paypal-auth-algo"]!,
    "paypal-cert-url": SIGNATURE_HEADERS["paypal-cert-url"]!,
    "paypal-transmission-id": SIGNATURE_HEADERS["paypal-transmission-id"]!,
    "paypal-transmission-sig": SIGNATURE_HEADERS["paypal-transmission-sig"]!,
    "paypal-transmission-time": SIGNATURE_HEADERS["paypal-transmission-time"]!,
  };

  function seedUnpaidBooking() {
    const db = new FakeDb();
    db.bookings.push({
      id: "bk_webhook_1",
      customer_id: "usr_cust",
      status: "quoted",
      escrow_status: "unpaid",
      amount_cents: 10000,
      platform_fee_cents: 1200,
      auto_release_at: null,
    });
    hoisted.db = db;
    return db;
  }

  beforeEach(() => {
    hoisted.env = {
      ...SANDBOX_ENV,
      PAYPAL_WEBHOOK_ENABLED: "true",
      PAYPAL_WEBHOOK_VERIFY_STUB: "true",
    };
    seedUnpaidBooking();
    hoisted.audits = [];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns 503 when PAYPAL_WEBHOOK_ENABLED is not true", async () => {
    delete hoisted.env.PAYPAL_WEBHOOK_ENABLED;
    const res = await paypalWebhook(webhookRequest(JSON.stringify(stubEvent()), headers));
    expect(res.status).toBe(503);
    expect(hoisted.db.bookings[0].escrow_status).toBe("unpaid");
  });

  it("rejects bad JSON, missing signature headers, and unknown event shapes", async () => {
    expect((await paypalWebhook(webhookRequest("not-json", headers))).status).toBe(400);

    const unsigned = await paypalWebhook(webhookRequest(JSON.stringify(stubEvent()), {}));
    expect(unsigned.status).toBe(401);
    expect(hoisted.db.bookings[0].escrow_status).toBe("unpaid");

    const otherEvent = await paypalWebhook(
      webhookRequest(JSON.stringify(stubEvent({ event_type: "PAYMENT.CAPTURE.REFUNDED" })), headers)
    );
    expect(otherEvent.status).toBe(200);
    expect((await otherEvent.json()) as { ignored: boolean }).toEqual({ ok: true, ignored: true });
    expect(hoisted.db.bookings[0].escrow_status).toBe("unpaid");
  });

  it("captures an unpaid booking once and records provider_name 'paypal'", async () => {
    const db = hoisted.db;
    const res = await paypalWebhook(webhookRequest(JSON.stringify(stubEvent()), headers));
    expect(res.status).toBe(200);
    expect((await res.json()) as { ok: boolean; bookingId: string }).toEqual({
      ok: true,
      bookingId: "bk_webhook_1",
    });

    const booking = db.bookings[0];
    expect(booking.status).toBe("confirmed");
    expect(booking.escrow_status).toBe("held");
    expect(booking.auto_release_at).toBeTruthy();
    expect(booking.paypal_capture_id).toBe("CAP-1");
    expect(db.payments).toHaveLength(1);
    expect(db.payments[0].provider_name).toBe("paypal");
    expect(db.payments[0].external_id).toBe("paypal_CAP-1");
    expect(db.payments[0].amount_cents).toBe(10000);
    expect(db.payments[0].platform_fee_cents).toBe(1200);
    expect(hoisted.audits.map((a) => a.action)).toContain("payment.paypal_webhook_captured");
    expect(hoisted.audits[0].metadata).toMatchObject({ stub: true, captureId: "CAP-1" });

    // Replay of the same webhook does not capture or insert a second payment.
    const replay = await paypalWebhook(webhookRequest(JSON.stringify(stubEvent()), headers));
    expect(replay.status).toBe(200);
    expect((await replay.json()) as { duplicate: boolean }).toMatchObject({ ok: true, duplicate: true });
    expect(db.payments).toHaveLength(1);
  });

  it("rejects a webhook with a failed real signature and changes nothing", async () => {
    delete hoisted.env.PAYPAL_WEBHOOK_VERIFY_STUB;
    hoisted.env.PAYPAL_WEBHOOK_ID = "WH-CONFIG-1";
    installFetch(() => jsonResponse({ verification_status: "FAILURE" }));
    const res = await paypalWebhook(webhookRequest(JSON.stringify(stubEvent()), headers));
    expect(res.status).toBe(401);
    expect(hoisted.db.bookings[0].escrow_status).toBe("unpaid");
    expect(hoisted.db.payments).toHaveLength(0);
  });

  it("refuses a webhook whose captured amount or currency does not match the booking", async () => {
    const db = hoisted.db;

    const wrongAmount = await paypalWebhook(
      webhookRequest(
        JSON.stringify(
          stubEvent({
            resource: {
              id: "CAP-2",
              status: "COMPLETED",
              custom_id: "bk_webhook_1",
              amount: { currency_code: "USD", value: "99.00" },
            },
          })
        ),
        headers
      )
    );
    expect(wrongAmount.status).toBe(200);
    expect(await wrongAmount.json()).toEqual({ ok: true, ignored: true, reason: "amount_mismatch" });
    expect(db.bookings[0].escrow_status).toBe("unpaid");
    expect(db.payments).toHaveLength(0);
    expect(hoisted.audits).toHaveLength(0);

    const wrongCurrency = await paypalWebhook(
      webhookRequest(
        JSON.stringify(
          stubEvent({
            resource: {
              id: "CAP-3",
              status: "COMPLETED",
              custom_id: "bk_webhook_1",
              amount: { currency_code: "EUR", value: "100.00" },
            },
          })
        ),
        headers
      )
    );
    expect(wrongCurrency.status).toBe(200);
    expect(db.bookings[0].escrow_status).toBe("unpaid");
    expect(db.payments).toHaveLength(0);

    const notCompleted = await paypalWebhook(
      webhookRequest(
        JSON.stringify(
          stubEvent({
            resource: {
              id: "CAP-4",
              status: "PENDING",
              custom_id: "bk_webhook_1",
              amount: { currency_code: "USD", value: "100.00" },
            },
          })
        ),
        headers
      )
    );
    expect(notCompleted.status).toBe(200);
    expect(db.bookings[0].escrow_status).toBe("unpaid");
    expect(db.payments).toHaveLength(0);

    // The matching amount still captures after the refused webhooks.
    const ok = await paypalWebhook(webhookRequest(JSON.stringify(stubEvent()), headers));
    expect(ok.status).toBe(200);
    expect(db.bookings[0].escrow_status).toBe("held");
    expect(db.payments).toHaveLength(1);
  });

  it("reads the capture amount from resource.amount or purchase_units", () => {
    expect(extractCaptureAmount({ amount: { currency_code: "USD", value: "10.00" } })).toEqual({
      currencyCode: "USD",
      value: "10.00",
    });
    expect(
      extractCaptureAmount({ purchase_units: [{ amount: { currency_code: "USD", value: "5.00" } }] })
    ).toEqual({ currencyCode: "USD", value: "5.00" });
    expect(extractCaptureAmount({})).toEqual({ currencyCode: null, value: null });
  });

  it("reads the booking id from custom_id or purchase_units reference_id", () => {
    expect(extractBookingIdFromCaptureResource({ custom_id: "bk_a" })).toBe("bk_a");
    expect(
      extractBookingIdFromCaptureResource({ purchase_units: [{ reference_id: "bk_b" }] })
    ).toBe("bk_b");
    expect(extractBookingIdFromCaptureResource({})).toBeNull();
  });
});
