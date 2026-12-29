import { describe, expect, test } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { inject } from "vitest";
import { admin, at, makeFree, must, newRequest, signIn } from "./people";

const { url, publicKey } = inject("database");
const options = { auth: { persistSession: false, autoRefreshToken: false } };

type Details = Record<string, unknown>;

const parent: Details = { role: "parent", first_name: "Dana", phone: "0501234567", adult: true };
const babysitter: Details = {
  role: "babysitter",
  first_name: "Noa",
  phone: "0521234567",
  adult: true,
  last_name: "Invented",
  birth_date: "2000-05-17",
};

/** Signs up the way the app does: the public key, an email, a password and the details. */
async function signUp(details: Details, password = "eight-ch") {
  const client = createClient(url, publicKey, options);
  const email = `test-${crypto.randomUUID()}@example.com`;
  const answer = await client.auth.signUp({ email, password, options: { data: details } });
  return { client, email, ...answer };
}

/** True if a user with this email exists. Profiles and contact details cannot exist without one. */
async function accountExists(email: string): Promise<boolean> {
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  return data.users.some((user) => user.email === email);
}

/**
 * The date in Israel, a number of years and days ago, as yyyy-mm-dd.
 * Like the database, 29 February minus a number of years is 28 February.
 */
function israelDate(yearsAgo: number, daysAgo = 0): string {
  const [year, month, day] = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).split("-").map(Number);
  const lastDay = new Date(Date.UTC(year - yearsAgo, month, 0)).getUTCDate();
  const date = new Date(Date.UTC(year - yearsAgo, month - 1, Math.min(day, lastDay) - daysAgo));
  return date.toISOString().slice(0, 10);
}

describe("AC1.1 a valid sign-up creates the account", () => {
  test("AC1.1 a parent gets a profile and contact details, and no date of birth", async () => {
    const { client, data, error } = await signUp(parent);
    expect(error).toBeNull();
    const id = data.user!.id;
    expect(data.session).not.toBeNull();
    expect(await must(client.from("profiles").select("role, first_name").eq("user_id", id).single())).toEqual({
      role: "parent",
      first_name: "Dana",
    });
    expect(await must(client.from("contacts").select("phone, last_name").eq("user_id", id).single())).toEqual({
      phone: "0501234567",
      last_name: null,
    });
    expect(await must(admin.from("birth_dates").select("*").eq("user_id", id))).toEqual([]);
  });

  test("AC1.1 names in other alphabets are accepted", async () => {
    for (const first_name of ["José", "Мария", "سارة", "א"]) {
      const { client, data, error } = await signUp({ ...parent, first_name });
      expect(error, first_name).toBeNull();
      expect(await must(client.from("profiles").select("first_name").eq("user_id", data.user!.id).single())).toEqual({ first_name });
    }
  });

  test("AC1.1 a name keeps the spaces and hyphens inside it, and loses blanks around it", async () => {
    const { client, data, error } = await signUp({ ...parent, first_name: "\tבת אל\n", last_name: "\u00A0בר-לב\u200F" });
    expect(error).toBeNull();
    const id = data.user!.id;
    expect(await must(client.from("profiles").select("first_name").eq("user_id", id).single())).toEqual({ first_name: "בת אל" });
    expect(await must(client.from("contacts").select("last_name").eq("user_id", id).single())).toEqual({ last_name: "בר-לב" });
  });

  test("AC1.1 names of 20 characters, the longest, are accepted", async () => {
    const name = "א".repeat(20);
    const { client, data, error } = await signUp({ ...babysitter, first_name: ` ${name} `, last_name: name });
    expect(error).toBeNull();
    const id = data.user!.id;
    expect(await must(client.from("profiles").select("first_name").eq("user_id", id).single())).toEqual({ first_name: name });
    expect(await must(client.from("contacts").select("last_name").eq("user_id", id).single())).toEqual({ last_name: name });
  });

  test("AC1.4 a parent may give a last name", async () => {
    const { client, data, error } = await signUp({ ...parent, last_name: " Invented " });
    expect(error).toBeNull();
    expect(await must(client.from("contacts").select("last_name").eq("user_id", data.user!.id).single())).toEqual({
      last_name: "Invented",
    });
  });

  test("AC1.1 a babysitter also gets her last name and date of birth", async () => {
    const { client, data, error } = await signUp(babysitter);
    expect(error).toBeNull();
    const id = data.user!.id;
    expect(await must(client.from("profiles").select("role").eq("user_id", id).single())).toEqual({ role: "babysitter" });
    expect(await must(client.from("contacts").select("last_name").eq("user_id", id).single())).toEqual({
      last_name: "Invented",
    });
    expect(await must(client.from("birth_dates").select("birth_date").eq("user_id", id).single())).toEqual({
      birth_date: "2000-05-17",
    });
  });
});

