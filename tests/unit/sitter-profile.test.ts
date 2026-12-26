import { describe, expect, test } from "vitest";
import { ageOn, checkSitterProfile, messages } from "@/lib/sitter-profile";

type Form = Record<string, string | string[]>;

const valid: Form = {
  cities: ["holon", "tel_aviv"],
  experience_years: "5",
  hourly_rate: "50",
  description: "סבלנית ואוהבת ילדים.",
  badge_shape: "cloud",
  badge_color: "blue",
};

function check(changes: Form = {}) {
  const form = new FormData();
  for (const [name, value] of Object.entries({ ...valid, ...changes })) {
    for (const one of [value].flat()) form.append(name, one);
  }
  return checkSitterProfile(form);
}

function errors(changes: Form) {
  const result = check(changes);
  return result.ok ? {} : result.errors;
}

function neighborhoods(changes: Form) {
  const result = check(changes);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.profile.neighborhoods;
}

describe("AC2.1 the profile fields", () => {
  test("AC2.1 valid details are accepted", () => {
    expect(check()).toEqual({
      ok: true,
      profile: {
        cities: ["tel_aviv", "holon"], // in the order of the list of cities
        neighborhoods: [],
        experience_years: 5,
        hourly_rate: 50,
        description: "סבלנית ואוהבת ילדים.",
        badge_shape: "cloud",
        badge_color: "blue",
      },
    });
  });

  test("AC2.1 the lowest and highest values are accepted", () => {
    expect(check({ experience_years: "0", hourly_rate: "1" }).ok).toBe(true);
    expect(check({ experience_years: "60", hourly_rate: "300", description: "א".repeat(300) }).ok).toBe(true);
  });

  for (const value of ["", "-1", "61", "2.5", "five", "1e1"]) {
    test(`AC2.1 experience "${value}" is named`, () => {
      expect(errors({ experience_years: value })).toEqual({ experience_years: messages.experience_years });
    });
  }

  for (const value of ["", "0", "301", "49.9", "-5"]) {
    test(`AC2.1 hourly rate "${value}" is named`, () => {
      expect(errors({ hourly_rate: value })).toEqual({ hourly_rate: messages.hourly_rate });
    });
  }

  test("AC2.1 a missing or too long description is named", () => {
    expect(errors({ description: " \n " })).toEqual({ description: messages.description });
    expect(errors({ description: "א".repeat(301) })).toEqual({ description: messages.description_long });
  });

  test("AC2.1 a new line in the description counts as one character", () => {
    // A browser sends a new line as two characters.
    expect(check({ description: `${"א".repeat(149)}\r\n${"א".repeat(150)}` }).ok).toBe(true);
  });

  test("AC2.1 at least one city from the list is required", () => {
    expect(errors({ cities: [] })).toEqual({ cities: messages.cities });
    expect(errors({ cities: ["eilat"] })).toEqual({ cities: messages.cities });
  });

  test("AC2.1 every wrong field is named at once", () => {
    expect(
      Object.keys(errors({ cities: [], experience_years: "", hourly_rate: "", description: "" })).sort(),
    ).toEqual(["cities", "description", "experience_years", "hourly_rate"]);
  });
});

describe("AC2.7 neighborhoods", () => {
  test("AC2.7 listed and typed neighborhoods are kept with their city", () => {
    expect(
      neighborhoods({ "neighborhoods.holon": ["קריית שרת", "נאות רחל"], "other.holon": "שכונה חדשה, עוד  אחת" }),
    ).toEqual([
      { city: "holon", name: "קריית שרת" },
      { city: "holon", name: "נאות רחל" },
      { city: "holon", name: "שכונה חדשה" },
      { city: "holon", name: "עוד אחת" },
    ]);
  });

  test("AC2.7 neighborhoods of a city that was not chosen are dropped", () => {
    expect(neighborhoods({ "neighborhoods.haifa": ["הדר"], "other.haifa": "אחרת" })).toEqual([]);
  });

  test("AC2.7 a typed name that is on the list, or typed twice, is kept once", () => {
    expect(
      neighborhoods({ "neighborhoods.holon": ["קריית שרת"], "other.holon": "קריית-שרת, נאות  רחל, חדשה, חדשה" }),
    ).toEqual([
      { city: "holon", name: "קריית שרת" },
      { city: "holon", name: "נאות רחל" },
      { city: "holon", name: "חדשה" },
    ]);
  });

  test("AC2.7 a typed name longer than 40 characters is named", () => {
    expect(errors({ "other.holon": "א".repeat(41) })).toEqual({ "other.holon": messages.neighborhood_long });
    expect(check({ "other.holon": "א".repeat(40) }).ok).toBe(true);
  });
});

describe("AC2.9 the badge", () => {
  test("AC2.9 without a choice, the badge is a pink circle", () => {
    const result = check({ badge_shape: [], badge_color: [] });
    expect(result.ok && [result.profile.badge_shape, result.profile.badge_color]).toEqual(["circle", "pink"]);
  });

  test("AC2.9 a shape or color that is not offered becomes the pink circle", () => {
    const result = check({ badge_shape: "star", badge_color: "black" });
    expect(result.ok && [result.profile.badge_shape, result.profile.badge_color]).toEqual(["circle", "pink"]);
  });
});

describe("AC2.6 the age", () => {
  test("AC2.6 the age changes on the birthday", () => {
    expect(ageOn("2002-12-27", "2026-12-26")).toBe(23);
    expect(ageOn("2002-12-26", "2026-12-26")).toBe(24);
    expect(ageOn("2002-01-30", "2026-12-26")).toBe(24);
  });

  test("AC2.6 someone born on 29 February is a year older on 1 March, as at sign-up", () => {
    expect(ageOn("2008-02-29", "2026-02-28")).toBe(17);
    expect(ageOn("2008-02-29", "2026-03-01")).toBe(18);
  });
});
