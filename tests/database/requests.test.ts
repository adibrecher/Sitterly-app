import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { admin, at, makeFree, must, newRequest, type Person, signIn, statusOf } from "./people";

let dana: Person;
let gil: Person;
let sitter: Person;
let otherSitter: Person;

beforeAll(async () => {
  dana = await signIn("Dana", "parent", "0500000011");
  gil = await signIn("Gil", "parent", "0500000012");
  sitter = await signIn("Noa", "babysitter", "0500000013", "Invented");
  otherSitter = await signIn("Tal", "babysitter", "0500000014", "Invented");
  // Free hours that cover every request of these tests, since accepting checks them (AC4.13).
  for (const person of [sitter, otherSitter]) await makeFree(person, at(-3, 0), at(40, 0));
});

beforeEach(async () => {
  await must(admin.from("requests").delete().in("sitter_id", [sitter.id, otherSitter.id]));
});

const accept = (person: Person, id: string) => person.client.rpc("accept_request", { request_id: id });
const decline = (person: Person, id: string) => person.client.rpc("decline_request", { request_id: id });
const cancel = (person: Person, id: string) => person.client.rpc("cancel_booking", { request_id: id });

describe("AC4.6 no double booking", () => {
  test("AC4.6 two overlapping requests accepted at the same moment: only one succeeds", async () => {
    // Repeated, because one try could pass by luck.
    for (let day = 1; day <= 15; day++) {
      const first = await newRequest(dana, sitter, at(day, 17), at(day, 20));
      const second = await newRequest(gil, sitter, at(day, 19), at(day, 22));
      const answers = await Promise.all([accept(sitter, first), accept(sitter, second)]);
      const errors = answers.map((answer) => answer.error?.message ?? "accepted").sort();
      expect(errors).toEqual(["accepted", "hours_already_booked"]);
      expect([await statusOf(first), await statusOf(second)].sort()).toEqual(["accepted", "pending"]);
    }
  });

  test("AC4.6 the rule holds even for a direct write that skips the app and the access rules", async () => {
    const first = await newRequest(dana, sitter, at(3, 17), at(3, 20));
    const second = await newRequest(gil, sitter, at(3, 19), at(3, 22));
    const both = await admin.from("requests").update({ status: "accepted" }).in("id", [first, second]);
    expect(both.error?.code).toBe("23P01");
    expect([await statusOf(first), await statusOf(second)]).toEqual(["pending", "pending"]);
  });

  test("AC4.6 bookings that only touch, or belong to different babysitters, are both accepted", async () => {
    const first = await newRequest(dana, sitter, at(3, 17), at(3, 20));
    const next = await newRequest(gil, sitter, at(3, 20), at(3, 22));
    const elsewhere = await newRequest(gil, otherSitter, at(3, 17), at(3, 20));
    await must(accept(sitter, first));
    await must(accept(sitter, next));
    await must(accept(otherSitter, elsewhere));
  });
});

describe("AC4.3 only the babysitter who was asked answers, and only once", () => {
  test("AC4.3 nobody else can accept or decline", async () => {
    const id = await newRequest(dana, sitter, at(3, 17), at(3, 20));
    for (const person of [dana, gil, otherSitter]) {
      expect((await accept(person, id)).error?.message).toBe("request_not_found");
      expect((await decline(person, id)).error?.message).toBe("request_not_found");
    }
    expect(await statusOf(id)).toBe("pending");
  });

  test("AC4.3 an answer cannot be changed", async () => {
    const declined = await newRequest(dana, sitter, at(3, 17), at(3, 20));
    await must(decline(sitter, declined));
    expect((await accept(sitter, declined)).error?.message).toBe("request_already_answered");
    const accepted = await newRequest(dana, sitter, at(4, 17), at(4, 20));
    await must(accept(sitter, accepted));
    expect((await decline(sitter, accepted)).error?.message).toBe("request_already_answered");
    expect([await statusOf(declined), await statusOf(accepted)]).toEqual(["declined", "accepted"]);
  });
});

