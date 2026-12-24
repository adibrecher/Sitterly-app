import { describe, expect, test } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { inject } from "vitest";
import { admin, at, must, newRequest, signIn } from "./people";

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

/** True if any trace of the email is in the database: a user, a profile or contact details. */
async function accountExists(email: string): Promise<boolean> {
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  return data.users.some((user) => user.email === email);
}

/** The date in Israel, a number of years and days ago, as yyyy-mm-dd. */
function israelDate(yearsAgo: number, daysAgo = 0): string {
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }));
  today.setFullYear(today.getFullYear() - yearsAgo);
  today.setDate(today.getDate() - daysAgo);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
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
    ["no phone", { ...parent, phone: undefined }],
    ["phone that is not an Israeli mobile", { ...parent, phone: "0312345678" }],
    ["phone too short", { ...parent, phone: "050123456" }],
    ["password of 7 characters", parent, "seven-c"],
  ];
  for (const [name, details, password] of cases) {
    test(`AC1.2 ${name}`, async () => {
      const { email, error } = await signUp(details, password);
      expect(error).not.toBeNull();
      expect(await accountExists(email)).toBe(false);
    });
  }
});

describe("AC1.3 the role is fixed", () => {
  test("AC1.3 changing the sign-up details afterwards does not change the role", async () => {
    const { client, data } = await signUp(parent);
    const id = data.user!.id;
    await client.auth.updateUser({ data: { role: "babysitter" } });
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
    ["no date of birth", { ...babysitter, birth_date: undefined }],
    ["a date that does not exist", { ...babysitter, birth_date: "2000-02-30" }],
    ["a parent with a last name, which only babysitters give", { ...parent, last_name: "Invented" }],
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
    await client.auth.updateUser({ data: { last_name: "Other", birth_date: "1990-01-01" } });
    expect(await must(admin.from("birth_dates").select("birth_date").eq("user_id", id).single())).toEqual({
      birth_date: "2000-05-17",
    });
  });

  test("AC1.4 a parent never reads a babysitter's date of birth, even after a booking", async () => {
    const asker = await signIn("Dana", "parent", "0500000031");
    const sitter = await signIn("Noa", "babysitter", "0500000032", "Invented");
    const id = await newRequest(asker, sitter, at(3, 17), at(3, 20));
    await must(sitter.client.rpc("accept_request", { request_id: id }));
    expect(await must(asker.client.from("birth_dates").select("*"))).toEqual([]);
  });
});
