import { defineConfig } from "@playwright/test";

const url = "http://localhost:3000";

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: url,
    locale: "he-IL",
    timezoneId: "Asia/Jerusalem",
    trace: "retain-on-failure",
  },
  projects: [
    // 360 pixels is the narrowest width that AC5.1 requires.
    { name: "phone", use: { browserName: "chromium", viewport: { width: 360, height: 740 } } },
    { name: "computer", use: { browserName: "chromium", viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: "npm run build && npm run start",
    url,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