describe("AC1.2 a missing or invalid detail creates no account", () => {
  const cases: [string, Details, string?][] = [
    ["no 18+ box", { ...parent, adult: undefined }],
    ["18+ box not ticked", { ...parent, adult: false }],
    ["no role", { ...parent, role: undefined }],
    ["unknown role", { ...parent, role: "admin" }],
    ["empty first name", { ...parent, first_name: "  " }],
    ["first name of a tab and a new line", { ...parent, first_name: "\t\n" }],
    ["first name of a non-breaking space", { ...parent, first_name: "\u00A0" }],
    ["first name of invisible characters", { ...parent, first_name: "\u200B\u200F\uFEFF" }],
    ["first name of a blank Braille sign", { ...parent, first_name: "\u2800" }],
    ["first name of Hangul fillers", { ...parent, first_name: "\u115F\u1160\u3164\uFFA0" }],
    ["first name of other invisible signs", { ...parent, first_name: "\u034F\uFE0F\u206A\u{E0020}" }],
    ["first name without a letter", { ...parent, first_name: "12-3." }],
    ["first name of 21 characters", { ...parent, first_name: "א".repeat(21) }],
    ["babysitter's last name of 21 characters", { ...babysitter, last_name: "א".repeat(21) }],
    ["parent's last name of 21 characters", { ...parent, last_name: "א".repeat(21) }],
    ["first name that is not text", { ...parent, first_name: { a: 1 } }],
    ["no phone", { ...parent, phone: undefined }],
    ["phone that is not an Israeli mobile", { ...parent, phone: "0312345678" }],
    ["phone too short", { ...parent, phone: "050123456" }],
    ["password of 7 characters", parent, "seven-c"],
    ["password of 73 bytes", parent, "x".repeat(73)],
    ["password of 37 Hebrew letters", parent, "א".repeat(37)],
  ];
  for (const [name, details, password] of cases) {
    test(`AC1.2 ${name}`, async () => {
      const { email, error } = await signUp(details, password);
      expect(error).not.toBeNull();
      expect(await accountExists(email)).toBe(false);
    });
  }
});

test("AC1.2 an email in Hebrew letters creates no account, even by a direct call", async () => {
  const email = `דוד-${crypto.randomUUID()}@example.com`;
  const client = createClient(url, publicKey, options);
  const { error } = await client.auth.signUp({ email, password: "eight-ch", options: { data: parent } });
  expect(error).not.toBeNull();
  expect(await accountExists(email)).toBe(false);
});

describe("AC1.3 the role is fixed", () => {
  test("AC1.3 changing the sign-up details afterwards does not change the role", async () => {
    const { client, data } = await signUp(parent);
    const id = data.user!.id;
    expect((await client.auth.updateUser({ data: { role: "babysitter" } })).error).toBeNull();
    const role = await must(admin.from("profiles").select("role").eq("user_id", id).single());
    expect(role).toEqual({ role: "parent" });
  });

  test("AC1.3 a parent cannot answer requests, which only babysitters do", async () => {
    const asker = await signIn("Gil", "parent", "0500000021");
    const sitter = await signIn("Tal", "babysitter", "0500000022", "Invented");
    const id = await newRequest(asker, sitter, at(3, 17), at(3, 20));
    expect((await asker.client.rpc("accept_request", { request_id: id })).error?.message).toBe("request_not_found");
    expect((await asker.client.rpc("decline_request", { request_id: id })).error?.message).toBe("request_not_found");
  });
});

