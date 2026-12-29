import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { addHours, admin, at, day, must, newRequest, newSitter, type Person, signIn, statusOf, visitor } from "./people";

let dana: Person;
let gil: Person;
let sitter: Person;

beforeAll(async () => {
  dana = await signIn("Dana", "parent", "0500000091", "Of-dana");
  gil = await signIn("Gil", "parent", "0500000092");
});

// A new babysitter for each test, free on the third day from 18:00 to 23:30.
beforeEach(async () => {
  sitter = await newSitter("Noa");
  await must(addHours(sitter, day(3), "18:00", "23:30"));
});

type Client = { client: Person["client"] };

const send = (person: Client, start = "20:00", end = "23:00", note: string | null = null) =>
  person.client.rpc("send_request", {
    to_sitter: sitter.id, in_city: "holon", on_day: day(3), start_time: start, end_time: end, new_note: note,
  });
const accept = (person: Client, id: string) => person.client.rpc("accept_request", { request_id: id });
const decline = (person: Client, id: string) => person.client.rpc("decline_request", { request_id: id });
const cancel = (person: Client, id: string) => person.client.rpc("cancel_request", { request_id: id });
const hide = (person: Client, id: string) => person.client.rpc("hide_request", { request_id: id });

type Received = { id: string; state: string; first_name: string; parent_id: string; note: string | null };
type Mine = { id: string; state: string; sitter_id: string };

const received = async (person: Client = sitter) => (await must(person.client.rpc("requests_received"))) as Received[];

/** The parent's requests to this test's babysitter. */
async function mine(person: Person): Promise<Mine[]> {
  return ((await must(person.client.rpc("my_requests"))) as Mine[]).filter((row) => row.sitter_id === sitter.id);
}

/** Sends a valid request and returns its id. */
async function sent(person: Person = dana, start = "20:00", end = "23:00"): Promise<string> {
  await must(send(person, start, end));
  const rows = (await must(admin.from("requests").select("id").eq("parent_id", person.id).eq("sitter_id", sitter.id).order("created_at", { ascending: false })))!;
  return rows[0].id;
}

/** An accepted booking whose end time has passed. */
async function ended(parent: Person = dana): Promise<string> {
  const id = await newRequest(parent, sitter, at(-2, 17), at(-2, 20));
  await must(admin.from("requests").update({ status: "accepted" }).eq("id", id));
  return id;
}

describe("AC2.8 only a babysitter with a complete profile has requests received", () => {
  test("AC2.8 AC1.3 a babysitter without a profile, a parent and a visitor are refused", async () => {
    const newcomer = await signIn("Tal", "babysitter", "0500000093", "Invented");
    expect((await newcomer.client.rpc("requests_received")).error?.message).toBe("profile_incomplete");
    expect((await dana.client.rpc("requests_received")).error?.message).toBe("not_a_babysitter");
    expect((await visitor.rpc("requests_received")).error?.code).toBe("42501");
  });
});

