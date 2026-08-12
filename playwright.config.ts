import { defineConfig, devices } from "@playwright/test";

// Prefer a dedicated test database when configured. This assignment happens while
// Playwright loads its config, so the test runner and spawned Next.js server inherit
// the same DATABASE_URL.
const e2eDatabaseUrl = process.env.E2E_DATABASE_URL?.trim();
if (e2eDatabaseUrl) process.env.DATABASE_URL = e2eDatabaseUrl;

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-teardown.ts",

  // These specs share one real development server and one mutable database.
  // Serial workers avoid compile/database contention and make failures
  // deterministic on local Windows development machines.
  workers: 1,
  fullyParallel: false,

  // Next dev compiles routes lazily. Thirty seconds was being consumed by
  // setup/first-route compilation before assertions were reached.
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },

  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [["html", { open: "never" }], ["line"]]
    : "list",

  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    ...devices["Desktop Chrome"],
  },

  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
