import { createClient } from "@supabase/supabase-js";
import { type Browser, expect, type Page, test, type TestInfo } from "@playwright/test";
import { freeSitter, newEmail, nextMonthDay, pick, pickTimes, unique } from "./people";

const card = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: name });
const bar = (page: Page) => page.getByRole("navigation", { name: "ניווט ראשי" });
const dot = (page: Page) => bar(page).getByText("יש ביטול חדש");
const status = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

async function must<T>(call: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await call;
  if (error) throw error;
  return data;
}

/** An invented parent, signed up outside the page. */
async function newParent(info: TestInfo, name: string) {
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const email = newEmail("parent", info);
  const data = { role: "parent", first_name: name, phone: "0500000061", adult: true };
  await must(client.auth.signUp({ email, password: "eight-ch", options: { data } }));
  return { client, email };
}

/** A page of its own for the other side, as on another phone. */
async function otherPage(browser: Browser, info: TestInfo) {
  const context = await browser.newContext({ baseURL: "http://localhost:3000", viewport: info.project.use.viewport });
  return context.newPage();
}

async function signIn(page: Page, email: string, lands: string) {
  await page.goto("/sign-in");
  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByRole("button", { name: "להתחברות" }).click();
  await expect(page).toHaveURL(lands);
}

/** A parent and a babysitter with an accepted booking from 20:00 to 23:00 on a day of next month. */
async function booking(info: TestInfo, day: number) {
  const parentName = unique("יואב");
  const sitterName = unique("נועה");
  const sitterEmail = newEmail("sitter", info);
  const sitter = (await freeSitter(info, { name: sitterName, rate: 50, day, email: sitterEmail }));
  const sitterId = (await sitter.auth.getUser()).data.user!.id;
  const parent = await newParent(info, parentName);
  await must(parent.client.rpc("send_request", {
    to_sitter: sitterId, in_city: "holon", on_day: nextMonthDay(day), start_time: "20:00", end_time: "23:00", new_note: null,
  }));
  const [{ id }] = (await must(sitter.rpc("requests_received"))) as { id: string }[];
  await must(sitter.rpc("accept_request", { request_id: id }));
  return { parentName, sitterName, sitterEmail, parent, sitter };
}

test("AC4.9 AC4.11 the parent cancels a booking after confirming, and the babysitter sees a dot and a mark once", async ({ page, browser }, info) => {
  const { parentName, sitterName, sitterEmail, parent } = await booking(info, 20);
  // The babysitter is already signed in on her own phone, on another screen.
  const her = await otherPage(browser, info);
  await signIn(her, sitterEmail, "/received");
  await her.goto("/profile");
  await expect(dot(her)).toHaveCount(0);

  await signIn(page, parent.email, "/search");
  await page.goto("/requests");
  const booked = card(page, sitterName);
  await expect(booked.getByRole("link", { name: `חיוג ל${sitterName}` })).toBeVisible();
  await booked.getByRole("button", { name: "ביטול ההזמנה" }).click();
  const window = page.getByRole("dialog");
  await expect(window.getByRole("heading")).toHaveText("לבטל את ההזמנה?");
  await expect(window).toContainText("20:00 עד 23:00");
  await expect(window).toContainText("אי אפשר לשחזר הזמנה שבוטלה.");
  await expect(window).toContainText("אפשר לשלוח בקשה חדשה.");
  await expect(window.getByRole("button", { name: "חזרה" })).toBeFocused();
  await window.getByRole("button", { name: "כן, לבטל" }).click();
  await expect(status(page, "ההזמנה בוטלה.")).toBeVisible();
  await expect(booked).toContainText("בוטלה");
  await expect(booked).toContainText("ההזמנה בוטלה על ידך.");
  await expect(booked.getByRole("link")).toHaveCount(0); // the phone goes with the booking (AC4.12)
  // The side that cancelled sees no mark and no dot.
  await expect(booked.getByText("חדש", { exact: true })).toHaveCount(0);
  await expect(dot(page)).toHaveCount(0);

  // The babysitter sees the dot on the next screen she opens, and it stays until she opens her list.
  await her.reload();
  await expect(dot(her)).toBeVisible();
  await her.reload();
  await expect(dot(her)).toBeVisible();
  await bar(her).getByRole("link", { name: "בקשות שקיבלתי" }).click();
  await expect(her).toHaveURL("/received");
  const cancelled = card(her, parentName);
  await expect(cancelled.getByText("חדש", { exact: true })).toBeVisible();
  await expect(cancelled).toContainText(`ההזמנה בוטלה על ידי ${parentName}.`);
  await expect(dot(her)).toHaveCount(0);
  await her.reload();
  await expect(card(her, parentName)).toContainText("בוטלה");
  await expect(card(her, parentName).getByText("חדש", { exact: true })).toHaveCount(0);
  await her.goto("/profile");
  await expect(dot(her)).toHaveCount(0);
});

