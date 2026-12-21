import { defineConfig } from "@playwright/test";

// Optional E2E_CHROMIUM_PATH lets a machine reuse an already-installed Chromium
// build instead of downloading the exact Playwright revision.
const executablePath = process.env.E2E_CHROMIUM_PATH;

export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
    launchOptions: executablePath ? { executablePath } : undefined,
  },
});
