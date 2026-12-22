import { expect, test, type Page, type Locator, type APIRequestContext } from "@playwright/test";
import {
  DIRECT_QUOTE_NOTE,
  DIRECT_QUOTE_ONLY,
  ESCROW_MODE,
  ESCROW_SANDBOX_ONLY,
  PAY_BUTTON,
  patchPayEscrow,
  trackExternalRequests,
} from "./payments-mode";

// Secret-free UI click-through against a local dev server.
// Uses seeded local D1 accounts. No live PayPal, Stripe, email, or remote data is contacted.
// Two modes (see e2e/payments-mode.ts):
// - default: direct_quote. The pay button is hidden and pay_escrow is refused.
// - E2E_PAYPAL_CONFIGURED=true: escrow mode with real PayPal quote checkout.
//   Fixed-price bookings redirect to PayPal at creation; quote bookings use the
//   "Pay & Hold in Escrow" button to start PayPal checkout.
//
// In `next dev`, client components hydrate after the HTML arrives. The helper
// below retries a click until the expected UI change happens, so a click that
// lands before hydration does not fail the test.

const PROVIDER_SLUG = "colombian-passport-visas";
type Account = { email: string; password: string };

async function newAccount(request: APIRequestContext): Promise<Account> {
  const email = `e2e_${Date.now()}_${Math.floor(Math.random() * 1e6)}@nomadhub.test`;
  const password = "StrongPass!2026";
  const res = await request.post("/api/auth/signup", {
    data: {
      fullName: "E2E Guest",
      email,
      password,
      preferredLanguage: "en",
      role: "customer",
      consentAccepted: true,
    },
  });
  expect(res.ok()).toBeTruthy();
  return { email, password };
}

test.describe.configure({ timeout: 120_000 });

async function retryClick(locator: Locator, expectChange: () => Promise<void>, attempts = 6) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      // Short click timeout: if the page already moved on, retry instead of
      // waiting for the locator until the whole test times out.
      await locator.click({ timeout: 8_000 });
      await expectChange();
      return;
    } catch {
      // Click landed before hydration, or the change was slow; try again.
    }
  }
  await expectChange();
}

async function login(page: Page, account: Account) {
  await page.goto("/en/auth/login");
  await page.fill('input[type="email"]', account.email);
  await page.fill('input[type="password"]', account.password);
  await retryClick(page.getByRole("button", { name: "Log In", exact: true }), async () => {
    await page.waitForURL((url) => !url.pathname.includes("/auth/login"), { timeout: 4_000 });
  });
}

