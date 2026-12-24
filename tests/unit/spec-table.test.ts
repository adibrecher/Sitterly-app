import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const spec = readFileSync("docs/SPEC.md", "utf8");
const table = spec.split("### Test for each criterion")[1].split("\n### ")[0];

const criteria = [...spec.matchAll(/^- \*\*(AC\d+\.\d+)\*\*/gm)].map((match) => match[1]);
const rows = table
  .split("\n")
  .filter((line) => line.startsWith("| AC"))
  .map((line) => line.split("|").map((cell) => cell.trim()))
  .map(([, ids, kind, tests]) => ({ ids: ids.split(", "), kind, tests }));

describe("table of tests in SPEC.md", () => {
  test("has every acceptance criterion exactly once", () => {
    expect(criteria.length).toBeGreaterThan(0);
    expect(rows.flatMap((row) => row.ids).sort()).toEqual([...criteria].sort());
  });

  test("gives a kind of test for every criterion", () => {
    expect(rows.filter((row) => !row.kind)).toEqual([]);
  });

  test("names only test files that exist and cover the criterion", () => {
    for (const row of rows) {
      const files = [...row.tests.matchAll(/`(tests\/[^`]+)`/g)].map((match) => match[1]);
      if (files.length === 0) continue;
      for (const file of files) expect(existsSync(file), `${file} is missing`).toBe(true);
      const code = files.map((file) => readFileSync(file, "utf8")).join("\n");
      for (const id of row.ids) expect(code, `no test for ${id} in ${files}`).toContain(`${id} `);
    }
  });
});
