import { expect, test } from "vitest";
import { visitor } from "./people";

// The daily job in .github/workflows/keep-awake.yml makes this call with the public key only.
test("keep-alive: a visitor can wake the database and gets no data back", async () => {
  const { data, error } = await visitor.rpc("keep_alive");
  expect(error).toBeNull();
  expect(data).toBe(true);
});
