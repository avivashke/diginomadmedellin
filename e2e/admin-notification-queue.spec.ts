import { expect, test, type Page } from "@playwright/test";
import { trackExternalRequests } from "./payments-mode";

// Local-only check for the read-only dry-run notification queue panel.
// It needs the local dev server with a locally seeded test admin:
//   npx tsx scripts/seed-local-admin.ts
// It skips itself unless the base URL is localhost/127.0.0.1, so it never
// touches production data or production credentials.

const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const IS_LOCAL = ["localhost", "127.0.0.1", "::1"].includes(new URL(BASE_URL).hostname);
const ADMIN_EMAIL = process.env.LOCAL_ADMIN_EMAIL?.trim().toLowerCase() || "local-admin@colombase.test";
const ADMIN_PASSWORD = process.env.LOCAL_ADMIN_PASSWORD || "LocalAdmin!2026";
const PAGE_LIMIT = 50;

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async () => {
  test.skip(!IS_LOCAL, "Local admin queue check only runs against a local dev server.");
});

async function loginAsAdmin(page: Page) {
  await page.goto("/en/auth/login");
  await page.fill('input[type="email"]', ADMIN_EMAIL);
  await page.fill('input[type="password"]', ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Log In", exact: true }).click();
  await page.waitForURL("**/en/admin", { timeout: 15_000 });
}

test("unauthenticated: admin page redirects to login and queue API returns 401", async ({ page, request }) => {
  const api = await request.get("/api/admin/notification-queue");
  expect(api.status()).toBe(401);

  const write = await request.post("/api/admin/notification-queue", { data: {} });
  expect(write.status()).toBe(405);

  await page.goto("/en/admin");
  await page.waitForURL("**/en/auth/login**");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("non-admin customer gets 403 from queue API and is redirected away from admin", async ({
  page,
  request,
}) => {
  const email = `e2e_admin_guard_${Date.now()}_${Math.floor(Math.random() * 1e6)}@nomadhub.test`;
  const signup = await request.post("/api/auth/signup", {
    data: {
      fullName: "E2E Guard Customer",
      email,
      password: "StrongPass!2026",
      preferredLanguage: "en",
      role: "customer",
      consentAccepted: true,
    },
  });
  expect(signup.ok()).toBeTruthy();

  await page.goto("/en/auth/login");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', "StrongPass!2026");
  await page.getByRole("button", { name: "Log In", exact: true }).click();
  await page.waitForURL("**/en/dashboard", { timeout: 15_000 });

  const api = await page.request.get("/api/admin/notification-queue");
  expect(api.status()).toBe(403);

  await page.goto("/en/admin");
  await page.waitForURL("**/en/dashboard");
});

test("admin panel renders all dry_run rows, read-only, with no send controls", async ({
  page,
}) => {
  const externalRequests = trackExternalRequests(page);

  await loginAsAdmin(page);

  const apiRes = await page.request.get("/api/admin/notification-queue");
  expect(apiRes.status()).toBe(200);
  const data = (await apiRes.json()) as {
    notifications: Array<{ id: string; status: string }>;
    readOnly: boolean;
  };
  expect(data.readOnly).toBe(true);
  expect(data.notifications.length).toBeGreaterThanOrEqual(20);
  expect(data.notifications.every((n) => n.status === "dry_run")).toBe(true);

  const expectedRendered = Math.min(data.notifications.length, PAGE_LIMIT);
  const panel = page.getByTestId("dry-run-queue");
  await expect(panel).toBeVisible();
  await expect(
    panel.getByRole("heading", { name: `Dry-Run Notification Queue (${expectedRendered})` })
  ).toBeVisible();

  const rows = panel.locator("tbody tr");
  await expect(rows).toHaveCount(expectedRendered);
  await expect(panel.getByText("dry_run", { exact: true })).toHaveCount(expectedRendered);

  // Read-only: the queue panel has no buttons, forms, or inputs, so it cannot
  // send, retry, approve, or delete anything.
  await expect(panel.locator("button, form, input, select, textarea")).toHaveCount(0);
  await expect(panel.getByRole("button")).toHaveCount(0);

  // Opening the admin panel made no external request.
  expect(externalRequests).toEqual([]);
});
