import { beforeAll, describe, expect, test } from "vitest";
import { addHours, admin, day, must, newRequest, type Person, signIn, visitor } from "./people";

type Profile = { cities?: string[]; rate?: number; neighborhoods?: { city: string; name: string }[] };

/** A babysitter with a complete profile, in Holon unless the test says otherwise. */
async function newSitter(name: string, { cities = ["holon"], rate = 50, neighborhoods = [] }: Profile = {}) {
  const sitter = await signIn(name, "babysitter", "0500000071", "Invented");
  await must(
    sitter.client.rpc("save_sitter_profile", {
      new_experience_years: 3,
      new_description: "Patient.",
      new_hourly_rate: rate,
      new_cities: cities,
      new_neighborhoods: neighborhoods,
      new_badge_shape: "heart",
      new_badge_color: "green",
    }),
  );
  return sitter;
}

let parent: Person;
beforeAll(async () => {
  parent = await signIn("Dana", "parent", "0500000072");
});

type Search = { city?: string; on?: string; start?: string; end?: string; near?: string | null };

const search = (person: { client: Person["client"] }, { city = "holon", on = day(3), start = "20:00", end = "23:00", near = null }: Search = {}) =>
  person.client.rpc("search_sitters", { in_city: city, on_day: on, start_time: start, end_time: end, near });

/** Which of these babysitters the search finds, by name and in the order of the results. */
async function found(sitters: Person[], wanted: Search = {}): Promise<string[]> {
  const rows = (await must(search(parent, wanted))) as { sitter_id: string; first_name: string }[];
  return rows.filter((row) => sitters.some(({ id }) => id === row.sitter_id)).map((row) => row.first_name);
}

/** An accepted booking of the parent on the third day, with hours in Israel time. */
async function bookedIn(sitter: Person, start: string, end: string): Promise<string> {
  const helper = await signIn("Helper", "babysitter", "0500000074", "Invented");
  await must(addHours(helper, day(3), start, end));
  const [{ starts_at, ends_at }] = (await must(helper.client.from("availability").select("starts_at, ends_at")))!;
  const id = await newRequest(parent, sitter, starts_at, ends_at);
  await must(sitter.client.rpc("accept_request", { request_id: id }));
  return id;
}

describe("AC3.1 who is found", () => {
  test("AC3.1 one block of free hours must cover the whole request", async () => {
    const sitter = await newSitter("Noa");
    await must(addHours(sitter, day(3), "18:00", "23:00"));
    await must(addHours(sitter, day(4), "18:00", "20:30"));
    await must(addHours(sitter, day(4), "21:00", "23:30"));

    expect(await found([sitter], { start: "18:00", end: "23:00" })).toEqual(["Noa"]);
    expect(await found([sitter], { start: "19:00", end: "21:30" })).toEqual(["Noa"]);
    for (const [start, end] of [["17:30", "20:00"], ["20:00", "23:30"], ["17:00", "23:30"], ["10:00", "12:00"]]) {
      expect(await found([sitter], { start, end }), `${start} to ${end}`).toEqual([]);
    }
    // Two blocks together do not cover it.
    expect(await found([sitter], { on: day(4), start: "20:00", end: "22:00" })).toEqual([]);
    expect(await found([sitter], { on: day(5) })).toEqual([]);
  });

  test("AC3.1 a request that passes midnight", async () => {
    const sitter = await newSitter("Noa");
    await must(addHours(sitter, day(3), "20:00", "00:30"));
    expect(await found([sitter], { start: "21:00", end: "00:30" })).toEqual(["Noa"]);
    expect(await found([sitter], { start: "21:00", end: "01:00" })).toEqual([]);
    expect(await found([sitter], { on: day(4), start: "00:00", end: "00:30" })).toEqual(["Noa"]);
  });

  test("AC3.1 only babysitters who chose that city", async () => {
    const sitter = await newSitter("Noa", { cities: ["holon", "bat_yam"] });
    await must(addHours(sitter, day(3), "18:00", "23:30"));
    expect(await found([sitter], { city: "holon" })).toEqual(["Noa"]);
    expect(await found([sitter], { city: "bat_yam" })).toEqual(["Noa"]);
    expect(await found([sitter], { city: "haifa" })).toEqual([]);
  });

  test("AC3.1 AC4.5 booked hours are not found, and the hours before and after them are", async () => {
    const sitter = await newSitter("Noa");
    await must(addHours(sitter, day(3), "16:00", "23:30"));
    const booking = await bookedIn(sitter, "18:00", "20:00");

    expect(await found([sitter], { start: "18:00", end: "20:00" })).toEqual([]);
    expect(await found([sitter], { start: "19:30", end: "21:00" })).toEqual([]);
    expect(await found([sitter], { start: "17:00", end: "18:30" })).toEqual([]);
    expect(await found([sitter], { start: "16:00", end: "18:00" })).toEqual(["Noa"]);
    expect(await found([sitter], { start: "20:00", end: "23:30" })).toEqual(["Noa"]);

    // AC4.10: a cancelled booking gives the hours back.
    await must(parent.client.rpc("cancel_booking", { request_id: booking }));
    expect(await found([sitter], { start: "18:00", end: "20:00" })).toEqual(["Noa"]);
  });

  test("AC3.1 a request that was not accepted does not hide her", async () => {
    const sitter = await newSitter("Noa");
    await must(addHours(sitter, day(3), "18:00", "23:00"));
    const [{ starts_at, ends_at }] = (await must(sitter.client.from("availability").select("starts_at, ends_at")))!;
    await newRequest(parent, sitter, starts_at, ends_at);
    expect(await found([sitter])).toEqual(["Noa"]);
  });

  test("AC2.5 a babysitter without a complete profile is not found", async () => {
    const sitter = await signIn("Noa", "babysitter", "0500000073", "Invented");
    await must(addHours(sitter, day(3), "18:00", "23:00"));
    for (const city of ["holon", "tel_aviv"]) expect(await found([sitter], { city })).toEqual([]);
  });
});

