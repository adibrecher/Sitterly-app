import { beforeAll, describe, expect, test } from "vitest";
import { cities } from "../../src/lib/cities";
import { admin, must, type Person, signIn, visitor } from "./people";

const tables = ["sitter_profiles", "sitter_cities", "sitter_neighborhoods"];

const valid = {
  new_experience_years: 5 as unknown,
  new_description: "סבלנית ואוהבת ילדים." as unknown,
  new_hourly_rate: 50 as unknown,
  new_cities: ["holon", "tel_aviv"] as unknown,
  new_neighborhoods: [{ city: "holon", name: "קריית שרת" }] as unknown,
  new_badge_shape: "cloud" as unknown,
  new_badge_color: "blue" as unknown,
};

const save = (person: Person, changes: Partial<typeof valid> = {}) =>
  person.client.rpc("save_sitter_profile", { ...valid, ...changes });

const newSitter = () => signIn("Noa", "babysitter", "0500000051", "Invented");

/** What is really stored, read without the access rules. */
async function stored(person: Person) {
  const profile = await must(admin.from("sitter_profiles").select("*").eq("user_id", person.id).maybeSingle());
  const chosen = await must(admin.from("sitter_cities").select("city").eq("sitter_id", person.id).order("city"));
  const marked = await must(
    admin.from("sitter_neighborhoods").select("city, name").eq("sitter_id", person.id).order("name"),
  );
  return { profile, cities: chosen!.map((row) => row.city), neighborhoods: marked };
}

const nothing = { profile: null, cities: [], neighborhoods: [] };

describe("AC2.1 saving the profile", () => {
  test("AC2.1 a babysitter saves and reads back her profile", async () => {
    const sitter = await newSitter();
    expect((await save(sitter)).error).toBeNull();
    expect(await must(sitter.client.from("sitter_profiles").select("*").single())).toEqual({
      user_id: sitter.id,
      experience_years: 5,
      description: "סבלנית ואוהבת ילדים.",
      hourly_rate: 50,
      badge_shape: "cloud",
      badge_color: "blue",
    });
    // The order is the order of the list of cities.
    expect(await must(sitter.client.from("sitter_cities").select("city").order("city"))).toEqual([
      { city: "tel_aviv" },
      { city: "holon" },
    ]);
  });

  test("AC2.1 all the cities of the list can be chosen", async () => {
    const sitter = await newSitter();
    const all = cities.map((city) => city.id);
    expect((await save(sitter, { new_cities: all, new_neighborhoods: [] })).error).toBeNull();
    expect((await stored(sitter)).cities).toEqual(all);
  });

  test("AC2.1 the lowest and highest values are saved", async () => {
    const sitter = await newSitter();
    expect((await save(sitter, { new_experience_years: 0, new_hourly_rate: 1 })).error).toBeNull();
    const highest = { new_experience_years: 60, new_hourly_rate: 300, new_description: "א".repeat(300) };
    expect((await save(sitter, highest)).error).toBeNull();
  });

  const invalid: [string, Partial<typeof valid>][] = [
    ["no city", { new_cities: [] }],
    ["cities missing", { new_cities: null }],
    ["a city that is not on the list", { new_cities: ["eilat"] }],
    ["no experience", { new_experience_years: null }],
    ["negative experience", { new_experience_years: -1 }],
    ["experience of 61", { new_experience_years: 61 }],
    ["experience that is not whole", { new_experience_years: 2.5 }],
    ["no rate", { new_hourly_rate: null }],
    ["a rate of 0", { new_hourly_rate: 0 }],
    ["a rate of 301", { new_hourly_rate: 301 }],
    ["a rate that is not whole", { new_hourly_rate: 49.9 }],
    ["no description", { new_description: null }],
    ["an empty description", { new_description: " \n " }],
    ["a description of 301 characters", { new_description: "א".repeat(301) }],
    ["a neighborhood in a city she did not choose", { new_neighborhoods: [{ city: "haifa", name: "הדר" }] }],
    ["an empty neighborhood", { new_neighborhoods: [{ city: "holon", name: " " }] }],
    ["a neighborhood of 41 characters", { new_neighborhoods: [{ city: "holon", name: "א".repeat(41) }] }],
  ];
  test("AC2.1 AC2.7 an invalid detail saves nothing, even by a direct call", async () => {
    const sitter = await newSitter();
    for (const [name, changes] of invalid) {
      expect((await save(sitter, changes)).error, name).not.toBeNull();
      expect(await stored(sitter), name).toEqual(nothing);
    }
  });

  test("AC2.1 a refused change leaves the saved profile as it was", async () => {
    const sitter = await newSitter();
    await must(save(sitter));
    const before = await stored(sitter);
    expect((await save(sitter, { new_hourly_rate: 301, new_cities: ["haifa"], new_neighborhoods: [] })).error).not.toBeNull();
    expect(await stored(sitter)).toEqual(before);
  });
});

