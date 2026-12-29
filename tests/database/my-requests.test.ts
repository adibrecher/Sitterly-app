import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { addHours, admin, at, day, makeFree, must, newRequest, newSitter, type Person, signIn, statusOf, visitor } from "./people";

let dana: Person;
let gil: Person;
let sitter: Person;

beforeAll(async () => {
  dana = await signIn("Dana", "parent", "0500000081");
  gil = await signIn("Gil", "parent", "0500000082");
});

// A new babysitter for each test, free on the third day from 18:00 to 23:30.
beforeEach(async () => {
  sitter = await newSitter("Noa");
  await must(addHours(sitter, day(3), "18:00", "23:30"));
});

type Details = { to?: Person; city?: string; on?: string; start?: string; end?: string; note?: string | null };

const send = (person: { client: Person["client"] }, { to = sitter, city = "holon", on = day(3), start = "20:00", end = "23:00", note = null }: Details = {}) =>
  person.client.rpc("send_request", {
    to_sitter: to.id, in_city: city, on_day: on, start_time: start, end_time: end, new_note: note,
  });
const cancel = (person: { client: Person["client"] }, id: string) => person.client.rpc("cancel_request", { request_id: id });
const accept = (person: Person, id: string) => person.client.rpc("accept_request", { request_id: id });
const decline = (person: Person, id: string) => person.client.rpc("decline_request", { request_id: id });

type Mine = { id: string; state: string; first_name: string; note: string | null; cancelled_by_me: boolean; cancelled_before_answer: boolean };

/** What the screen of requests gets, only about this test's babysitter, newest first. */
async function mine(person: Person): Promise<Mine[]> {
  const ids = (await must(admin.from("requests").select("id").eq("sitter_id", sitter.id)))!.map(({ id }) => id);
  return ((await must(person.client.rpc("my_requests"))) as Mine[]).filter(({ id }) => ids.includes(id));
}

/** Sends a valid request and returns its id. */
async function sent(details: Details = {}): Promise<string> {
  await must(send(dana, details));
  return (await mine(dana))[0].id;
}

async function hoursOf(id: string): Promise<[string, string]> {
  const row = (await must(admin.from("requests").select("starts_at, ends_at").eq("id", id).single()))!;
  return [row.starts_at, row.ends_at];
}

const savedFor = async (person: Person) => (await must(admin.from("requests").select("*").eq("sitter_id", person.id)))!;

describe("AC4.1 sending a request", () => {
  test("AC4.1 it is saved as pending, with the hours, the city and the note", async () => {
    await must(send(dana, { start: "21:00", end: "23:30", note: "  Two children.\nThe dog is friendly. " }));
    const [free] = (await must(sitter.client.from("availability").select("ends_at")))!;
    const rows = await savedFor(sitter);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      parent_id: dana.id, sitter_id: sitter.id, area: "holon", status: "pending", ends_at: free.ends_at,
      note: "Two children.\nThe dog is friendly.",
    });
    expect(Date.parse(rows[0].ends_at) - Date.parse(rows[0].starts_at)).toBe(2.5 * 60 * 60 * 1000);
  });

  test("AC4.1 the note is optional, up to 200 characters", async () => {
    await must(send(dana, { start: "18:00", end: "19:00", note: " \n " }));
    expect((await savedFor(sitter))[0].note).toBeNull();
    await must(send(dana, { start: "19:00", end: "20:00", note: "א".repeat(200) }));
    expect((await send(dana, { start: "20:00", end: "21:00", note: "א".repeat(201) })).error?.message).toBe("note_too_long");
    expect(await savedFor(sitter)).toHaveLength(2);
  });

  test("AC1.3 only a signed-in parent can send", async () => {
    expect((await send(sitter)).error?.message).toBe("not_a_parent");
    expect((await send({ client: visitor })).error?.code).toBe("42501");
    expect(await savedFor(sitter)).toEqual([]);
  });
});

