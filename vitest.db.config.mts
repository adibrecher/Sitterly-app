import { defineConfig } from "vitest/config";

// These tests need the local database: npm run db:start
export default defineConfig({
  test: {
    include: ["tests/database/**/*.test.ts"],
    globalSetup: "tests/database/setup.ts",
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