async function openProviderAsGuest(page: Page) {
  await page.goto("/en/providers");
  await page.fill('input[name="q"]', "visa");
  await page.getByRole("button", { name: "Apply Filters" }).click();
  await page.waitForURL("**/en/providers?q=visa**");
  await page.locator(`a[href="/en/providers/${PROVIDER_SLUG}"]`).first().click();
  await page.waitForURL(`**/en/providers/${PROVIDER_SLUG}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function createBookingViaForm(page: Page, notes: string, date: string) {
  await page.fill('input[type="date"]', date);
  await page.fill("textarea", notes);
  await retryClick(page.getByRole("button", { name: "Send Free Request" }), async () => {
    await page.waitForURL(/\/en\/bookings\/bk_[a-z0-9]+/, { timeout: 6_000 });
  });
  return new URL(page.url()).pathname.split("/").pop()!;
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("Guest booking journey (local, mocked payments)", () => {
  test("escrow mode desktop: search -> login return -> validation -> mock escrow -> completion -> notices", async ({
    page,
    request,
  }) => {
    test.skip(!ESCROW_MODE, ESCROW_SANDBOX_ONLY);
    const account = await newAccount(request);
    await page.setViewportSize({ width: 1280, height: 900 });

    // 1. Search and open a listing as a guest.
    await openProviderAsGuest(page);
    await expect(page.getByRole("button", { name: "Log in to Send Request" })).toBeVisible();

    // 2. Submit while logged out -> login, then return to the SAME provider page.
    await retryClick(page.getByRole("button", { name: "Log in to Send Request" }), async () => {
      await page.waitForURL("**/en/auth/login?next=**", { timeout: 4_000 });
    });
    await page.fill('input[type="email"]', account.email);
    await page.fill('input[type="password"]', account.password);
    await retryClick(page.getByRole("button", { name: "Log In", exact: true }), async () => {
      await page.waitForURL(`**/en/providers/${PROVIDER_SLUG}`, { timeout: 4_000 });
    });

    // 3. Booking form validation errors (no request leaves the browser).
    let createCalls = 0;
    page.on("request", (req) => {
      if (req.method() === "POST" && new URL(req.url()).pathname === "/api/bookings") createCalls += 1;
    });
    const validationError = page.getByText("Please describe your request in at least 6 characters.");
    const submit = page.getByRole("button", { name: "Send Free Request" });
    await retryClick(submit, async () => {
      await expect(validationError).toBeVisible({ timeout: 2_000 });
    });
    await page.fill("textarea", "hi");
    await submit.click();
    await expect(validationError).toBeVisible();
    await page.fill("textarea", "        ");
    await submit.click();
    await expect(validationError).toBeVisible();
    expect(createCalls).toBe(0);

    // 4. Valid submit -> booking detail page with pending escrow.
    const date = "2026-12-25";
    const notes = `Guest journey desktop ${Date.now()}`;
    const bookingId = await createBookingViaForm(page, notes, date);
    await expect(page.getByText(`Preferred date: ${date}`)).toBeVisible();
    await expect(page.getByText("Status: requested")).toBeVisible();
    await expect(page.getByText("Escrow: unpaid")).toBeVisible();

    // 5. Checkout with the mock provider. A double click must send one PATCH only.
    let patchCalls = 0;
    page.on("request", (req) => {
      if (req.method() === "PATCH" && new URL(req.url()).pathname === `/api/bookings/${bookingId}`) {
        patchCalls += 1;
      }
    });
    const payButton = page.getByRole("button", { name: /Pay & Hold in Escrow/ });
    await retryClick(payButton, async () => {
      await payButton.evaluate((el) => {
        (el as HTMLButtonElement).click();
        (el as HTMLButtonElement).click();
      });
      await expect(page.getByText("Status: confirmed")).toBeVisible({ timeout: 6_000 });
    });
    await expect(page.getByText("Escrow: held")).toBeVisible();
    expect(patchCalls).toBe(1);
    await expect(page.getByRole("button", { name: /Confirm Completion/ })).toBeVisible();

    // 6. Payment notices on the booking page.
    await page.goto(`/en/bookings/${bookingId}?payment=cancelled`);
    await expect(page.getByText("Payment was cancelled. No money was held.")).toBeVisible();
    await page.goto(`/en/bookings/${bookingId}?payment=failed`);
    await expect(page.getByText(/Payment failed or expired\. No money was held/)).toBeVisible();
    await page.goto(`/en/bookings/${bookingId}?paid=1`);
    await expect(page.getByText("Payment received. Escrow is now held for this booking.")).toBeVisible();

    // 7. Release escrow via confirm completion (mock release, no live payout).
    await retryClick(page.getByRole("button", { name: /Confirm Completion/ }), async () => {
      await expect(page.getByText("Status: completed")).toBeVisible({ timeout: 5_000 });
    });
    await expect(page.getByText("Escrow: released")).toBeVisible();
    await expect(page.getByRole("button", { name: /Confirm Completion/ })).toHaveCount(0);

    // 8. Dashboard notice for a rejected payment callback code.
    await page.goto("/en/dashboard?payment=forbidden");
    await expect(page.getByText("That payment belongs to a different account.")).toBeVisible();
    await expect(page.getByText("Your Bookings & Quote Requests (1)")).toBeVisible();
    await expect(page.getByText("completed").first()).toBeVisible();
  });

  test("escrow mode mobile (390x844): full guest journey and no horizontal overflow", async ({ page, request }) => {
    test.skip(!ESCROW_MODE, ESCROW_SANDBOX_ONLY);
    const account = await newAccount(request);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto("/en");
    await assertNoHorizontalOverflow(page);

    // Hero search -> results.
    await page.fill('input[name="q"]', "visa");
    await page.locator('form[action="/en/providers"] button[type="submit"]').first().click();
    await page.waitForURL("**/en/providers?q=visa**");
    await assertNoHorizontalOverflow(page);

    const profileLink = page.locator(`a[href="/en/providers/${PROVIDER_SLUG}"]`).first();
    await profileLink.scrollIntoViewIfNeeded();
    await assertNoHorizontalOverflow(page);
    await profileLink.click();
    await page.waitForURL(`**/en/providers/${PROVIDER_SLUG}`);
    await assertNoHorizontalOverflow(page);

    // Logged out -> login -> back to provider page.
    await retryClick(page.getByRole("button", { name: "Log in to Send Request" }), async () => {
      await page.waitForURL("**/en/auth/login?next=**", { timeout: 4_000 });
    });
    await assertNoHorizontalOverflow(page);
    await page.fill('input[type="email"]', account.email);
    await page.fill('input[type="password"]', account.password);
    await retryClick(page.getByRole("button", { name: "Log In", exact: true }), async () => {
      await page.waitForURL(`**/en/providers/${PROVIDER_SLUG}`, { timeout: 4_000 });
    });

    // Create booking and pay with mock provider.
    const bookingId = await createBookingViaForm(page, `Guest journey mobile ${Date.now()}`, "2026-12-28");
    await assertNoHorizontalOverflow(page);
    const payButton = page.getByRole("button", { name: /Pay & Hold in Escrow/ });
    await retryClick(payButton, async () => {
      await expect(page.getByText("Escrow: held")).toBeVisible({ timeout: 5_000 });
    });
    await assertNoHorizontalOverflow(page);

    // Bundles page renders and stays inside the viewport.
    await page.goto("/en/bundles");
    await assertNoHorizontalOverflow(page);
    await expect(page.getByRole("button", { name: /Book Bundle/ }).first()).toBeVisible();

    // Dispute the held escrow (mock state change) at mobile width.
    await page.goto(`/en/bookings/${bookingId}`);
    await retryClick(page.getByRole("button", { name: "Open Dispute" }), async () => {
      await expect(page.getByText("Status: disputed")).toBeVisible({ timeout: 5_000 });
    });
    await assertNoHorizontalOverflow(page);
  });

  test("escrow mode payment failure shows an error and a retry succeeds", async ({ page, request }) => {
    test.skip(!ESCROW_MODE, ESCROW_SANDBOX_ONLY);
    const account = await newAccount(request);
    await login(page, account);
    await page.goto(`/en/providers/${PROVIDER_SLUG}`);
    const bookingId = await createBookingViaForm(page, `Retry journey ${Date.now()}`, "2026-12-29");

    let failNext = true;
    await page.route(`**/api/bookings/${bookingId}`, async (route) => {
      if (route.request().method() === "PATCH" && failNext) {
        failNext = false;
        await route.fulfill({
          status: 502,
          contentType: "application/json",
          body: JSON.stringify({ error: "Payment failed. No money was held. Please try again." }),
        });
        return;
      }
      await route.continue();
    });

    const payButton = page.getByRole("button", { name: /Pay & Hold in Escrow/ });
    await retryClick(payButton, async () => {
      await expect(page.getByText("Payment failed. No money was held. Please try again.")).toBeVisible({
        timeout: 3_000,
      });
    });
    await expect(page.getByText("Escrow: unpaid")).toBeVisible();
    await expect(payButton).toBeEnabled();

    await retryClick(payButton, async () => {
      await expect(page.getByText("Escrow: held")).toBeVisible({ timeout: 5_000 });
    });
    await page.unroute(`**/api/bookings/${bookingId}`);
  });

  test("loading state, network error, expired session, and empty search state", async ({ page, request }) => {
    const account = await newAccount(request);
    await login(page, account);
    await page.goto(`/en/providers/${PROVIDER_SLUG}`);

    // Loading state while the booking request is in flight, then a network error.
    let releaseBooking: (() => void) | null = null;
    await page.route("**/api/bookings", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      await new Promise<void>((resolve) => {
        releaseBooking = resolve;
      });
      await route.abort("failed");
    });
    await page.fill("textarea", `Loading state ${Date.now()}`);
    const submit = page.getByRole("button", { name: "Send Free Request" });
    await retryClick(submit, async () => {
      await expect(page.getByRole("button", { name: "Sending..." })).toBeVisible({ timeout: 2_000 });
    });
    const sending = page.getByRole("button", { name: "Sending..." });
    await expect(sending).toBeDisabled();
    releaseBooking!();
    await expect(page.getByText("Network error while submitting request.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Send Free Request" })).toBeEnabled();
    await page.unroute("**/api/bookings");

    // Empty search state.
    await page.goto("/en/providers?q=zzzz-no-provider-matches");
    await expect(page.getByText("No providers match those filters yet.")).toBeVisible();

    // Expired session: booking page is open, cookies are gone, pay returns 401.
    await page.goto(`/en/providers/${PROVIDER_SLUG}`);
    const expiredBookingId = await createBookingViaForm(page, `Expired session ${Date.now()}`, "2026-12-30");
    if (ESCROW_MODE) {
      await page.context().clearCookies();
      const payButton = page.getByRole("button", { name: PAY_BUTTON });
      await retryClick(payButton, async () => {
        await expect(page.getByText("Your session expired. Please log in again.")).toBeVisible({
          timeout: 3_000,
        });
      });
      await expect(page.getByText("Escrow: unpaid")).toBeVisible();
    } else {
      await expect(page.getByRole("button", { name: PAY_BUTTON })).toHaveCount(0);
      await expect(page.getByText(DIRECT_QUOTE_NOTE)).toBeVisible();
      await page.context().clearCookies();
      const res = await patchPayEscrow(page, expiredBookingId);
      expect(res.status).toBe(401);
    }
  });

  test("direct_quote desktop: booking request hides the pay button and rejects pay_escrow", async ({
    page,
    request,
  }) => {
    test.skip(ESCROW_MODE, DIRECT_QUOTE_ONLY);
    const account = await newAccount(request);
    await page.setViewportSize({ width: 1280, height: 900 });
    const externalRequests = trackExternalRequests(page);

    await openProviderAsGuest(page);
    await retryClick(page.getByRole("button", { name: "Log in to Send Request" }), async () => {
      await page.waitForURL("**/en/auth/login?next=**", { timeout: 4_000 });
    });
    await page.fill('input[type="email"]', account.email);
    await page.fill('input[type="password"]', account.password);
    await retryClick(page.getByRole("button", { name: "Log In", exact: true }), async () => {
      await page.waitForURL(`**/en/providers/${PROVIDER_SLUG}`, { timeout: 4_000 });
    });

    const date = "2026-12-25";
    const bookingId = await createBookingViaForm(page, `Direct quote journey ${Date.now()}`, date);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Status: requested")).toBeVisible();
    await expect(page.getByText("Escrow: unpaid")).toBeVisible();

    // No online payment in direct_quote mode: button hidden, note shown.
    await expect(page.getByRole("button", { name: PAY_BUTTON })).toHaveCount(0);
    await expect(page.getByText(DIRECT_QUOTE_NOTE)).toBeVisible();

    // The API refuses pay_escrow even if a client sends it directly.
    const res = await patchPayEscrow(page, bookingId);
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("Online payment is not enabled yet");

    // Nothing changed: the booking is still a request with unpaid escrow.
    await page.reload();
    await expect(page.getByText("Status: requested")).toBeVisible();
    await expect(page.getByText("Escrow: unpaid")).toBeVisible();
    await expect(page.getByRole("button", { name: PAY_BUTTON })).toHaveCount(0);
    await expect(page.getByText(DIRECT_QUOTE_NOTE)).toBeVisible();
    await assertNoHorizontalOverflow(page);
    // Creating the request made no external call (no email, PayPal or WhatsApp).
    expect(externalRequests).toEqual([]);
  });

  test("direct_quote mobile (390x844): booking request hides the pay button and rejects pay_escrow", async ({
    page,
    request,
  }) => {
    test.skip(ESCROW_MODE, DIRECT_QUOTE_ONLY);
    const account = await newAccount(request);
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page, account);
    const externalRequests = trackExternalRequests(page);
    await page.goto(`/en/providers/${PROVIDER_SLUG}`);
    await assertNoHorizontalOverflow(page);

    const bookingId = await createBookingViaForm(page, `Direct quote mobile ${Date.now()}`, "2026-12-28");
    await assertNoHorizontalOverflow(page);
    await expect(page.getByText("Status: requested")).toBeVisible();
    await expect(page.getByText("Escrow: unpaid")).toBeVisible();
    await expect(page.getByRole("button", { name: PAY_BUTTON })).toHaveCount(0);
    await expect(page.getByText(DIRECT_QUOTE_NOTE)).toBeVisible();
    await assertNoHorizontalOverflow(page);

    const res = await patchPayEscrow(page, bookingId);
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("Online payment is not enabled yet");
    expect(externalRequests).toEqual([]);
  });
});
