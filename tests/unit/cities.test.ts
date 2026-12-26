import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { cities } from "@/lib/cities";

test("AC2.7 the cities and neighborhoods in the code are those in NEIGHBORHOODS.md", () => {
  const document = readFileSync("docs/NEIGHBORHOODS.md", "utf8");
  const listed = [...document.matchAll(/^## .+ \((.+)\), \d+\n(.+)$/gm)].map(([, name, names]) => ({
    name,
    neighborhoods: names.split(", "),
  }));
  expect(listed).toHaveLength(10);
  expect(cities.map(({ name, neighborhoods }) => ({ name, neighborhoods }))).toEqual(listed);
});