describe("AC3.2 what is shown, and in which order", () => {
  test("AC3.2 the lowest rate is first, and equal rates are sorted by first name", async () => {
    const sitters = [
      await newSitter("תמר", { rate: 50 }),
      await newSitter("מאיה", { rate: 60 }),
      await newSitter("דנה", { rate: 50 }),
      await newSitter("רוני", { rate: 45 }),
    ];
    for (const sitter of sitters) await must(addHours(sitter, day(3), "18:00", "23:00"));
    expect(await found(sitters)).toEqual(["רוני", "דנה", "תמר", "מאיה"]);
  });

  test("AC3.2 a result has only what a parent may see, and the age and not the date of birth", async () => {
    const neighborhoods = [{ city: "holon", name: "קריית שרת" }];
    const sitter = await newSitter("Noa", { cities: ["tel_aviv", "holon"], neighborhoods });
    await must(addHours(sitter, day(3), "18:00", "23:00"));
    const born = (date: string) => must(admin.from("birth_dates").update({ birth_date: date }).eq("user_id", sitter.id));
    const mine = async () => (await must(search(parent).eq("sitter_id", sitter.id).single())) as { age: number };
    const [year, rest] = [Number(day(0).slice(0, 4)), day(0).slice(4)];

    // Born 22 years ago today, unless today is 29 February.
    if (rest !== "-02-29") {
      await born(`${year - 22}${rest}`);
      expect((await mine()).age).toBe(22);
    }
    await born(`${year - 22}-12-31`);
    expect(await mine()).toEqual({
      sitter_id: sitter.id,
      first_name: "Noa",
      age: rest === "-12-31" ? 22 : 21,
      cities: ["tel_aviv", "holon"],
      experience_years: 3,
      hourly_rate: 50,
      description: "Patient.",
      badge_shape: "heart",
      badge_color: "green",
    });
  });

  test("AC3.2 a parent cannot read the tables behind the search", async () => {
    const sitter = await newSitter("Noa", { neighborhoods: [{ city: "holon", name: "קריית שרת" }] });
    await must(addHours(sitter, day(3), "18:00", "23:00"));
    const tables = {
      profiles: "user_id", contacts: "user_id", birth_dates: "user_id", sitter_profiles: "user_id",
      sitter_cities: "sitter_id", sitter_neighborhoods: "sitter_id", availability: "sitter_id",
    };
    for (const [table, key] of Object.entries(tables)) {
      expect(await must(admin.from(table).select("*").eq(key, sitter.id)), table).toHaveLength(1);
      expect(await must(parent.client.from(table).select("*").eq(key, sitter.id)), table).toEqual([]);
    }
  });
});

