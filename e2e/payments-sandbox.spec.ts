import { expect, test } from "@playwright/test";
import { DIRECT_QUOTE_ONLY, ESCROW_MODE, ESCROW_SANDBOX_ONLY } from "./payments-mode";

// Local payment-mode check. No external request is made.
// - sandbox-off (default): the server has no PayPal keys, so /api/health
//   reports direct_quote.
// - sandbox-mocked (E2E_PAYPAL_CONFIGURED=true): the local dev server has fake
//   or sandbox PayPal keys set, so /api/health reports paypal. Unit tests cover
//   the mocked create/capture/failure paths with zero network calls.
test.describe("Payment mode wiring (local)", () => {
  test("sandbox-off: health reports direct_quote and quote checkout is off", async ({ request }) => {
    test.skip(ESCROW_MODE, DIRECT_QUOTE_ONLY);
    const res = await request.get("/api/health");
    expect(res.ok()).toBeTruthy();
    const body = (await res.json()) as { paymentsMode?: string; paypalConfigured?: boolean };
    expect(body.paymentsMode).toBe("direct_quote");
    expect(body.paypalConfigured).toBe(false);
  });

  test("sandbox-mocked: health reports paypal when local sandbox keys are set", async ({
    request,
  }) => {
    test.skip(!ESCROW_MODE, ESCROW_SANDBOX_ONLY);
    const res = await request.get("/api/health");
    expect(res.ok()).toBeTruthy();
    const body = (await res.json()) as { paymentsMode?: string; paypalConfigured?: boolean };
    expect(body.paymentsMode).toBe("paypal");
    expect(body.paypalConfigured).toBe(true);
  });
});