test("AC4.7 a request whose start time has passed cannot be accepted or declined", async () => {
  const id = await newRequest(dana, sitter, at(-1, 17), at(-1, 20));
  expect((await accept(sitter, id)).error?.message).toBe("request_expired");
  expect((await decline(sitter, id)).error?.message).toBe("request_expired");
  expect(await statusOf(id)).toBe("pending");
});

test("AC4.8 users see only their own requests", async () => {
  const id = await newRequest(dana, sitter, at(3, 17), at(3, 20));
  const seenBy = async (person: Person) =>
    (await must(person.client.from("requests").select("id")))!.map((row) => row.id);
  expect(await seenBy(dana)).toEqual([id]);
  expect(await seenBy(sitter)).toEqual([id]);
  expect(await seenBy(gil)).toEqual([]);
  expect(await seenBy(otherSitter)).toEqual([]);
});

describe("AC4.9 cancelling a booking", () => {
  test("AC4.9 either side can cancel, and it is recorded who did", async () => {
    for (const [day, person] of [[3, dana], [4, sitter]] as const) {
      const id = await newRequest(dana, sitter, at(day, 17), at(day, 20));
      await must(accept(sitter, id));
      await must(cancel(person, id));
      const row = await must(admin.from("requests").select("status, cancelled_by").eq("id", id).single());
      expect(row).toEqual({ status: "cancelled", cancelled_by: person.id });
    }
  });

  test("AC4.9 nobody else can cancel, and a cancelled booking cannot be restored", async () => {
    const id = await newRequest(dana, sitter, at(3, 17), at(3, 20));
    expect((await cancel(dana, id)).error?.message).toBe("booking_not_accepted");
    await must(accept(sitter, id));
    expect((await cancel(gil, id)).error?.message).toBe("request_not_found");
    await must(cancel(dana, id));
    expect((await accept(sitter, id)).error?.message).toBe("request_already_answered");
    expect(await statusOf(id)).toBe("cancelled");
  });

  test("AC4.9 a booking that has started cannot be cancelled", async () => {
    const id = await newRequest(dana, sitter, at(-1, 17), at(-1, 20));
    await must(admin.from("requests").update({ status: "accepted" }).eq("id", id));
    expect((await cancel(dana, id)).error?.message).toBe("booking_already_started");
  });
});

test("AC4.10 after a cancellation, a request that was locked by it can be accepted", async () => {
  const first = await newRequest(dana, sitter, at(3, 17), at(3, 20));
  const locked = await newRequest(gil, sitter, at(3, 19), at(3, 22));
  await must(accept(sitter, first));
  expect((await accept(sitter, locked)).error?.message).toBe("hours_already_booked");
  await must(cancel(dana, first));
  await must(accept(sitter, locked));
});

test("AC4.10 cancelling one booking while accepting an overlapping request gives a clear answer", async () => {
  // Repeated, because the two actions must meet at the right moment.
  for (let day = 1; day <= 25; day++) {
    const booked = await newRequest(dana, sitter, at(day, 17), at(day, 20));
    const locked = await newRequest(gil, sitter, at(day, 19), at(day, 22));
    await must(accept(sitter, booked));
    const [cancelled, accepted] = await Promise.all([cancel(sitter, booked), accept(sitter, locked)]);
    expect(cancelled.error).toBeNull();
    expect([undefined, "hours_already_booked"]).toContain(accepted.error?.message);
  }
});

test("AC4.3 nobody can change or delete anything directly, not even their own", async () => {
  const id = await newRequest(dana, sitter, at(3, 17), at(3, 20));
  for (const person of [dana, sitter]) {
    const { client } = person;
    const attempts = [
      client.from("requests").update({ status: "accepted" }).eq("id", id),
      client.from("requests").update({ starts_at: at(3, 18) }).eq("id", id),
      client.from("requests").delete().eq("id", id),
      client.from("profiles").update({ role: "babysitter" }).eq("user_id", person.id),
      client.from("profiles").delete().eq("user_id", person.id),
      client.from("contacts").update({ phone: "0500000099" }).eq("user_id", person.id),
      client.from("contacts").delete().eq("user_id", person.id),
    ];
    // 42501 means: no permission.
    for (const attempt of attempts) expect((await attempt).error?.code).toBe("42501");
  }
  expect(await statusOf(id)).toBe("pending");
});