describe("AC1.4 a babysitter's last name and date of birth", () => {
  test("AC1.4 younger than 18 by one day: no account", async () => {
    const { email, error } = await signUp({ ...babysitter, birth_date: israelDate(18, -1) });
    expect(error).not.toBeNull();
    expect(await accountExists(email)).toBe(false);
  });

  test("AC1.4 18 today, in Israel: the account is created", async () => {
    const { error } = await signUp({ ...babysitter, birth_date: israelDate(18) });
    expect(error).toBeNull();
  });

  const missing: [string, Details][] = [
    ["no last name", { ...babysitter, last_name: undefined }],
    ["empty last name", { ...babysitter, last_name: " " }],
    ["last name of a new line", { ...babysitter, last_name: "\n" }],
    ["last name of an invisible character", { ...babysitter, last_name: "\u200B" }],
    ["a parent with a last name of a tab", { ...parent, last_name: "\t" }],
    ["last name of a Hangul filler", { ...babysitter, last_name: "\u115F" }],
    ["no date of birth", { ...babysitter, birth_date: undefined }],
    ["a date that does not exist", { ...babysitter, birth_date: "2000-02-30" }],
    ["a parent with an empty last name", { ...parent, last_name: " " }],
    ["a parent with a last name that is not text", { ...parent, last_name: 5 }],
    ["a parent with a date of birth", { ...parent, birth_date: "2000-05-17" }],
  ];
  for (const [name, details] of missing) {
    test(`AC1.4 ${name}: no account`, async () => {
      const { email, error } = await signUp(details);
      expect(error).not.toBeNull();
      expect(await accountExists(email)).toBe(false);
    });
  }

  test("AC1.4 neither detail can be changed after sign-up", async () => {
    const { client, data } = await signUp(babysitter);
    const id = data.user!.id;
    const lastName = await client.from("contacts").update({ last_name: "Other" }).eq("user_id", id);
    const birthDate = await client.from("birth_dates").update({ birth_date: "1990-01-01" }).eq("user_id", id);
    expect(lastName.error?.code).toBe("42501");
    expect(birthDate.error?.code).toBe("42501");
    expect((await client.auth.updateUser({ data: { last_name: "Other", birth_date: "1990-01-01" } })).error).toBeNull();
    expect(await must(admin.from("birth_dates").select("birth_date").eq("user_id", id).single())).toEqual({
      birth_date: "2000-05-17",
    });
    expect(await must(admin.from("contacts").select("last_name").eq("user_id", id).single())).toEqual({
      last_name: "Invented",
    });
  });

  test("AC1.4 a parent cannot change her last name, or add one later", async () => {
    for (const details of [{ ...parent, last_name: "Invented" }, parent]) {
      const { client, data } = await signUp(details);
      const id = data.user!.id;
      const before = await must(admin.from("contacts").select("last_name").eq("user_id", id).single());
      const update = await client.from("contacts").update({ last_name: "Other" }).eq("user_id", id);
      expect(update.error?.code).toBe("42501");
      expect((await client.auth.updateUser({ data: { last_name: "Other" } })).error).toBeNull();
      expect(await must(admin.from("contacts").select("last_name").eq("user_id", id).single())).toEqual(before);
    }
  });

  test("AC1.4 a parent never reads a babysitter's date of birth, even after a booking", async () => {
    const asker = await signIn("Dana", "parent", "0500000031");
    const sitter = await signIn("Noa", "babysitter", "0500000032", "Invented");
    const id = await newRequest(asker, sitter, at(3, 17), at(3, 20));
    await makeFree(sitter, at(3, 17), at(3, 20));
    await must(sitter.client.rpc("accept_request", { request_id: id }));
    expect(await must(asker.client.from("birth_dates").select("*"))).toEqual([]);
  });
});

test("AC1.4 the private details are not kept a second time with the user", async () => {
  const { data } = await signUp(babysitter);
  const { data: found, error } = await admin.auth.admin.getUserById(data.user!.id);
  if (error) throw error;
  for (const key of ["role", "first_name", "phone", "last_name", "birth_date", "adult"]) {
    expect(found.user.user_metadata, key).not.toHaveProperty(key);
  }
});

describe("AC1.3 only a parent asks, and only a babysitter is asked", () => {
  test("AC1.3 a request to a parent, or from a babysitter, is refused even by a direct write", async () => {
    const dana = await signIn("Dana", "parent", "0500000041");
    const gil = await signIn("Gil", "parent", "0500000042");
    const noa = await signIn("Noa", "babysitter", "0500000043", "Invented");
    const tal = await signIn("Tal", "babysitter", "0500000044", "Invented");
    for (const [asker, asked] of [[dana, gil], [noa, tal], [noa, dana]]) {
      const { error } = await admin
        .from("requests")
        .insert({ parent_id: asker.id, sitter_id: asked.id, area: "holon", starts_at: at(3, 17), ends_at: at(3, 20) });
      expect(error?.message).toBe("request_roles_invalid");
    }
  });
});