describe("AC4.2 availability is checked again, and no request is sent twice", () => {
  test("AC4.2 hours, a city or a babysitter that the search would not find are refused", async () => {
    const wrong: Record<string, Details> = {
      "partly free": { start: "17:30", end: "20:00" },
      "another day": { on: day(4) },
      "another city": { city: "haifa" },
      "not a babysitter": { to: gil },
      "nobody": { to: { ...sitter, id: crypto.randomUUID() } },
    };
    for (const [name, details] of Object.entries(wrong)) {
      expect((await send(dana, details)).error?.message, name).toBe("hours_not_available");
    }
    expect((await send(dana, { on: day(-1) })).error?.message).toBe("hours_already_started");
    expect((await send(dana, { start: "20:15" })).error?.message).toBe("hours_invalid");
    expect(await savedFor(sitter)).toEqual([]);
  });

  test("AC4.2 hours that were booked or deleted after the search are refused", async () => {
    const id = await sent();
    await must(accept(sitter, id));
    expect((await send(gil, { start: "22:00", end: "23:30" })).error?.message).toBe("hours_not_available");

    const other = await newSitter("Tal");
    await must(addHours(other, day(3), "18:00", "23:30"));
    const [hours] = (await must(other.client.from("availability").select("id")))!;
    await must(other.client.rpc("delete_free_hours", { hours_id: hours.id }));
    expect((await send(dana, { to: other })).error?.message).toBe("hours_not_available");
  });

  test("AC4.2 a second pending request for the same hours is refused, also at the same moment", async () => {
    const answers = await Promise.all([send(dana), send(dana), send(dana)]);
    const errors = answers.map(({ error }) => error?.message ?? "sent").sort();
    expect(errors).toEqual(["request_already_sent", "request_already_sent", "sent"]);
    // Other hours, or another parent, are another request.
    await must(send(dana, { start: "20:30" }));
    await must(send(gil));
    expect(await savedFor(sitter)).toHaveLength(3);
  });

  test("AC4.2 after a decline or a cancellation the same request can be sent again", async () => {
    await must(decline(sitter, await sent()));
    await must(cancel(dana, await sent()));
    await must(send(dana));
    expect((await mine(dana)).map(({ state }) => state)).toEqual(["pending", "cancelled", "declined"]);
  });
});

describe("AC4.14 a parent cancels a request that is still pending", () => {
  test("AC4.14 it becomes cancelled, for the babysitter too, who cannot answer it", async () => {
    const id = await sent();
    await must(cancel(dana, id));
    const seen = await must(sitter.client.from("requests").select("status, cancelled_by, cancelled_before_answer").eq("id", id).single());
    expect(seen).toEqual({ status: "cancelled", cancelled_by: dana.id, cancelled_before_answer: true });
    expect((await accept(sitter, id)).error?.message).toBe("request_already_answered");
    expect((await decline(sitter, id)).error?.message).toBe("request_already_answered");
    expect((await cancel(dana, id)).error?.message).toBe("request_already_cancelled");
    expect(await statusOf(id)).toBe("cancelled");
  });

  test("AC4.14 only the parent who sent it can cancel it, and not the babysitter, who can still answer it", async () => {
    const id = await sent();
    expect((await cancel(gil, id)).error?.message).toBe("request_not_found");
    // The babysitter can cancel only a request that she cannot answer (AC4.13).
    expect((await cancel(sitter, id)).error?.message).toBe("request_can_be_answered");
    expect((await cancel({ client: visitor }, id)).error?.code).toBe("42501");
    expect(await statusOf(id)).toBe("pending");
  });

  test("AC4.14 after an answer, or from the start time, nothing is cancelled", async () => {
    const accepted = await sent();
    await must(accept(sitter, accepted));
    const declined = await sent({ start: "18:00", end: "19:00" });
    await must(decline(sitter, declined));
    for (const id of [accepted, declined]) expect((await cancel(dana, id)).error?.message).toBe("request_already_answered");
    // Also when the booking was cancelled since: it was the booking, not this request, that was cancelled.
    await must(sitter.client.rpc("cancel_booking", { request_id: accepted }));
    expect((await cancel(dana, accepted)).error?.message).toBe("request_already_answered");
    const late = await newRequest(dana, sitter, at(-1, 17), at(-1, 20));
    expect((await cancel(dana, late)).error?.message).toBe("request_expired");
    expect([await statusOf(accepted), await statusOf(declined), await statusOf(late)]).toEqual(["cancelled", "declined", "pending"]);
  });

  test("AC4.14 a request that was locked while the parent was cancelling it is cancelled, and does not come back", async () => {
    const locked = await sent();
    const booking = await newRequest(gil, sitter, ...(await hoursOf(locked)));
    await must(accept(sitter, booking));
    expect((await mine(dana))[0].state).toBe("unavailable");
    await must(cancel(dana, locked));
    await must(sitter.client.rpc("cancel_booking", { request_id: booking }));
    expect((await accept(sitter, locked)).error?.message).toBe("request_already_answered");
  });

  test("AC4.14 accepting and cancelling at the same moment: exactly one of them happens", async () => {
    // Repeated, because the two actions must meet at the right moment.
    for (let i = 1; i <= 20; i++) {
      const id = await newRequest(dana, sitter, at(i, 17), at(i, 20));
      await makeFree(sitter, at(i, 17), at(i, 20));
      const [cancelled, accepted] = await Promise.all([cancel(dana, id), accept(sitter, id)]);
      const errors = [cancelled.error?.message, accepted.error?.message];
      expect(errors.filter((error) => error === undefined)).toHaveLength(1);
      expect(errors).toContain("request_already_answered");
      expect(await statusOf(id)).toBe(cancelled.error ? "accepted" : "cancelled");
    }
  });
});