test("AC4.9 AC4.11 the babysitter cancels a booking after confirming, and the parent sees a dot and a mark", async ({ page, browser }, info) => {
  const { parentName, sitterName, sitterEmail, parent } = await booking(info, 21);
  // The parent is already signed in on another phone, on the search screen.
  const him = await otherPage(browser, info);
  await signIn(him, parent.email, "/search");
  await expect(dot(him)).toHaveCount(0);

  await signIn(page, sitterEmail, "/received");
  const booked = card(page, parentName);
  await expect(booked.getByRole("link", { name: `חיוג ל${parentName}` })).toBeVisible();
  await booked.getByRole("button", { name: "ביטול ההזמנה" }).click();
  const window = page.getByRole("dialog");
  await expect(window.getByRole("heading")).toHaveText("לבטל את ההזמנה?");
  await expect(window).toContainText("אי אפשר לשחזר הזמנה שבוטלה.");
  await expect(window).not.toContainText("בקשה חדשה"); // a babysitter does not send requests
  await window.getByRole("button", { name: "כן, לבטל" }).click();
  await expect(status(page, "ההזמנה בוטלה.")).toBeVisible();
  await expect(booked).toContainText("ההזמנה בוטלה על ידך.");
  await expect(dot(page)).toHaveCount(0);

  // The next screen he opens has the dot, also inside search, where the bar is not drawn again.
  await pick(him, "עיר", "חולון");
  await pickTimes(him, "20:00", "23:00");
  await him.getByRole("button", { name: "חיפוש" }).click();
  await expect(him).toHaveURL(/\/search\/results/);
  await expect(dot(him)).toBeVisible();
  await bar(him).getByRole("link", { name: "הבקשות שלי" }).click();
  await expect(him).toHaveURL("/requests");
  const cancelled = card(him, sitterName);
  await expect(cancelled.getByText("חדש", { exact: true })).toBeVisible();
  await expect(cancelled).toContainText(`ההזמנה בוטלה על ידי ${sitterName}.`);
  await expect(dot(him)).toHaveCount(0);
  // Back to the results, which the browser keeps: the dot is gone there too.
  await him.goBack();
  await expect(him).toHaveURL(/\/search\/results/);
  await expect(dot(him)).toHaveCount(0);
  await him.goto("/requests");
  await expect(card(him, sitterName).getByText("חדש", { exact: true })).toHaveCount(0);
});