describe("what a babysitter sees in Requests received", () => {
  test("AC4.8 only her own requests, waiting ones first, soonest first, then the newest", async () => {
    const declined = await sent(dana, "18:00", "19:00");
    await must(decline(sitter, declined));
    const later = await sent(dana, "21:00", "22:00");
    const sooner = await sent(gil, "19:00", "20:00");
    expect((await received()).map(({ id }) => id)).toEqual([sooner, later, declined]);
    const other = await newSitter("Tal");
    expect(await received(other)).toEqual([]);
  });

  test("AC4.4 a request brings the parent's first name, and nothing private, in any state", async () => {
    await must(send(dana, "20:00", "23:00", "Two children."));
    const [request] = await received();
    expect(Object.keys(request).sort()).toEqual([
      "area", "cancelled_before_answer", "cancelled_by_me", "cancelled_new", "ends_at", "first_name", "id", "note", "parent_id",
      "starts_at", "state",
    ]);
    expect(request).toMatchObject({ first_name: "Dana", parent_id: dana.id, area: "holon", note: "Two children.", state: "pending" });
    await must(accept(sitter, request.id));
    await ended();
    expect(JSON.stringify(await received())).not.toMatch(/Of-dana|0500000091/);
  });

  test("AC4.7 AC4.13 a request is expired, booked or no longer available, and then has no answer", async () => {
    const expired = await newRequest(dana, sitter, at(-1, 17), at(-1, 20));
    const locked = await sent(dana);
    const booking = await sent(gil, "22:00", "23:30");
    await must(accept(sitter, booking));
    const states = Object.fromEntries((await received()).map(({ id, state }) => [id, state]));
    expect(states).toEqual({ [expired]: "expired", [locked]: "booked", [booking]: "accepted" });
    expect((await mine(dana))[0].state).toBe("unavailable");
    expect((await accept(sitter, locked)).error?.message).toBe("hours_already_booked");
  });

  test("AC4.13 when her free hours were deleted, the request is no longer available and cannot be accepted", async () => {
    const id = await sent();
    const [hours] = (await must(sitter.client.from("availability").select("id")))!;
    await must(sitter.client.rpc("delete_free_hours", { hours_id: hours.id }));
    expect((await received())[0].state).toBe("unavailable");
    expect((await accept(sitter, id)).error?.message).toBe("hours_not_available");
    expect(await statusOf(id)).toBe("pending");
    // It can be accepted again once the hours are back.
    await must(addHours(sitter, day(3), "19:00", "23:30"));
    await must(accept(sitter, id));
  });

  test("AC4.13 a request whose hours are booked or deleted cannot be declined, and stays locked", async () => {
    const taken = await sent(dana, "18:00", "20:00");
    const booked = await sent(gil, "19:00", "21:00");
    await must(accept(sitter, taken));
    expect((await decline(sitter, booked)).error?.message).toBe("hours_already_booked");
    expect(await statusOf(booked)).toBe("pending");

    const other = await newSitter("Tal");
    const lone = await newRequest(dana, other, at(3, 17), at(3, 20)); // she has no free hours at all
    expect((await decline(other, lone)).error?.message).toBe("hours_not_available");
    expect(await statusOf(lone)).toBe("pending");

    // Once the booking is cancelled, the request waits again and she can decline it (AC4.10).
    await must(dana.client.rpc("cancel_booking", { request_id: taken }));
    await must(decline(sitter, booked));
    expect(await statusOf(booked)).toBe("declined");
  });

  test("AC4.14 a parent cancels a request that is no longer available, and the babysitter sees it cancelled", async () => {
    const id = await sent();
    const [hours] = (await must(sitter.client.from("availability").select("id")))!;
    await must(sitter.client.rpc("delete_free_hours", { hours_id: hours.id }));
    await must(cancel(dana, id));
    expect((await received())[0]).toMatchObject({ id, state: "cancelled", cancelled_before_answer: true, cancelled_by_me: false });
  });

  test("AC4.15 an accepted booking whose end time has passed is ended, on both sides", async () => {
    const id = await ended();
    expect((await received())[0]).toMatchObject({ id, state: "ended" });
    expect((await mine(dana))[0]).toMatchObject({ id, state: "ended" });
  });
});

