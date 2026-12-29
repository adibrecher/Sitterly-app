import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { freeSitter, newEmail, nextMonthDay } from "./people";

async function must<T>(call: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await call;
  if (error) throw error;
  return data;
}

async function signIn(page: Page, email: string) {
  await page.context().clearCookies();
  await page.goto("/sign-in");
  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByRole("button", { name: "להתחברות" }).click();
  await expect(page).not.toHaveURL("/sign-in");
}

async function expectFits(page: Page, what: string) {
  const { content, screen } = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    screen: document.documentElement.clientWidth,
  }));
  expect(content, what).toBeLessThanOrEqual(screen);
}

test("AC5.1 an address that does not exist gives a Hebrew screen with a way back", async ({ page }) => {
  const answer = await page.goto("/no-such-screen");
  expect(answer?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("המסך לא נמצא");
  await expect(page).toHaveTitle("המסך לא נמצא | Sitterly");
  expect(await page.locator("body").innerText()).not.toMatch(/could not be found/i);
  await expectFits(page, "the missing screen");
  await page.getByRole("link", { name: "לדף הראשון" }).click();
  await expect(page).toHaveURL("/");
});

test("AC5.1 a very long name without spaces does not make any screen scroll sideways", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Only the phone width can show sideways scrolling.");
  const longName = "ש".repeat(40);
  const day = 26;
  const sitterEmail = newEmail("sitter", info);
  const sitter = await freeSitter(info, { name: longName, rate: 299, day, email: sitterEmail });
  const sitterId = (await sitter.auth.getUser()).data.user!.id;
  const parent = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const email = newEmail("parent", info);
  const data = { role: "parent", first_name: longName, last_name: longName, phone: "0500000062", adult: true };
  await must(parent.auth.signUp({ email, password: "eight-ch", options: { data } }));
  await must(parent.rpc("send_request", {
    to_sitter: sitterId, in_city: "holon", on_day: nextMonthDay(day), start_time: "20:00", end_time: "23:00", new_note: null,
  }));

  const query = new URLSearchParams({ city: "holon", month: String(Number(nextMonthDay(day).slice(5, 7))), day: nextMonthDay(day), start: "20:00", end: "23:00" });
  await signIn(page, sitterEmail);
  await expect(page.getByRole("button", { name: "אישור" })).toBeVisible();
  await expectFits(page, "S8, waiting");
  await page.getByRole("button", { name: "אישור" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await page.getByRole("dialog").evaluate((window) => window.scrollWidth <= window.clientWidth), "the window").toBe(true);
  await page.getByRole("button", { name: "כן, לאשר" }).click();
  await expect(page.getByRole("link", { name: /^חיוג/ })).toBeVisible();
  await expectFits(page, "S8, accepted");
  await page.goto("/profile");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("הפרופיל שלי");
  await expectFits(page, "S7");

  await signIn(page, email);
  await page.goto("/requests");
  await expect(page.getByRole("link", { name: /^חיוג/ })).toBeVisible();
  await expectFits(page, "S6");
  // The booking holds 20:00 to 23:00, so the search asks for the free hours before it.
  query.set("start", "18:00");
  query.set("end", "20:00");
  await page.goto(`/search/${sitterId}?${query}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(longName);
  await expectFits(page, "S5");
  await page.goto(`/search/results?${query}`);
  await expect(page.getByRole("listitem").first()).toBeVisible();
  await expectFits(page, "S4");
});
