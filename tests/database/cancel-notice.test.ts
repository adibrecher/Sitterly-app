import { beforeEach, describe, expect, test } from "vitest";
import { addHours, admin, at, day, must, newRequest, newSitter, type Person, signIn, statusOf, visitor } from "./people";

let dana: Person;
let gil: Person;
let sitter: Person;

// New people for each test, so that each count starts from nothing. The babysitter is free on the third
// day from 18:00 to 23:30.
beforeEach(async () => {
  dana = await signIn("Dana", "parent", "0500000071");
  gil = await signIn("Gil", "parent", "0500000072");
  sitter = await newSitter("Noa");
  await must(addHours(sitter, day(3), "18:00", "23:30"));
});

type Client = { client: Person["client"] };
type Row = { id: string; state: string; cancelled_new: boolean; cancelled_by_me: boolean };

const cancelBooking = (person: Client, id: string) => person.client.rpc("cancel_booking", { request_id: id });
const unseen = async (person: Client) => (await must(person.client.rpc("unseen_cancellations"))) as number;
const see = (person: Client, ids: string[]) => person.client.rpc("see_cancellations", { request_ids: ids });
const hide = (person: Client, id: string) => person.client.rpc("hide_request", { request_id: id });

/** This test's requests in the parent's list. */
async function mine(person: Person = dana): Promise<Row[]> {
  return ((await must(person.client.rpc("my_requests"))) as (Row & { sitter_id: string })[]).filter(
    (row) => row.sitter_id === sitter.id,
  );
}
const received = async () => (await must(sitter.client.rpc("requests_received"))) as Row[];

/** Sends a request from 20:00 to 23:00 on the third day and returns its id. */
async function sent(parent: Person = dana, start = "20:00", end = "23:00"): Promise<string> {
  await must(parent.client.rpc("send_request", {
    to_sitter: sitter.id, in_city: "holon", on_day: day(3), start_time: start, end_time: end, new_note: null,
  }));
  const rows = (await must(admin.from("requests").select("id").eq("parent_id", parent.id).eq("sitter_id", sitter.id).order("created_at", { ascending: false })))!;
  return rows[0].id;
}

/** An accepted booking. */
async function booked(parent: Person = dana, start = "20:00", end = "23:00"): Promise<string> {
  const id = await sent(parent, start, end);
  await must(sitter.client.rpc("accept_request", { request_id: id }));
  return id;
}

describe("AC4.9 either side cancels an accepted booking before it starts", () => {
  test("AC4.9 the parent cancels, and it is cancelled at once by her", async () => {
    const id = await booked();
    await must(cancelBooking(dana, id));
    expect(await statusOf(id)).toBe("cancelled");
    expect((await mine())[0]).toMatchObject({ id, state: "cancelled", cancelled_by_me: true });
    expect((await received())[0]).toMatchObject({ id, state: "cancelled", cancelled_by_me: false });
  });

  test("AC4.9 the babysitter cancels, and the parent sees it cancelled by her", async () => {
    const id = await booked();
    await must(cancelBooking(sitter, id));
    expect((await mine())[0]).toMatchObject({ id, state: "cancelled", cancelled_by_me: false });
  });

  test("AC4.9 nobody else can cancel it, a visitor neither, and it cannot be cancelled twice", async () => {
    const id = await booked();
    expect((await cancelBooking(gil, id)).error?.message).toBe("request_not_found");
    expect((await visitor.rpc("cancel_booking", { request_id: id })).error?.code).toBe("42501");
    await must(cancelBooking(dana, id));
    expect((await cancelBooking(sitter, id)).error?.message).toBe("booking_not_accepted");
  });

  test("AC4.9 a booking that has started cannot be cancelled", async () => {
    const id = await newRequest(dana, sitter, at(0, 0), at(1, 0));
    await must(admin.from("requests").update({ status: "accepted" }).eq("id", id));
    expect((await cancelBooking(dana, id)).error?.message).toBe("booking_already_started");
    expect(await statusOf(id)).toBe("accepted");
  });

  test("AC4.10 after it is cancelled, a request it locked can be accepted", async () => {
    const locked = await sent(gil, "21:00", "22:00");
    const id = await booked();
    expect((await received()).find((row) => row.id === locked)?.state).toBe("booked");
    await must(cancelBooking(dana, id));
    expect((await received()).find((row) => row.id === locked)?.state).toBe("pending");
    await must(sitter.client.rpc("accept_request", { request_id: locked }));
  });
});