test("AC4.11 AC4.14 a request cancelled while waiting gives the babysitter no dot and no mark", async ({ page }, info) => {
  const sitterName = unique("נועה");
  const sitterEmail = newEmail("sitter", info);
  const sitter = (await freeSitter(info, { name: sitterName, rate: 50, day: 22, email: sitterEmail }));
  const sitterId = (await sitter.auth.getUser()).data.user!.id;
  const parentName = unique("יואב");
  const { client } = await newParent(info, parentName);
  await must(client.rpc("send_request", {
    to_sitter: sitterId, in_city: "holon", on_day: nextMonthDay(22), start_time: "20:00", end_time: "23:00", new_note: null,
  }));
  const [{ id }] = (await must(client.rpc("my_requests"))) as { id: string }[];
  await must(client.rpc("cancel_request", { request_id: id }));
  await signIn(page, sitterEmail, "/received");
  await page.goto("/profile");
  await expect(dot(page)).toHaveCount(0);
  await page.goto("/received");
  await expect(card(page, parentName)).toContainText("בוטלה");
  await expect(card(page, parentName).getByText("חדש", { exact: true })).toHaveCount(0);
});

/** The parts of a list that must be gone once the other side cancelled (AC4.12). */
async function expectCancelled(page: Page, name: string) {
  await expect(card(page, name)).toContainText("בוטלה");
  await expect(card(page, name)).not.toContainText("טלפון");
  await expect(card(page, name).getByRole("link")).toHaveCount(0);
  await expect(card(page, name).getByText("חדש", { exact: true })).toBeVisible();
}

for (const side of ["parent", "babysitter"] as const) {
  test(`AC4.11 AC4.12 after Back, the list of the ${side} shows a cancellation and not the phone, and marks it once`, async ({ page }, info) => {
    const { parentName, sitterName, sitterEmail, parent, sitter } = await booking(info, side === "parent" ? 23 : 24);
    const [email, lands, list, other, name, canceller] =
      side === "parent"
        ? ([parent.email, "/search", "הבקשות שלי", "חיפוש", sitterName, sitter] as const)
        : ([sitterEmail, "/received", "בקשות שקיבלתי", "הפרופיל והשעות שלי", parentName, parent.client] as const);
    const path = side === "parent" ? "/requests" : "/received";
    await signIn(page, email, lands);
    await bar(page).getByRole("link", { name: list }).click();
    await expect(page).toHaveURL(path);
    await expect(card(page, name)).toContainText("טלפון");
    await bar(page).getByRole("link", { name: other }).click();
    await expect(card(page, name)).toHaveCount(0);
    const table = canceller.from("requests").select("id");
    const [{ id }] = (await must(table)) as { id: string }[];
    await must(canceller.rpc("cancel_booking", { request_id: id }));

    // From the moment the list is back, the old copy with the phone is never on the screen.
    await page.evaluate(() => {
      const seen = window as unknown as { phoneSeen: boolean };
      seen.phoneSeen = false;
      new MutationObserver(() => {
        if (document.querySelector('a[href^="tel:"]')) seen.phoneSeen = true;
      }).observe(document.body, { childList: true, subtree: true });
    });
    await page.goBack();
    await expect(page).toHaveURL(path);
    await expectCancelled(page, name);
    expect(await page.evaluate(() => (window as unknown as { phoneSeen: boolean }).phoneSeen)).toBe(false);

    // The mark was shown once, so another Back shows the booking without it.
    await bar(page).getByRole("link", { name: other }).click();
    await expect(card(page, name)).toHaveCount(0);
    await page.goBack();
    await expect(card(page, name)).toContainText("בוטלה");
    await expect(card(page, name).getByText("חדש", { exact: true })).toHaveCount(0);
  });
}

test("AC4.11 AC4.12 a page that the browser kept whole asks again when it is shown", async ({ page }, info) => {
  const { sitterName, parent, sitter } = await booking(info, 25);
  await signIn(page, parent.email, "/search");
  await page.goto("/requests");
  await expect(card(page, sitterName)).toContainText("טלפון");
  const [{ id }] = (await must(sitter.from("requests").select("id"))) as { id: string }[];
  await must(sitter.rpc("cancel_booking", { request_id: id }));
  // What the browser sends when a page is left, and when Back shows it from memory. Playwright's browser does not keep pages.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
  await expect(page.getByText("טלפון:")).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await expectCancelled(page, sitterName);
});
