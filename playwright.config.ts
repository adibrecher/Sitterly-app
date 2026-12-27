import { execFileSync } from "node:child_process";
import { defineConfig } from "@playwright/test";

/** The local database's address and public key, from `npm run db:start`. */
const database = JSON.parse(
  execFileSync("npx", ["supabase", "status", "--output", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }),
);

// Tests that prepare data call the database with the same public key as the app.
process.env.NEXT_PUBLIC_SUPABASE_URL = database.API_URL;
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = database.PUBLISHABLE_KEY;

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
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: database.API_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: database.PUBLISHABLE_KEY,
    },
  },
});
