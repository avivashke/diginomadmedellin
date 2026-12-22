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

// Secret-free bundle checkout click-through against a local dev server.
// Uses a throwaway local signup account. No live PayPal, Stripe, email, or remote data is contacted.
// Two modes (see e2e/payments-mode.ts):
// - default: direct_quote. No pay button, and pay_escrow is refused with 400.
// - E2E_PAYPAL_CONFIGURED=true: escrow mode with real PayPal quote checkout.
//   Bundle bookings redirect to PayPal at creation time.

const BUNDLE_BUTTON = /Book Bundle — \$/;
const FORM_SUBMIT = "Confirm & Hold Escrow";

type Account = { email: string; password: string };

async function newAccount(request: APIRequestContext): Promise<Account> {
  const email = `e2e_bundle_${Date.now()}_${Math.floor(Math.random() * 1e6)}@nomadhub.test`;
  const password = "StrongPass!2026";
  const res = await request.post("/api/auth/signup", {
    data: {
      fullName: "E2E Bundle Guest",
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

async function doubleClick(locator: Locator, expectChange: () => Promise<void>, attempts = 6) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      await locator.evaluate((el) => {
        (el as HTMLButtonElement).click();
        (el as HTMLButtonElement).click();
      });
      await expectChange();
      return;
    } catch {
      // Button was not hydrated yet or the first click already changed the page; try again.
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

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe.configure({ timeout: 120_000 });

test.describe("Bundle checkout (local, mocked payments)", () => {
  test("escrow mode desktop: login return -> validation -> double-click creates one booking -> escrow -> notices", async ({
    page,
    request,
  }) => {
    test.skip(!ESCROW_MODE, ESCROW_SANDBOX_ONLY);
    const account = await newAccount(request);
    await page.setViewportSize({ width: 1280, height: 900 });

    // Logged-out bundle click sends the guest to login with a return path.
    await page.goto("/en/bundles");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await retryClick(page.getByRole("button", { name: BUNDLE_BUTTON }).first(), async () => {
      await page.waitForURL("**/en/auth/login?next=**", { timeout: 4_000 });
    });
    await page.fill('input[type="email"]', account.email);
    await page.fill('input[type="password"]', account.password);
    await retryClick(page.getByRole("button", { name: "Log In", exact: true }), async () => {
      await page.waitForURL("**/en/bundles", { timeout: 4_000 });
    });

    // Remember which bundle is listed first, then open its form (retry in case the
    // page is still hydrating after the redirect).
    const firstBundleButton = page.getByRole("button", { name: BUNDLE_BUTTON }).first();
    const bundleTitle = await firstBundleButton.evaluate(
      (el) => el.closest("div.flex.flex-col")?.querySelector("h2")?.textContent?.trim() ?? ""
    );
    expect(bundleTitle.length).toBeGreaterThan(0);
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: FORM_SUBMIT }) });
    await retryClick(firstBundleButton, async () => {
      await expect(form).toBeVisible({ timeout: 1_500 });
    });

    // Blank notes are rejected in the browser; no POST leaves the page.
    let createCalls = 0;
    page.on("request", (req) => {
      if (req.method() === "POST" && new URL(req.url()).pathname === "/api/bookings") createCalls += 1;
    });
    const validationError = page.getByText("Please add a short note (at least 4 characters).");
    const noteInput = form.locator('input:not([type="date"])');
    await noteInput.fill("   ");
    await form.getByRole("button", { name: FORM_SUBMIT }).click();
    await expect(validationError).toBeVisible();
    expect(createCalls).toBe(0);

    // Double click on the submit button must create exactly one booking.
    await noteInput.fill(`Bundle checkout desktop ${Date.now()}`);
    const submit = form.getByRole("button", { name: FORM_SUBMIT });
    await doubleClick(submit, async () => {
      await page.waitForURL(/\/en\/bookings\/bk_[a-z0-9]+/, { timeout: 6_000 });
    });
    expect(createCalls).toBe(1);
    const bookingId = new URL(page.url()).pathname.split("/").pop()!;

    // Bundle booking starts as a request with unpaid escrow and the chosen bundle.
    await expect(page.getByRole("heading", { name: `Bundle: ${bundleTitle}` })).toBeVisible();
    await expect(page.getByText("Status: requested")).toBeVisible();
    await expect(page.getByText("Escrow: unpaid")).toBeVisible();
    await expect(page.getByText("Platform fee (12%)")).toBeVisible();

    // Double click on pay must send one PATCH and hold escrow once.
    let patchCalls = 0;
    page.on("request", (req) => {
      if (req.method() === "PATCH" && new URL(req.url()).pathname === `/api/bookings/${bookingId}`) {
        patchCalls += 1;
      }
    });
    const payButton = page.getByRole("button", { name: /Pay & Hold in Escrow/ });
    await doubleClick(payButton, async () => {
      await expect(page.getByText("Status: confirmed")).toBeVisible({ timeout: 6_000 });
    });
    await expect(page.getByText("Escrow: held")).toBeVisible();
    expect(patchCalls).toBe(1);

    // Payment notices on the bundle booking page.
    await page.goto(`/en/bookings/${bookingId}?payment=cancelled`);
    await expect(page.getByText("Payment was cancelled. No money was held.")).toBeVisible();
    await page.goto(`/en/bookings/${bookingId}?payment=failed`);
    await expect(page.getByText(/Payment failed or expired\. No money was held/)).toBeVisible();
    await page.goto(`/en/bookings/${bookingId}?paid=1`);
    await expect(page.getByText("Payment received. Escrow is now held for this booking.")).toBeVisible();

    // Confirm completion releases escrow (mock release, no live payout).
    await retryClick(page.getByRole("button", { name: /Confirm Completion/ }), async () => {
      await expect(page.getByText("Status: completed")).toBeVisible({ timeout: 5_000 });
    });
    await expect(page.getByText("Escrow: released")).toBeVisible();
  });

  test("bundle request failure shows an error and a retry creates one booking", async ({
    page,
    request,
  }) => {
    const account = await newAccount(request);
    await login(page, account);
    await page.goto("/en/bundles");
    await page.getByRole("button", { name: BUNDLE_BUTTON }).first().click();
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: FORM_SUBMIT }) });
    await form.locator('input:not([type="date"])').fill(`Bundle retry ${Date.now()}`);

    let failNext = true;
    let createCalls = 0;
    await page.route("**/api/bookings", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      createCalls += 1;
      if (failNext) {
        failNext = false;
        await route.fulfill({
          status: 502,
          contentType: "application/json",
          body: JSON.stringify({ error: "Bundle request failed. Please try again." }),
        });
        return;
      }
      await route.continue();
    });

    const submit = form.getByRole("button", { name: FORM_SUBMIT });
    await retryClick(submit, async () => {
      await expect(page.getByText("Bundle request failed. Please try again.")).toBeVisible({
        timeout: 3_000,
      });
    });
    await expect(submit).toBeEnabled();
    // Still on the bundles page and nothing was created.
    expect(new URL(page.url()).pathname).toBe("/en/bundles");
    expect(createCalls).toBe(1);

    await retryClick(submit, async () => {
      await page.waitForURL(/\/en\/bookings\/bk_[a-z0-9]+/, { timeout: 6_000 });
    });
    expect(createCalls).toBe(2);
    await expect(page.getByText("Escrow: unpaid")).toBeVisible();
    await page.unroute("**/api/bookings");
  });

  test("bundle loading state and network error allow a later retry", async ({ page, request }) => {
    const account = await newAccount(request);
    await login(page, account);
    await page.goto("/en/bundles");
    await page.getByRole("button", { name: BUNDLE_BUTTON }).first().click();
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: FORM_SUBMIT }) });
    await form.locator('input:not([type="date"])').fill(`Bundle network ${Date.now()}`);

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

    const submit = form.getByRole("button", { name: FORM_SUBMIT });
    await retryClick(submit, async () => {
      await expect(page.getByRole("button", { name: "Capturing Escrow..." })).toBeVisible({
        timeout: 2_000,
      });
    });
    const loading = page.getByRole("button", { name: "Capturing Escrow..." });
    await expect(loading).toBeDisabled();
    releaseBooking!();
    await expect(page.getByText("Network error while submitting request.")).toBeVisible();
    await expect(form.getByRole("button", { name: FORM_SUBMIT })).toBeEnabled();
    await page.unroute("**/api/bookings");

    // Retry after the network error succeeds.
    await retryClick(form.getByRole("button", { name: FORM_SUBMIT }), async () => {
      await page.waitForURL(/\/en\/bookings\/bk_[a-z0-9]+/, { timeout: 6_000 });
    });
    await expect(page.getByText("Escrow: unpaid")).toBeVisible();
  });

  test("escrow mode mobile (390x844): bundle form, payment failure retry, and no horizontal overflow", async ({
    page,
    request,
  }) => {
    test.skip(!ESCROW_MODE, ESCROW_SANDBOX_ONLY);
    const account = await newAccount(request);
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page, account);
    await page.goto("/en/bundles");
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: BUNDLE_BUTTON }).first().click();
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: FORM_SUBMIT }) });
    await expect(form).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Cancel collapses the form without creating anything.
    await form.getByRole("button", { name: "Cancel" }).click();
    await expect(form).toHaveCount(0);

    await page.getByRole("button", { name: BUNDLE_BUTTON }).first().click();
    const formAgain = page.locator("form").filter({ has: page.getByRole("button", { name: FORM_SUBMIT }) });
    await formAgain.locator('input:not([type="date"])').fill(`Bundle mobile ${Date.now()}`);
    await retryClick(formAgain.getByRole("button", { name: FORM_SUBMIT }), async () => {
      await page.waitForURL(/\/en\/bookings\/bk_[a-z0-9]+/, { timeout: 6_000 });
    });
    const bookingId = new URL(page.url()).pathname.split("/").pop()!;
    await assertNoHorizontalOverflow(page);

    // Mock a payment failure once, then retry successfully.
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
    await assertNoHorizontalOverflow(page);
    await page.unroute(`**/api/bookings/${bookingId}`);
  });

  test("expired session: bundle payment returns to login message and stays unpaid", async ({
    page,
    request,
  }) => {
    const account = await newAccount(request);
    await login(page, account);
    await page.goto("/en/bundles");
    await page.getByRole("button", { name: BUNDLE_BUTTON }).first().click();
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: FORM_SUBMIT }) });
    await form.locator('input:not([type="date"])').fill(`Bundle expired ${Date.now()}`);
    await retryClick(form.getByRole("button", { name: FORM_SUBMIT }), async () => {
      await page.waitForURL(/\/en\/bookings\/bk_[a-z0-9]+/, { timeout: 6_000 });
    });
    const bookingId = new URL(page.url()).pathname.split("/").pop()!;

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
      const res = await patchPayEscrow(page, bookingId);
      expect(res.status).toBe(401);
    }
  });

  test("direct_quote desktop: bundle request hides the pay button and rejects pay_escrow", async ({
    page,
    request,
  }) => {
    test.skip(ESCROW_MODE, DIRECT_QUOTE_ONLY);
    const account = await newAccount(request);
    await page.setViewportSize({ width: 1280, height: 900 });
    await login(page, account);
    const externalRequests = trackExternalRequests(page);
    await page.goto("/en/bundles");

    const firstBundleButton = page.getByRole("button", { name: BUNDLE_BUTTON }).first();
    const bundleTitle = await firstBundleButton.evaluate(
      (el) => el.closest("div.flex.flex-col")?.querySelector("h2")?.textContent?.trim() ?? ""
    );
    expect(bundleTitle.length).toBeGreaterThan(0);
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: FORM_SUBMIT }) });
    await retryClick(firstBundleButton, async () => {
      await expect(form).toBeVisible({ timeout: 1_500 });
    });
    await form.locator('input:not([type="date"])').fill(`Bundle direct quote ${Date.now()}`);
    await retryClick(form.getByRole("button", { name: FORM_SUBMIT }), async () => {
      await page.waitForURL(/\/en\/bookings\/bk_[a-z0-9]+/, { timeout: 6_000 });
    });
    const bookingId = new URL(page.url()).pathname.split("/").pop()!;

    // Bundle booking starts as a request with unpaid escrow and the chosen bundle.
    await expect(page.getByRole("heading", { name: `Bundle: ${bundleTitle}` })).toBeVisible();
    await expect(page.getByText("Status: requested")).toBeVisible();
    await expect(page.getByText("Escrow: unpaid")).toBeVisible();
    await expect(page.getByText("Platform fee (12%)")).toBeVisible();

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
    // The bundle request made no external call (no email, PayPal or WhatsApp).
    expect(externalRequests).toEqual([]);
  });
});
