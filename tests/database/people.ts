import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { inject } from "vitest";

const { url, publicKey, secretKey } = inject("database");
const options = { auth: { persistSession: false, autoRefreshToken: false } };

/** Skips the access rules. Used only to prepare data and to look at the real result. */
export const admin = createClient(url, secretKey, options);

/** Someone who did not sign in. */
export const visitor = createClient(url, publicKey, options);

export type Person = { id: string; phone: string; client: SupabaseClient };

/** Creates an invented user with the details of sign-up, and signs in the way the app does, with the public key. */
export async function signIn(
  name: string,
  role: "parent" | "babysitter",
  phone: string,
  lastName: string | null = null,
): Promise<Person> {
  const email = `${role}-${crypto.randomUUID()}@example.com`;
  const password = crypto.randomUUID();
  const user_metadata = { role, first_name: name, phone, adult: true, last_name: lastName, birth_date: null as string | null };
  if (role === "babysitter") user_metadata.birth_date = "2000-01-01";
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata });
  if (error) throw error;
  const id = data.user.id;

  const client = createClient(url, publicKey, options);
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  return { id, phone, client };
}

/** Fails loudly when preparing data goes wrong, so that a test cannot pass by accident. */
export async function must<T>(call: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await call;
  if (error) throw error;
  return data;
}

/** An hour on an invented evening, a number of days from now. A negative number is in the past. */
export function at(days: number, hour: number): string {
  const time = new Date();
  time.setUTCDate(time.getUTCDate() + days);
  time.setUTCHours(hour, 0, 0, 0);
  return time.toISOString();
}

export async function newRequest(parent: Person, sitter: Person, starts_at: string, ends_at: string): Promise<string> {
  const row = await must(
    admin
      .from("requests")
      .insert({ parent_id: parent.id, sitter_id: sitter.id, area: "holon", starts_at, ends_at })
      .select("id")
      .single(),
  );
  return row!.id;
}

export async function statusOf(id: string): Promise<string> {
  const row = await must(admin.from("requests").select("status").eq("id", id).single());
  return row!.status;
}

/** A date in Israel, a number of days from today, as yyyy-mm-dd. */
export function day(days: number): string {
  const [y, m, d] = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Adds free hours the way the app does. */
export const addHours = (person: Person, on: string, start: string, end: string) =>
  person.client.rpc("add_free_hours", { on_day: on, start_time: start, end_time: end });

type Profile = { cities?: string[]; rate?: number; neighborhoods?: { city: string; name: string }[] };

/** A babysitter with a complete profile, in Holon unless the test says otherwise. */
export async function newSitter(name: string, { cities = ["holon"], rate = 50, neighborhoods = [] }: Profile = {}) {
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

/**
 * Makes sure that free hours cover the given time, joining any free hours that overlap it, so that a
 * request made with `newRequest` can be accepted (AC4.13).
 */
export async function makeFree(sitter: Person, starts_at: string, ends_at: string) {
  const overlapping = (await must(
    admin.from("availability").select("id, starts_at, ends_at").eq("sitter_id", sitter.id).lte("starts_at", ends_at).gte("ends_at", starts_at),
  ))!;
  const times = [starts_at, ends_at, ...overlapping.flatMap((row) => [row.starts_at, row.ends_at])].map(Date.parse);
  if (overlapping.length > 0) await must(admin.from("availability").delete().in("id", overlapping.map(({ id }) => id)));
  await must(
    admin.from("availability").insert({
      sitter_id: sitter.id,
      starts_at: new Date(Math.min(...times)).toISOString(),
      ends_at: new Date(Math.max(...times)).toISOString(),
    }),
  );
}
