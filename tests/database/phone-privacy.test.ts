import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { admin, at, makeFree, must, newRequest, type Person, signIn, visitor } from "./people";

let parent: Person;
let sitter: Person;
let stranger: Person;

beforeAll(async () => {
  parent = await signIn("Dana", "parent", "0500000001", "Of-the-parent");
  sitter = await signIn("Noa", "babysitter", "0500000002", "Of-the-sitter");
  stranger = await signIn("Gil", "parent", "0500000003", "Of-the-stranger");
  // Free hours that cover every request of these tests, since accepting checks them (AC4.13).
  for (const person of [sitter]) await makeFree(person, at(-3, 0), at(40, 0));
});

beforeEach(async () => {
  await must(admin.from("requests").delete().in("sitter_id", [sitter.id]));
});

/**
 * The phones a person can read from the contacts table, not only those that a screen asks for.
 * Also checks that no last name is readable without its phone.
 */
async function phonesSeenBy(person: Person): Promise<string[]> {
  const rows = await must(person.client.from("contacts").select("*"));
  const everything = JSON.stringify([
    rows,
    await must(person.client.from("profiles").select("*")),
    await must(person.client.from("requests").select("*")),
  ]);
  const phones = rows!.map((row) => row.phone).sort();
  const lastNames = { "Of-the-parent": parent, "Of-the-sitter": sitter, "Of-the-stranger": stranger };
  for (const [lastName, owner] of Object.entries(lastNames)) {
    expect(everything.includes(lastName), lastName).toBe(phones.includes(owner.phone));
  }
  return phones;
}

describe("AC4.4 phones stay hidden until the request is accepted", () => {
  test("AC4.4 without a request, each person reads only their own phone", async () => {
    expect(await phonesSeenBy(parent)).toEqual([parent.phone]);
    expect(await phonesSeenBy(sitter)).toEqual([sitter.phone]);
  });

  test("AC4.4 while the request is pending, neither side reads the other's phone", async () => {
    await newRequest(parent, sitter, at(3, 18), at(3, 21));
    expect(await phonesSeenBy(parent)).toEqual([parent.phone]);
    expect(await phonesSeenBy(sitter)).toEqual([sitter.phone]);
  });

  test("AC4.4 after acceptance both sides read the phone and the last name", async () => {
    const id = await newRequest(parent, sitter, at(3, 18), at(3, 21));
    await must(sitter.client.rpc("accept_request", { request_id: id }));
    expect(await phonesSeenBy(parent)).toEqual([parent.phone, sitter.phone]);
    expect(await phonesSeenBy(sitter)).toEqual([parent.phone, sitter.phone]);
    for (const [reader, other, last_name] of [[parent, sitter, "Of-the-sitter"], [sitter, parent, "Of-the-parent"]] as const) {
      const seen = await must(reader.client.from("contacts").select("last_name").eq("user_id", other.id).single());
      expect(seen).toEqual({ last_name });
    }
  });

  test("AC4.4 after a decline, neither side reads the other's phone", async () => {
    const id = await newRequest(parent, sitter, at(3, 18), at(3, 21));
    await must(sitter.client.rpc("decline_request", { request_id: id }));
    expect(await phonesSeenBy(parent)).toEqual([parent.phone]);
    expect(await phonesSeenBy(sitter)).toEqual([sitter.phone]);
  });

  test("AC4.4 another parent reads nothing from an accepted booking", async () => {
    const id = await newRequest(parent, sitter, at(3, 18), at(3, 21));
    await must(sitter.client.rpc("accept_request", { request_id: id }));
    expect(await phonesSeenBy(stranger)).toEqual([stranger.phone]);
  });

  test("AC4.4 a visitor who did not sign in reads nothing", async () => {
    for (const table of ["contacts", "profiles", "requests"]) {
      const { data, error } = await visitor.from(table).select("*");
      expect(data ?? [], table).toEqual([]);
      expect(error, table).not.toBeNull();
    }
  });

  test("AC4.4 a parent cannot open the phone by changing or writing a request", async () => {
    const id = await newRequest(parent, sitter, at(3, 18), at(3, 21));
    const changed = await parent.client.from("requests").update({ status: "accepted" }).eq("id", id);
    expect(changed.error).not.toBeNull();
    const added = await parent.client.from("requests").insert({
      parent_id: parent.id,
      sitter_id: sitter.id,
      area: "holon",
      starts_at: at(4, 18),
      ends_at: at(4, 21),
      status: "accepted",
    });
    expect(added.error).not.toBeNull();
    const accepted = await parent.client.rpc("accept_request", { request_id: id });
    expect(accepted.error?.message).toBe("request_not_found");
    expect(await phonesSeenBy(parent)).toEqual([parent.phone]);
  });
});

test("AC4.8 users read only their own profile", async () => {
  await newRequest(parent, sitter, at(3, 18), at(3, 21));
  for (const person of [parent, sitter, stranger]) {
    const rows = await must(person.client.from("profiles").select("user_id"));
    expect(rows).toEqual([{ user_id: person.id }]);
  }
});

describe("AC4.12 the phone follows the booking", () => {
  test("AC4.12 cancelling hides the phone again", async () => {
    const id = await newRequest(parent, sitter, at(3, 18), at(3, 21));
    await must(sitter.client.rpc("accept_request", { request_id: id }));
    await must(parent.client.rpc("cancel_booking", { request_id: id }));
    expect(await phonesSeenBy(parent)).toEqual([parent.phone]);
    expect(await phonesSeenBy(sitter)).toEqual([sitter.phone]);
  });

  test("AC4.12 another accepted booking between the same people still shows it", async () => {
    const first = await newRequest(parent, sitter, at(3, 18), at(3, 21));
    const second = await newRequest(parent, sitter, at(4, 18), at(4, 21));
    await must(sitter.client.rpc("accept_request", { request_id: first }));
    await must(sitter.client.rpc("accept_request", { request_id: second }));
    await must(sitter.client.rpc("cancel_booking", { request_id: first }));
    expect(await phonesSeenBy(parent)).toEqual([parent.phone, sitter.phone]);
  });
});
