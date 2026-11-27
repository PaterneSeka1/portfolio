import { defineConfig, devices } from "@playwright/test"

/**
 * End-to-end suite of the public site (tests/e2e).
 * Runs against PLAYWRIGHT_BASE_URL, or starts `next start` on port 3100
 * (run `npm run build` first). Needs a local database (see README): never
 * point it at production data.
 */
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3100"

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure" },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : { command: "npx next start -p 3100", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
})
