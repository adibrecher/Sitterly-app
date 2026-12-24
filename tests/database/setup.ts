import { execFileSync } from "node:child_process";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    database: { url: string; publicKey: string; secretKey: string };
  }
}

/** Applies the migrations to an empty local database and hands its address and keys to the tests. */
export default function setup(project: TestProject) {
  const supabase = (...args: string[]) =>
    execFileSync("npx", ["supabase", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

  supabase("db", "reset", "--local", "--yes");
  const status = JSON.parse(supabase("status", "--output", "json"));
  project.provide("database", {
    url: status.API_URL,
    publicKey: status.PUBLISHABLE_KEY,
    secretKey: status.SECRET_KEY,
  });
}
