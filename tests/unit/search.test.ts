import { describe, expect, test } from "vitest";
import { checkSearch, experienceText, fromQuery, messages, resultsTitle, toQuery, type SearchFields } from "@/lib/search";
import { messages as times } from "@/lib/times";

const now = new Date("2026-12-26T14:00:00Z"); // 16:00 in Israel
const form: SearchFields = { city: "holon", neighborhood: "", month: "2026-12", day: "2026-12-27", start: "20:00", end: "23:00" };

function errors(changes: Partial<SearchFields>) {
  const result = checkSearch({ ...form, ...changes }, now);
  return result.ok ? {} : result.errors;
}
function neighborhood(typed: string, city = "holon") {
  const result = checkSearch({ ...form, city, neighborhood: typed }, now);
  return result.ok && result.search.neighborhood;
}

describe("AC3.4 checking the search form", () => {
  test("AC3.4 a full form is accepted, with or without a neighborhood", () => {
    expect(checkSearch(form, now)).toEqual({
      ok: true,
      search: { city: "holon", neighborhood: "", day: "2026-12-27", start: "20:00", end: "23:00" },
    });
    expect(neighborhood("קריית שרת")).toBe("קריית שרת");
  });

  test("AC3.4 every missing detail is named", () => {
    expect(errors({ city: "", month: "", day: "", start: "", end: "" })).toEqual({
      city: messages.city,
      month: times.month,
      day: times.day,
      start: times.start,
      end: times.end,
    });
    expect(errors({ city: "eilat" })).toEqual({ city: messages.city });
  });

  test("AC3.4 a start time in the past is refused", () => {
    expect(errors({ day: "2026-12-26", start: "16:00" })).toEqual({ start: times.started });
    expect(errors({ day: "2026-12-26", start: "16:30" })).toEqual({});
  });
});

describe("AC3.9 the neighborhood", () => {
  test("AC3.9 a typed name that is on the city's list gets the spelling of the list", () => {
    expect(neighborhood(" קריית-שרת ")).toBe("קריית שרת");
    expect(neighborhood("קריית-שרת", "haifa")).toBe("קריית-שרת");
    expect(neighborhood("  שכונה   מומצאת ")).toBe("שכונה מומצאת");
    expect(neighborhood(" - ")).toBe("");
  });

  test("AC3.9 a typed name that is too long is named", () => {
    expect(errors({ neighborhood: "א".repeat(41) })).toEqual({ neighborhood: messages.neighborhood_long });
    expect(errors({ neighborhood: "א".repeat(40) })).toEqual({});
  });
});

describe("the search in the address of the screen", () => {
  test("AC3.4 a search comes back from the address as it was", () => {
    const wanted = { ...form, neighborhood: 'רמב"ם & עוד' };
    expect(fromQuery(new URLSearchParams(toQuery(wanted)))).toEqual(wanted);
  });

  test("AC3.4 an address without details gives an empty form", () => {
    const empty = { city: "", neighborhood: "", month: "", day: "", start: "", end: "" };
    expect(fromQuery(new URLSearchParams())).toEqual(empty);
    expect(errors(empty)).toHaveProperty("city");
  });
});

describe("AC3.2 the results in words", () => {
  test("AC3.2 years of experience", () => {
    expect([0, 1, 2, 7].map(experienceText)).toEqual(["בלי ניסיון קודם", "שנת ניסיון אחת", "2 שנות ניסיון", "7 שנות ניסיון"]);
  });

  test("AC3.3 how many were found", () => {
    expect([0, 1, 3].map(resultsTitle)).toEqual(["לא מצאנו בייביסיטר פנויה", "בייביסיטר אחת פנויה", "3 בייביסיטרים פנויות"]);
  });
});
