import { expect, type Page, type TestInfo } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

/** An invented email that no earlier run used. */
export function newEmail(name: string, info: TestInfo) {
  return `${name}-${info.project.name}-${crypto.randomUUID()}@example.com`;
}

export async function fillParent(page: Page, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("הורה", { exact: true }).check();
  await page.getByLabel("שם פרטי").fill("Dana");
  await page.getByLabel("טלפון נייד").fill("0500000001");
  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByLabel("מלאו לי 18").check();
}

export async function fillBabysitter(page: Page, email: string, born: { day: string; month: string; year: string }) {
  await page.goto("/sign-up");
  await page.getByLabel("בייביסיטר", { exact: true }).check();
  await page.getByLabel("שם פרטי").fill("Noa");
  await page.getByLabel("שם משפחה").fill("Invented");
  await page.getByLabel("יום").selectOption(born.day);
  await page.getByLabel("חודש").selectOption(born.month);
  await page.getByLabel("שנה").selectOption(born.year);
  await page.getByLabel("טלפון נייד").fill("0500000002");
  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByLabel("מלאו לי 18").check();
}

/** Presses the button of the sign-up form. */
export const send = (page: Page) => page.getByRole("button", { name: "יצירת חשבון" }).click();

/** Signs up with valid details, which also need a confirmation (AC1.5). */
export async function create(page: Page) {
  await send(page);
  await page.getByRole("dialog").getByRole("button", { name: "כן, ליצור חשבון" }).click();
}

/** Signs up a new parent, who lands on the search screen. */
export async function newParent(page: Page, info: TestInfo) {
  await fillParent(page, newEmail("dana", info));
  await create(page);
  await expect(page).toHaveURL("/search");
}

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
const months = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
/** The month after this one, from 0, so that all its days are still ahead. */
export const nextMonth = () => Number(today().slice(5, 7)) % 12;
export const monthName = (month: number) => months[month % 12];

/** A day of next month, as yyyy-mm-dd. */
export function nextMonthDay(day: number) {
  const [year, month] = today().split("-").map(Number);
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}

export const field = (page: Page, name: string) => page.getByRole("combobox", { name });

export async function pick(page: Page, name: string, option: string | RegExp) {
  await field(page, name).click();
  await page.getByRole("listbox", { name }).getByRole("option", { name: option, exact: true }).click();
}

/** Chooses a day of next month, the tenth unless the test says otherwise. */
export async function pickTimes(page: Page, start: string, end: string, day = 10) {
  await pick(page, "חודש", monthName(nextMonth()));
  await pick(page, "יום", new RegExp(` ${day}\\.${nextMonth() + 1}$`));
  await pick(page, "משעה", start);
  await pick(page, "עד שעה", end);
}

/** An invented babysitter with a full profile, free on a day of next month from 18:00 to 23:30. */
export async function freeSitter(
  info: TestInfo,
  details: { name: string; lastName?: string; rate: number; neighborhood?: string; day?: number; email?: string },
) {
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const must = async (call: PromiseLike<{ error: unknown }>) => {
    const { error } = await call;
    if (error) throw error;
  };
  const data = {
    role: "babysitter", first_name: details.name, phone: "0500000003", adult: true,
    last_name: details.lastName ?? "Hidden-name", birth_date: "2001-02-03",
  };
  const email = details.email ?? newEmail(crypto.randomUUID(), info);
  await must(client.auth.signUp({ email, password: "eight-ch", options: { data } }));
  await must(
    client.rpc("save_sitter_profile", {
      new_experience_years: 3,
      new_description: "סטודנטית לחינוך.\nאוהבת לקרוא סיפורים.",
      new_hourly_rate: details.rate,
      new_cities: ["holon", "bat_yam"],
      new_neighborhoods: details.neighborhood ? [{ city: "holon", name: details.neighborhood }] : [],
      new_badge_shape: "cloud",
      new_badge_color: "blue",
    }),
  );
  await must(
    client.rpc("add_free_hours", { on_day: nextMonthDay(details.day ?? 10), start_time: "18:00", end_time: "23:30" }),
  );
  return client;
}

/** A first name that no other test uses, because all of them use the same database. */
export const unique = (name: string) => name + Array.from({ length: 5 }, () => "אבגדהוזחטיכלמנס"[Math.floor(Math.random() * 15)]).join("");
