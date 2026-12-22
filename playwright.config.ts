import { defineConfig } from "@playwright/test";

// Optional E2E_CHROMIUM_PATH lets a machine reuse an already-installed Chromium
// build instead of downloading the exact Playwright revision.
const executablePath = process.env.E2E_CHROMIUM_PATH;

export default defineConfig({
  testDir: "./e2e",
  // `next dev` compiles each route on first use, so give navigations and
  // assertions more room than the 30s/5s defaults.
  expect: { timeout: 20_000 },
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
    navigationTimeout: 90_000,
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      // Keep the renderer responsive on Windows desktops under memory pressure.
      // Without these, Chromium can freeze an occluded/backgrounded renderer,
      // and Playwright's visibility checks (which wait on requestAnimationFrame)
      // hang until the action times out.
      args: [
        "--disable-backgrounding-occluded-windows",
        "--disable-renderer-backgrounding",
        "--disable-background-timer-throttling",
        "--disable-features=CalculateNativeWinOcclusion",
      ],
    },
  },
});
