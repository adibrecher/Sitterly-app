import { describe, expect, test } from "vitest";
import { checkTimes, dayOptions, hourOptions, hoursText, messages, monthOptions, rangeParts, rangeText } from "@/lib/times";

const valid = { month: "2026-12", day: "2026-12-27", start: "20:00", end: "23:00" };
const now = new Date("2026-12-26T14:00:00Z"); // 16:00 in Israel

function errors(changes: Partial<Record<keyof typeof valid, string>>) {
  const result = checkTimes({ ...valid, ...changes }, now);
  return result.ok ? {} : result.errors;
}

describe("AC3.10 the lists", () => {
  test("AC3.10 the months are the current one and the next two, without a year", () => {
    expect(monthOptions("2026-12-26")).toEqual([
      { value: "2026-12", label: "דצמבר" },
      { value: "2027-01", label: "ינואר" },
      { value: "2027-02", label: "פברואר" },
    ]);
  });

  test("AC3.10 the days show the weekday and the date, without days that have passed", () => {
    const december = dayOptions("2026-12", "2026-12-26");
    expect(december).toHaveLength(6);
    expect(december[0]).toEqual({ value: "2026-12-26", label: "שבת 26.12" });
    expect(december[5]).toEqual({ value: "2026-12-31", label: "חמישי 31.12" });
    const february = dayOptions("2027-02", "2026-12-26");
    expect(february).toHaveLength(28);
    expect(february[0]).toEqual({ value: "2027-02-01", label: "שני 1.2" });
    expect(dayOptions("2028-02", "2028-01-01")).toHaveLength(29);
  });

  test("AC3.10 the hours cover the whole day in half-hour steps", () => {
    expect(hourOptions).toHaveLength(48);
    expect(hourOptions.slice(0, 3).map(({ value }) => value)).toEqual(["00:00", "00:30", "01:00"]);
    expect(hourOptions[47].value).toBe("23:30");
  });
});

describe("AC2.2 AC2.3 checking the free hours", () => {
  test("AC2.2 valid hours are accepted, also when they pass midnight", () => {
    expect(checkTimes(valid, now)).toEqual({ ok: true, day: "2026-12-27", start: "20:00", end: "23:00" });
    expect(checkTimes({ ...valid, end: "00:30" }, now).ok).toBe(true);
  });

  test("AC2.2 each missing detail is named", () => {
    expect(errors({ month: "", day: "", start: "", end: "" })).toEqual({
      month: messages.month,
      day: messages.day,
      start: messages.start,
      end: messages.end,
    });
  });

  test("AC3.10 what is not on the lists is refused", () => {
    expect(errors({ start: "20:15" })).toEqual({ start: messages.start });
    expect(errors({ day: "2027-01-05" })).toEqual({ day: messages.day }); // not in the chosen month
    expect(errors({ month: "2027-03", day: "2027-03-01" })).toEqual({ month: messages.month, day: messages.day });
  });

  test("AC2.3 a day that passed while the screen was open is not called missing", () => {
    expect(errors({ day: "2026-12-25" })).toEqual({ day: messages.day_passed });
    expect(errors({ month: "2026-11", day: "2026-11-30" })).toEqual({ day: messages.day_passed });
  });

  test("AC2.2 identical start and end are refused", () => {
    expect(errors({ end: "20:00" })).toEqual({ end: messages.identical });
  });

  test("AC2.3 hours that have already started are refused, in Israel time", () => {
    const today = { day: "2026-12-26" };
    expect(errors({ ...today, start: "15:30" })).toEqual({ start: messages.started });
    expect(errors({ ...today, start: "16:00" })).toEqual({ start: messages.started });
    expect(errors({ ...today, start: "16:30" })).toEqual({});
  });
});

describe("AC2.2 showing free hours", () => {
  test("AC2.2 the weekday, date and hours in Israel are shown", () => {
    expect(rangeText("2026-12-23T16:00:00Z", "2026-12-23T21:30:00Z")).toBe("יום רביעי 23.12, 18:00 עד 23:30");
  });

  test("AC2.2 an end on the next day is said in words", () => {
    expect(rangeParts("2026-12-26T18:00:00+00:00", "2026-12-26T22:30:00+00:00")).toEqual({
      day: "יום שבת 26.12",
      hours: "20:00 עד 00:30 למחרת",
    });
    expect(rangeText("2026-12-26T18:00:00+00:00", "2026-12-26T22:30:00+00:00")).toBe("יום שבת 26.12, 20:00 עד 00:30 למחרת");
  });
});

test("AC3.10 chosen hours in words, also when they pass midnight", () => {
  expect(hoursText("2026-12-23", "20:00", "23:00")).toBe("יום רביעי 23.12, 20:00 עד 23:00");
  expect(hoursText("2026-12-23", "20:00", "00:30")).toBe("יום רביעי 23.12, 20:00 עד 00:30 למחרת");
});