describe("AC4.13 the babysitter cancels a request that is booked or no longer available", () => {
  test("AC4.13 AC4.15 it is cancelled for both sides, says who cancelled, and both can delete it", async () => {
    const booked = await sent(dana, "20:00", "23:00");
    const booking = await sent(gil, "22:00", "23:30");
    await must(accept(sitter, booking));
    await must(cancel(sitter, booked));
    expect(await statusOf(booked)).toBe("cancelled");
    expect((await mine(dana))[0]).toMatchObject({ id: booked, state: "cancelled", cancelled_by_me: false, cancelled_before_answer: true });
    expect((await received()).find(({ id }) => id === booked)).toMatchObject({ state: "cancelled", cancelled_by_me: true });
    await must(hide(dana, booked));
    await must(hide(sitter, booked));

    const other = await newSitter("Tal");
    await must(addHours(other, day(3), "18:00", "23:30"));
    await must(dana.client.rpc("send_request", { to_sitter: other.id, in_city: "holon", on_day: day(3), start_time: "20:00", end_time: "23:00", new_note: null }));
    const [gone] = (await must(other.client.rpc("requests_received"))) as Received[];
    const [hours] = (await must(other.client.from("availability").select("id")))!;
    await must(other.client.rpc("delete_free_hours", { hours_id: hours.id }));
    await must(cancel(other, gone.id));
    expect(await statusOf(gone.id)).toBe("cancelled");
  });

  test("AC4.13 a waiting request that she can answer, an answered one or another's cannot be cancelled by her", async () => {
    const free = await sent(dana, "18:00", "19:00");
    expect((await cancel(sitter, free)).error?.message).toBe("request_can_be_answered");
    const locked = await sent(dana, "20:00", "23:00");
    const booking = await sent(gil, "22:00", "23:30");
    await must(accept(sitter, booking));
    expect((await cancel(sitter, booking)).error?.message).toBe("request_already_answered");
    const other = await newSitter("Tal");
    expect((await cancel(other, locked)).error?.message).toBe("request_not_found");
    expect([await statusOf(free), await statusOf(booking), await statusOf(locked)]).toEqual(["pending", "accepted", "pending"]);
  });
});

describe("AC4.15 deleting a request from one's own list", () => {
  test("AC4.15 declined, expired, cancelled and ended requests can be deleted, only from that side's list", async () => {
    const declined = await sent(dana, "18:00", "19:00");
    await must(decline(sitter, declined));
    const cancelled = await sent(dana, "19:00", "20:00");
    await must(cancel(dana, cancelled));
    const expired = await newRequest(dana, sitter, at(-1, 17), at(-1, 20));
    const done = await ended();
    for (const id of [declined, cancelled, expired, done]) await must(hide(dana, id));
    expect(await mine(dana)).toEqual([]);
    expect((await received()).map(({ id }) => id).sort()).toEqual([declined, cancelled, expired, done].sort());
    for (const id of [declined, done]) await must(hide(sitter, id));
    expect((await received()).map(({ id }) => id).sort()).toEqual([cancelled, expired].sort());
    // Deleting does not change the request itself.
    expect([await statusOf(declined), await statusOf(cancelled), await statusOf(done)]).toEqual(["declined", "cancelled", "accepted"]);
  });

  test("AC4.15 a pending, locked or accepted request that has not ended cannot be deleted", async () => {
    const pending = await sent(dana, "18:00", "19:00");
    const locked = await sent(dana, "20:00", "23:00");
    const booking = await sent(gil, "22:00", "23:30");
    await must(accept(sitter, booking));
    const other = await newSitter("Tal");
    for (const [person, id] of [[dana, pending], [sitter, pending], [dana, locked], [sitter, locked], [gil, booking], [sitter, booking]] as const) {
      expect((await hide(person, id)).error?.message, id).toBe("request_still_open");
    }
    expect(await mine(dana)).toHaveLength(2);
    expect(await received()).toHaveLength(3);
    expect(await received(other)).toEqual([]);
  });

  test("AC4.15 only the two sides can delete, and nothing can bring it back", async () => {
    const id = await sent();
    await must(decline(sitter, id));
    expect((await hide(gil, id)).error?.message).toBe("request_not_found");
    expect((await hide({ client: visitor }, id)).error?.code).toBe("42501");
    await must(hide(dana, id));
    await must(hide(dana, id)); // twice is the same as once
    const undo = await dana.client.from("requests").update({ hidden_by_parent: false }).eq("id", id);
    expect(undo.error?.code).toBe("42501");
    expect(await mine(dana)).toEqual([]);
  });
});
