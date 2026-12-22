import { expect, test, type APIRequestContext, type Locator, type Page } from "@playwright/test";

// Smoke checks against the local dev server. `next dev` compiles each route on
// its first request and can show a transient "Application error" page under
// load, so the helpers below retry navigation and form submits instead of
// failing on the first try.

test.describe.configure({ timeout: 240_000 });

const PASSWORD = "StrongPass!2026";
const DASHBOARD_URL = /\/en\/dashboard(?:$|[?#])/;

async function newCustomer(request: APIRequestContext, fullName: string): Promise<{ email: string; password: string }> {
  const email = `e2e_mvp_${Date.now()}_${Math.floor(Math.random() * 1e6)}@nomadhub.test`;
  const res = await request.post("/api/auth/signup", {
    data: {
      fullName,
      email,
      password: PASSWORD,
      preferredLanguage: "en",
      role: "customer",
      consentAccepted: true,
    },
  });
  expect(res.ok()).toBeTruthy();
  return { email, password: PASSWORD };
}

// Opens a page and reloads if the dev server returned its transient error page.
async function gotoReady(page: Page, path: string) {
  for (let i = 0; i < 4; i += 1) {
    await page.goto(path, { timeout: 60_000 });
    const body = await page.locator("body").innerText({ timeout: 15_000 }).catch(() => "");
    if (!/Application error: a server-side exception/i.test(body)) return;
  }
}

// Clicks a submit button and waits for the URL change. If the click landed
// before hydration (nothing happened) it clicks again; if the button shows a
// busy label, it only waits for the in-flight request to finish.
async function submitUntilUrl(
  page: Page,
  button: Locator,
  busy: RegExp,
  url: RegExp,
  timeoutMs = 120_000
) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (url.test(page.url())) return;
    const text = (await button.innerText({ timeout: 2_000 }).catch(() => "")) ?? "";
    if (!busy.test(text)) {
      await button.click({ timeout: 5_000 }).catch(() => {});
    }
    await page.waitForURL(url, { timeout: 10_000 }).catch(() => {});
  }
  await page.waitForURL(url, { timeout: 15_000 });
}

async function login(page: Page, account: { email: string; password: string }) {
  await gotoReady(page, "/en/auth/login");
  await page.fill('input[type="email"]', account.email, { timeout: 30_000 });
  await page.fill('input[type="password"]', account.password, { timeout: 30_000 });
  await submitUntilUrl(
    page,
    page.getByRole("button", { name: /^(Log In|Signing in\.\.\.)$/ }),
    /Signing in/,
    DASHBOARD_URL
  );
}

test.describe("NomadHub Colombia E2E", () => {
  test("renders EN landing, Hebrew RTL, and the seeded provider list", async ({ page }) => {
    await gotoReady(page, "/en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Medellín", { timeout: 30_000 });

    await gotoReady(page, "/he");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl", { timeout: 30_000 });

    await gotoReady(page, "/en/providers");
    await expect(page.getByRole("heading", { level: 3, name: /Expatgroup\.co/ })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("20 verified pros")).toBeVisible({ timeout: 30_000 });
  });

  test("customer login, dashboard bookings, and admin route guard", async ({ page, request }) => {
    const account = await newCustomer(request, "E2E Customer");
    // The signup API sets the session cookie in this context; clear it so the
    // login form is exercised for real.
    await page.context().clearCookies();

    await login(page, account);
    await expect(page.getByRole("heading", { level: 1, name: /Welcome, E2E Customer/ })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole("heading", { name: /Your Bookings & Quote Requests/ })).toBeVisible({
      timeout: 30_000,
    });

    // Customer should be redirected away from /admin.
    await page.goto("/en/admin", { timeout: 60_000 });
    await page.waitForURL(DASHBOARD_URL, { timeout: 30_000 });
  });

  test("signup flow creates a new customer account", async ({ page }) => {
    const email = `e2e_mvp_signup_${Date.now()}_${Math.floor(Math.random() * 1e6)}@nomadhub.test`;
    await gotoReady(page, "/en/auth/signup");
    await page.fill('input[placeholder="Maya Cohen"]', "E2E Tester", { timeout: 30_000 });
    await page.fill('input[type="email"]', email, { timeout: 30_000 });
    await page.fill('input[type="password"]', PASSWORD, { timeout: 30_000 });
    await page.locator('form input[type="checkbox"]').first().check({ timeout: 30_000 });
    await submitUntilUrl(
      page,
      page.getByRole("button", { name: /^(Create Account|Creating account\.\.\.)$/ }),
      /Creating account/,
      DASHBOARD_URL
    );
    await expect(page.getByRole("heading", { level: 1, name: /Welcome, E2E Tester/ })).toBeVisible({
      timeout: 30_000,
    });
  });
});