describe("AC4.11 the other side sees a mark and a dot until the list shows the cancellation", () => {
  test("AC4.11 the babysitter sees it as new, and the parent who cancelled does not", async () => {
    const id = await booked();
    await must(cancelBooking(dana, id));
    expect((await received())[0]).toMatchObject({ id, cancelled_new: true });
    expect(await unseen(sitter)).toBe(1);
    expect((await mine())[0]).toMatchObject({ id, cancelled_new: false });
    expect(await unseen(dana)).toBe(0);
  });

  test("AC4.11 the parent sees it as new when the babysitter cancels", async () => {
    const id = await booked();
    await must(cancelBooking(sitter, id));
    expect((await mine())[0]).toMatchObject({ id, cancelled_new: true });
    expect(await unseen(dana)).toBe(1);
    expect(await unseen(sitter)).toBe(0);
  });

  test("AC4.11 once the list has shown it, it is not new and is not counted", async () => {
    const first = await booked();
    const second = await booked(gil, "18:00", "20:00");
    await must(cancelBooking(dana, first));
    await must(cancelBooking(gil, second));
    expect(await unseen(sitter)).toBe(2);
    await must(see(sitter, [first]));
    expect(await unseen(sitter)).toBe(1);
    const rows = Object.fromEntries((await received()).map(({ id, cancelled_new }) => [id, cancelled_new]));
    expect(rows).toEqual({ [first]: false, [second]: true });
  });

  test("AC4.11 the side that cancelled cannot mark it seen for the other side, nor can anyone else", async () => {
    const id = await booked();
    await must(cancelBooking(dana, id));
    await must(see(dana, [id]));
    await must(see(gil, [id]));
    expect(await unseen(sitter)).toBe(1);
    expect((await visitor.rpc("see_cancellations", { request_ids: [id] })).error?.code).toBe("42501");
    expect((await visitor.rpc("unseen_cancellations")).error?.code).toBe("42501");
  });

  test("AC4.11 the side that cancelled deleting it from its list does not take the mark away", async () => {
    const id = await booked();
    await must(cancelBooking(dana, id));
    await must(hide(dana, id));
    expect(await unseen(sitter)).toBe(1);
    expect((await received())[0]).toMatchObject({ id, cancelled_new: true });
  });

  test("AC4.11 a booking the other side deleted from its own list is not counted", async () => {
    const id = await booked();
    await must(cancelBooking(dana, id));
    await must(hide(sitter, id));
    expect(await unseen(sitter)).toBe(0);
  });

  test("AC4.11 AC4.14 a request cancelled while waiting, or one that could not be answered, gives no mark", async () => {
    const waiting = await sent();
    await must(dana.client.rpc("cancel_request", { request_id: waiting }));
    const locked = await sent(dana, "21:00", "22:00");
    await booked(gil);
    await must(sitter.client.rpc("cancel_request", { request_id: locked }));
    expect((await received()).every(({ cancelled_new }) => !cancelled_new)).toBe(true);
    expect((await mine()).every(({ cancelled_new }) => !cancelled_new)).toBe(true);
    expect(await unseen(sitter)).toBe(0);
    expect(await unseen(dana)).toBe(0);
    expect(await unseen(gil)).toBe(0);
  });

  test("AC4.11 nothing about the mark can be written directly", async () => {
    const id = await booked();
    await must(cancelBooking(dana, id));
    await sitter.client.from("requests").update({ cancel_seen: true }).eq("id", id);
    expect(await unseen(sitter)).toBe(1);
  });
});