describe("AC2.7 neighborhoods", () => {
  test("AC2.7 a profile without neighborhoods is saved", async () => {
    const sitter = await newSitter();
    expect((await save(sitter, { new_neighborhoods: [] })).error).toBeNull();
    expect((await stored(sitter)).neighborhoods).toEqual([]);
  });

  test("AC2.7 removing a city removes its neighborhoods too, and the others stay", async () => {
    const sitter = await newSitter();
    const both = [
      { city: "holon", name: "קריית שרת" },
      { city: "tel_aviv", name: "פלורנטין" },
    ];
    await must(save(sitter, { new_neighborhoods: both }));
    expect((await stored(sitter)).neighborhoods).toHaveLength(2);
    await must(save(sitter, { new_cities: ["tel_aviv"], new_neighborhoods: [both[1]] }));
    expect(await stored(sitter)).toMatchObject({ cities: ["tel_aviv"], neighborhoods: [both[1]] });
  });

  test("AC2.7 nobody else reads her neighborhoods", async () => {
    const sitter = await newSitter();
    const parent = await signIn("Dana", "parent", "0500000052");
    await must(save(sitter));
    expect(await must(sitter.client.from("sitter_neighborhoods").select("name"))).toEqual([{ name: "קריית שרת" }]);
    expect(await must(parent.client.from("sitter_neighborhoods").select("*"))).toEqual([]);
  });
});

test("AC2.9 without a choice the badge is a pink circle, and only the offered ones are saved", async () => {
  const sitter = await newSitter();
  await must(save(sitter, { new_badge_shape: null, new_badge_color: null }));
  expect((await stored(sitter)).profile).toMatchObject({ badge_shape: "circle", badge_color: "pink" });
  expect((await save(sitter, { new_badge_shape: "star" })).error).not.toBeNull();
  expect((await save(sitter, { new_badge_color: "black" })).error).not.toBeNull();
  await must(save(sitter, { new_badge_shape: "rectangle", new_badge_color: "green" }));
  expect((await stored(sitter)).profile).toMatchObject({ badge_shape: "rectangle", badge_color: "green" });
});

describe("AC1.3 only a babysitter has a babysitter's profile", () => {
  let parent: Person;
  let sitter: Person;
  beforeAll(async () => {
    parent = await signIn("Dana", "parent", "0500000053");
    sitter = await newSitter();
    await must(save(sitter));
  });

  test("AC1.3 a parent and a visitor cannot save one", async () => {
    expect((await save(parent)).error?.message).toBe("not_a_babysitter");
    expect(await stored(parent)).toEqual(nothing);
    expect((await visitor.rpc("save_sitter_profile", valid)).error?.code).toBe("42501");
  });

  test("AC1.3 nobody writes to the tables directly, so no check can be skipped", async () => {
    const before = await stored(sitter);
    for (const person of [parent, sitter]) {
      for (const table of tables) {
        const column = table === "sitter_profiles" ? "user_id" : "sitter_id";
        const row: Record<string, unknown> = { [column]: person.id };
        expect((await person.client.from(table).insert(row as never)).error?.code, table).toBe("42501");
        expect((await person.client.from(table).update(row as never).eq(column, sitter.id)).error?.code, table).toBe("42501");
        expect((await person.client.from(table).delete().eq(column, sitter.id)).error?.code, table).toBe("42501");
      }
    }
    expect(await stored(sitter)).toEqual(before);
  });

  test("AC1.3 until search exists, only the babysitter reads her profile", async () => {
    const other = await newSitter();
    for (const table of tables) {
      expect(await must(parent.client.from(table).select("*")), table).toEqual([]);
      expect(await must(other.client.from(table).select("*")), table).toEqual([]);
      expect((await visitor.from(table).select("*")).error?.code, table).toBe("42501");
    }
  });
});
