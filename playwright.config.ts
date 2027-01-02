import { defineConfig, devices } from "@playwright/test";
import { isLocalUrl } from "./scripts/localStack.mjs";

const baseURL = process.env.E2E_BASE_URL;
if (!baseURL || !isLocalUrl(baseURL)) {
  throw new Error("Run `yarn e2e`: it starts the local environment.");
}

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: true,
  retries: 0,
  // The scenarios share one database.
  workers: 1,
  timeout: 90_000,
  // `next dev` compiles each page on its first visit.
  expect: { timeout: 30_000 },
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never" }]]
    : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    locale: "es-MX",
    timezoneId: "America/Mexico_City",
    trace: "off",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "session", testMatch: "session.setup.ts" },
    {
      name: "staff",
      testMatch: "**/*.spec.ts",
      dependencies: ["session"],
      use: { storageState: "e2e/.auth/staff.json" },
    },
  ],
});
