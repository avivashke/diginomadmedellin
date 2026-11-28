import { expect, test } from "@playwright/test";

test.describe("NomadHub Colombia E2E", () => {
  test("renders EN landing, Hebrew RTL, and Medellín search", async ({ page }) => {
    await page.goto("/en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Medellín");

    await page.goto("/he");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

    await page.goto("/en/providers");
    await expect(page.getByText("Camila Restrepo")).toBeVisible();
  });

  test("customer login, dashboard bookings, and admin route guard", async ({ page }) => {
    await page.goto("/en/auth/login");
    await page.getByRole("button", { name: /Customer/i }).click();
    await page.waitForURL("**/en/dashboard");
    await expect(page.getByText("Digital Nomad Visa")).toBeVisible();

    // Customer should be redirected away from /admin
    await page.goto("/en/admin");
    await page.waitForURL("**/en/dashboard");
  });

  test("signup flow creates a new customer account", async ({ page }) => {
    const email = `e2e_${Date.now()}@nomadhub.test`;
    await page.goto("/en/auth/signup");
    await page.fill('input[placeholder="Maya Cohen"]', "E2E Tester");
    await page.fill('input[type="email"]', email);
    await page.fill('input[type="password"]', "StrongPass!2026");
    await page.getByRole("button", { name: /Create Account/i }).click();
    await expect(page.getByText(/Verify your email|Account created/i)).toBeVisible();
  });
});