describe("AC3.9 the neighborhood changes only the order", () => {
  const near = (name: string, city = "holon") => [{ city, name }];
  let sitters: Person[];
  beforeAll(async () => {
    sitters = [
      await newSitter("דנה", { rate: 40 }),
      await newSitter("יעל", { rate: 45, neighborhoods: near("מולדת") }),
      await newSitter("מאיה", { rate: 60, neighborhoods: near("קריית שרת") }),
      await newSitter("נועה", { rate: 55, neighborhoods: [...near("קריית שרת"), ...near("מולדת")] }),
      // The same name in another city does not count.
      await newSitter("רוני", { rate: 50, cities: ["holon", "haifa"], neighborhoods: near("קריית שרת", "haifa") }),
    ];
    for (const sitter of sitters) await must(addHours(sitter, day(3), "18:00", "23:00"));
  });
  const byRate = ["דנה", "יעל", "רוני", "נועה", "מאיה"];
  const marked = ["נועה", "מאיה", "דנה", "יעל", "רוני"];

  test("AC3.9 those who marked it come first, and each group keeps the order of AC3.2", async () => {
    expect(await found(sitters, { near: "קריית שרת" })).toEqual(marked);
  });

  test("AC3.9 without a neighborhood, or with one that nobody marked, the order is by rate", async () => {
    for (const nobody of [null, "", " ", "-", "אגרובנק"]) expect(await found(sitters, { near: nobody })).toEqual(byRate);
  });

  test("AC3.9 a saved name that is only a hyphen does not put her first when no neighborhood is given", async () => {
    const sly = await newSitter("Sly", { rate: 300, neighborhoods: near("-") });
    await must(addHours(sly, day(3), "18:00", "23:00"));
    for (const nobody of [null, "", "-"]) expect(await found([...sitters, sly], { near: nobody })).toEqual([...byRate, "Sly"]);
  });

  test("AC3.9 names match apart from spaces and hyphens, and a spelling difference does not match", async () => {
    for (const same of ["קרייתשרת", " קריית  שרת ", "קריית-שרת", "קריית־שרת"]) {
      expect(await found(sitters, { near: same }), same).toEqual(marked);
    }
    expect(await found(sitters, { near: "קרית שרת" })).toEqual(byRate);
  });
});

describe("AC3.4 AC3.10 a search that cannot run", () => {
  test("AC3.4 a start in the past is refused", async () => {
    expect((await search(parent, { on: day(-1) })).error?.message).toBe("hours_already_started");
    expect((await search(parent, { on: day(0), start: "00:00" })).error?.message).toBe("hours_already_started");
  });

  test("AC3.4 a missing detail is refused", async () => {
    const whole = { in_city: "holon", on_day: day(3), start_time: "20:00", end_time: "23:00", near: null };
    for (const field of ["on_day", "start_time", "end_time"]) {
      const { error } = await parent.client.rpc("search_sitters", { ...whole, [field]: null });
      expect(error?.message, field).toBe("hours_invalid");
    }
    expect((await parent.client.rpc("search_sitters", { ...whole, in_city: null })).error?.message).toBe("city_missing");
    expect((await search(parent, { city: "eilat" })).error).not.toBeNull();
  });

  test("AC3.1 AC3.4 a date without an end, which would match everyone, is refused", async () => {
    const sitter = await newSitter("Noa");
    await must(addHours(sitter, day(3), "18:00", "23:00"));
    for (const on of ["infinity", "-infinity"]) {
      expect((await search(parent, { on })).error?.message, on).toBe("hours_invalid");
    }
  });

  test("AC3.4 an hour that is skipped when summer time starts is refused", async () => {
    // On Friday 24 March 2034, 02:00 in Israel becomes 03:00.
    expect((await search(parent, { on: "2034-03-24", start: "02:30", end: "05:00" })).error?.message).toBe("hour_does_not_exist");
  });

  test("AC3.10 hours that are not on a half hour, or are identical, are refused", async () => {
    expect((await search(parent, { start: "20:15" })).error?.message).toBe("hours_invalid");
    expect((await search(parent, { end: "22:00:30" })).error?.message).toBe("hours_invalid");
    expect((await search(parent, { start: "20:00", end: "20:00" })).error?.message).toBe("hours_identical");
  });
});

describe("AC1.3 only a parent searches", () => {
  test("AC1.3 a babysitter and a visitor cannot search", async () => {
    const sitter = await newSitter("Noa");
    expect((await search(sitter)).error?.message).toBe("not_a_parent");
    expect((await search({ client: visitor })).error?.code).toBe("42501");
  });
});
