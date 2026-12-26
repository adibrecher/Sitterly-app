import { beforeAll, describe, expect, test } from "vitest";
import { admin, must, newRequest, type Person, signIn, visitor } from "./people";

const newSitter = () => signIn("Noa", "babysitter", "0500000061", "Invented");

/** A date in Israel, a number of days from today, as yyyy-mm-dd. */
function day(days: number): string {
  const [y, m, d] = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

const add = (person: Person, on: string, start: string, end: string) =>
  person.client.rpc("add_free_hours", { on_day: on, start_time: start, end_time: end });

type Hours = { id: string; starts_at: string; ends_at: string };

async function hoursOf(person: Person): Promise<Hours[]> {
  const rows = await must(
    admin.from("availability").select("id, starts_at, ends_at").eq("sitter_id", person.id).order("starts_at"),
  );
  return rows!;
}

/** The date and time in Israel, as "yyyy-mm-dd hh:mm". */
const inIsrael = (time: string) =>
  new Date(time).toLocaleString("sv-SE", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" });

describe("AC2.2 adding and deleting free hours", () => {
  test("AC2.2 hours are saved in Israel time, and she reads them back", async () => {
    const sitter = await newSitter();
    expect((await add(sitter, day(3), "18:00", "23:30")).error).toBeNull();
    const rows = (await must(sitter.client.from("availability").select("starts_at, ends_at"))) as Hours[];
    expect(rows.map((row) => [inIsrael(row.starts_at), inIsrael(row.ends_at)])).toEqual([
      [`${day(3)} 18:00`, `${day(3)} 23:30`],
    ]);
  });

  test("AC2.2 an end that is not later than the start is on the next day", async () => {
    const sitter = await newSitter();
    await must(add(sitter, day(3), "20:00", "00:30"));
    await must(add(sitter, day(5), "20:00", "00:00"));
    expect((await hoursOf(sitter)).map((row) => inIsrael(row.ends_at))).toEqual([`${day(4)} 00:30`, `${day(6)} 00:00`]);
  });

  test("AC2.2 identical start and end are refused", async () => {
    const sitter = await newSitter();
    expect((await add(sitter, day(3), "20:00", "20:00")).error?.message).toBe("hours_identical");
    expect(await hoursOf(sitter)).toEqual([]);
  });

  test("AC2.2 AC3.10 hours that are not on a half hour, or are missing, are refused", async () => {
    const sitter = await newSitter();
    expect((await add(sitter, day(3), "20:15", "22:00")).error?.message).toBe("hours_invalid");
    expect((await add(sitter, day(3), "20:00", "22:00:30")).error?.message).toBe("hours_invalid");
    expect((await add(sitter, day(3), "20:00:00.4", "22:00")).error?.message).toBe("hours_invalid");
    expect((await add(sitter, day(3), "20:00", null as never)).error?.message).toBe("hours_invalid");
    expect((await add(sitter, day(3), "24:00", "02:00")).error?.message).toBe("hours_invalid");
    expect(await hoursOf(sitter)).toEqual([]);
  });

  test("AC2.2 an hour that is skipped when summer time starts is refused", async () => {
    const sitter = await newSitter();
    // On Friday 24 March 2034, 02:00 in Israel becomes 03:00.
    expect((await add(sitter, "2034-03-24", "02:30", "05:00")).error?.message).toBe("hour_does_not_exist");
    expect((await add(sitter, "2034-03-23", "22:00", "02:30")).error?.message).toBe("hour_does_not_exist");
    expect((await add(sitter, "2034-03-23", "22:00", "05:00")).error).toBeNull();
    const [night] = await hoursOf(sitter);
    expect(inIsrael(night.ends_at)).toBe("2034-03-24 05:00");
  });

  test("AC2.2 an hour that happens twice when summer time ends means the second one", async () => {
    const sitter = await newSitter();
    // On Sunday 29 October 2034, 02:00 in Israel goes back to 01:00.
    await must(add(sitter, "2034-10-28", "22:00", "01:30"));
    const [night] = await hoursOf(sitter);
    expect(new Date(night.ends_at).toISOString()).toBe("2034-10-28T23:30:00.000Z");
  });

  test("AC2.2 she deletes her own hours, and nobody else can", async () => {
    const sitter = await newSitter();
    const other = await newSitter();
    await must(add(sitter, day(3), "18:00", "23:00"));
    const [{ id }] = await hoursOf(sitter);
    expect((await other.client.rpc("delete_free_hours", { hours_id: id })).error?.message).toBe("hours_not_found");
    expect(await hoursOf(sitter)).toHaveLength(1);
    expect((await sitter.client.rpc("delete_free_hours", { hours_id: id })).error).toBeNull();
    expect(await hoursOf(sitter)).toEqual([]);
  });
});

describe("AC2.3 hours that cannot be added", () => {
  test("AC2.3 hours that have already started", async () => {
    const sitter = await newSitter();
    expect((await add(sitter, day(-1), "00:00", "23:30")).error?.message).toBe("hours_already_started");
    expect((await add(sitter, day(0), "00:00", "23:30")).error?.message).toBe("hours_already_started");
  });

  test("AC2.3 hours that overlap or touch existing ones", async () => {
    const sitter = await newSitter();
    await must(add(sitter, day(3), "18:00", "21:00"));
    for (const [start, end] of [["20:00", "22:00"], ["17:00", "18:30"], ["19:00", "20:00"], ["17:00", "22:00"], ["18:00", "21:00"], ["21:00", "23:00"], ["16:00", "18:00"]]) {
      expect((await add(sitter, day(3), start, end)).error?.message, `${start} to ${end}`).toBe("hours_overlap");
    }
    expect((await add(sitter, day(3), "21:30", "23:00")).error).toBeNull();
    expect((await add(sitter, day(2), "20:00", "17:30")).error).toBeNull();
    expect(await hoursOf(sitter)).toHaveLength(3);
  });

  test("AC2.3 two overlapping additions at the same moment: only one is saved", async () => {
    const sitter = await newSitter();
    // Many at once and a few times, because a deadlock between them shows only sometimes.
    for (let days = 3; days < 13; days++) {
      const starts = ["16:00", "16:30", "17:00", "17:30", "18:00", "18:30"];
      const answers = await Promise.all(starts.map((start) => add(sitter, day(days), start, "21:00")));
      expect(answers.map(({ error }) => error?.message ?? "saved").sort()).toEqual([
        ...Array(5).fill("hours_overlap"),
        "saved",
      ]);
    }
  });

  test("AC2.3 the hours of another babysitter do not matter", async () => {
    const [noa, tal] = [await newSitter(), await newSitter()];
    await must(add(noa, day(3), "18:00", "21:00"));
    expect((await add(tal, day(3), "18:00", "21:00")).error).toBeNull();
  });
});

describe("AC2.4 hours with an accepted booking", () => {
  test("AC2.4 they cannot be deleted until the booking is cancelled, and other hours can", async () => {
    const sitter = await newSitter();
    const parent = await signIn("Dana", "parent", "0500000062");
    await must(add(sitter, day(3), "18:00", "23:00"));
    await must(add(sitter, day(4), "18:00", "23:00"));
    const [booked, free] = await hoursOf(sitter);
    // The booking is inside the free hours, an hour from each side.
    const hour = 60 * 60 * 1000;
    const from = new Date(Date.parse(booked.starts_at) + hour).toISOString();
    const until = new Date(Date.parse(booked.ends_at) - hour).toISOString();
    const request = await newRequest(parent, sitter, from, until);
    const remove = (id: string) => sitter.client.rpc("delete_free_hours", { hours_id: id });

    await must(sitter.client.rpc("accept_request", { request_id: request }));
    expect((await remove(booked.id)).error?.message).toBe("hours_booked");
    expect((await remove(free.id)).error).toBeNull();
    expect(await hoursOf(sitter)).toEqual([booked]);

    await must(parent.client.rpc("cancel_booking", { request_id: request }));
    expect((await remove(booked.id)).error).toBeNull();
  });

  test("AC2.4 a request that was not accepted does not keep the hours", async () => {
    const sitter = await newSitter();
    const parent = await signIn("Dana", "parent", "0500000063");
    await must(add(sitter, day(3), "18:00", "23:00"));
    const [{ id, starts_at, ends_at }] = await hoursOf(sitter);
    await newRequest(parent, sitter, starts_at, ends_at);
    expect((await sitter.client.rpc("delete_free_hours", { hours_id: id })).error).toBeNull();
  });
});

describe("AC1.3 only a babysitter has free hours", () => {
  let parent: Person;
  let sitter: Person;
  beforeAll(async () => {
    parent = await signIn("Dana", "parent", "0500000064");
    sitter = await newSitter();
    await must(add(sitter, day(3), "18:00", "23:00"));
  });

  test("AC1.3 a parent and a visitor cannot add or delete hours", async () => {
    const [{ id }] = await hoursOf(sitter);
    expect((await add(parent, day(3), "18:00", "23:00")).error?.message).toBe("not_a_babysitter");
    expect((await parent.client.rpc("delete_free_hours", { hours_id: id })).error?.message).toBe("not_a_babysitter");
    expect((await visitor.rpc("add_free_hours", { on_day: day(3), start_time: "18:00", end_time: "23:00" })).error?.code).toBe("42501");
    expect((await visitor.rpc("delete_free_hours", { hours_id: id })).error?.code).toBe("42501");
  });

  test("AC1.3 nobody writes to the table directly, and only she reads it", async () => {
    const [before] = await hoursOf(sitter);
    for (const person of [parent, sitter]) {
      const row = { sitter_id: person.id, starts_at: before.starts_at, ends_at: before.ends_at };
      expect((await person.client.from("availability").insert(row)).error?.code).toBe("42501");
      expect((await person.client.from("availability").update(row).eq("id", before.id)).error?.code).toBe("42501");
      expect((await person.client.from("availability").delete().eq("id", before.id)).error?.code).toBe("42501");
    }
    expect(await hoursOf(sitter)).toEqual([before]);
    const other = await newSitter();
    expect(await must(parent.client.from("availability").select("*"))).toEqual([]);
    expect(await must(other.client.from("availability").select("*"))).toEqual([]);
    expect((await visitor.from("availability").select("*")).error?.code).toBe("42501");
  });
});