describe("what a parent sees in My requests", () => {
  test("AC4.8 only their own requests, newest first, and nobody else's", async () => {
    await must(send(dana, { start: "18:00", end: "19:00", note: "First." }));
    await must(send(dana, { start: "19:00", end: "20:00" }));
    await must(send(gil));
    expect((await mine(dana)).map(({ note }) => note)).toEqual([null, "First."]);
    expect(await mine(gil)).toHaveLength(1);
    expect(await mine(sitter)).toEqual([]);
    expect((await visitor.rpc("my_requests")).error?.code).toBe("42501");
  });

  test("AC4.4 a request brings the first name and badge, and nothing private, in any state", async () => {
    const id = await sent();
    const [request] = await mine(dana);
    expect(Object.keys(request).sort()).toEqual([
      "area", "badge_color", "badge_shape", "cancelled_before_answer", "cancelled_by_me", "cancelled_new",
      "ends_at", "first_name", "id", "note", "sitter_id", "starts_at", "state",
    ]);
    expect(request).toMatchObject({ first_name: "Noa", badge_shape: "heart", badge_color: "green", area: "holon", state: "pending" });
    await must(decline(sitter, id));
    await must(cancel(dana, await sent()));
    await newRequest(dana, sitter, at(-1, 17), at(-1, 20));
    await newRequest(dana, sitter, at(9, 17), at(9, 20));
    await must(accept(sitter, await sent()));
    const all = await mine(dana);
    expect(all.map(({ state }) => state).sort()).toEqual(["accepted", "cancelled", "declined", "expired", "unavailable"]);
    expect(JSON.stringify(all)).not.toMatch(/Invented|0500000071|2000-01-01/);
  });

  test("AC4.7 a pending request whose start time has passed is expired", async () => {
    await newRequest(dana, sitter, at(-1, 17), at(-1, 20));
    expect((await mine(dana))[0].state).toBe("expired");
  });

  test("AC4.13 a request whose free hours were deleted is no longer available", async () => {
    await sent();
    const [hours] = (await must(sitter.client.from("availability").select("id")))!;
    await must(sitter.client.rpc("delete_free_hours", { hours_id: hours.id }));
    expect((await mine(dana))[0].state).toBe("unavailable");
  });

  test("AC4.10 a request is locked by an overlapping booking, and released when it is cancelled", async () => {
    await sent();
    await must(send(gil, { start: "22:00", end: "23:30" }));
    const [booking] = await mine(gil);
    await must(accept(sitter, booking.id));
    expect((await mine(dana))[0].state).toBe("unavailable");
    expect((await mine(gil))[0].state).toBe("accepted");
    await must(sitter.client.rpc("cancel_booking", { request_id: booking.id }));
    expect((await mine(dana))[0].state).toBe("pending");
    expect((await mine(gil))[0]).toMatchObject({ state: "cancelled", cancelled_by_me: false, cancelled_before_answer: false });
  });

  test("AC4.14 it says who cancelled, and whether it was before an answer", async () => {
    await must(cancel(dana, await sent()));
    expect((await mine(dana))[0]).toMatchObject({ state: "cancelled", cancelled_by_me: true, cancelled_before_answer: true });
    const booked = await sent();
    await must(accept(sitter, booked));
    await must(dana.client.rpc("cancel_booking", { request_id: booked }));
    expect((await mine(dana))[0]).toMatchObject({ state: "cancelled", cancelled_by_me: true, cancelled_before_answer: false });
  });
});
