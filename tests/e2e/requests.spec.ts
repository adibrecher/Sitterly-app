import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { create, fillBabysitter, freeSitter, newEmail, newParent, nextMonth, nextMonthDay, unique } from "./people";

type Sitter = Awaited<ReturnType<typeof freeSitter>>;

const bar = (page: Page) => page.getByRole("navigation", { name: "ניווט ראשי" });
const card = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: name });
const sendButton = (page: Page) => page.getByRole("button", { name: "שליחת בקשה" });
const cancelButton = (page: Page, name: string) => card(page, name).getByRole("button", { name: "ביטול הבקשה" });
const confirm = (page: Page) => page.getByRole("dialog").getByRole("button", { name: "כן, לבטל" });

/** Opens the profile of a babysitter from the results, for 20:00 to 23:00 unless the test says otherwise. */
async function openProfile(page: Page, name: string, day: number, start = "20:00", end = "23:00") {
  await page.goto(`/search/results?${new URLSearchParams({ city: "holon", day: nextMonthDay(day), start, end })}`);
  await page.getByRole("link", { name: `לפרופיל של ${name}` }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`הפרופיל של ${name}`);
}

async function sendRequest(page: Page, name: string, day: number, start?: string, end?: string) {
  await openProfile(page, name, day, start, end);
  await sendButton(page).click();
  await expect(page).toHaveURL(/\/requests/);
}

async function sitterAndParent(page: Page, info: TestInfo, day: number) {
  const name = unique("מאיה");
  const sitter = await freeSitter(info, { name, rate: 50, day });
  await newParent(page, info);
  return { name, sitter };
}

/** The id of the only request that this babysitter got. */
async function onlyRequest(sitter: Sitter): Promise<string> {
  const { data, error } = await sitter.from("requests").select("id").single();
  if (error) throw error;
  return data.id;
}

async function answer(sitter: Sitter, action: "accept_request" | "decline_request" | "cancel_booking") {
  const { error } = await sitter.rpc(action, { request_id: await onlyRequest(sitter) });
  if (error) throw error;
}

test("AC4.1 AC4.4 a parent sends a request with a note, and sees it waiting, with nothing private", async ({ page }, info) => {
  const { name } = await sitterAndParent(page, info, 20);
  const sent: Promise<string>[] = [];
  page.on("response", (response) => {
    if (/^http:\/\/localhost:3000\/(search|requests)/.test(response.url())) sent.push(response.text().catch(() => ""));
  });
  await openProfile(page, name, 20);
  const main = page.getByRole("main");
  await expect(main.getByText(/^חולון, יום .+, 20:00 עד 23:00$/)).toBeVisible();
  await expect(main.getByText(`שם המשפחה של ${name} ומספרי הטלפון יוצגו רק אחרי אישור.`)).toBeVisible();
  await expect(page.getByLabel("הערה")).toHaveAccessibleDescription("לא חובה, עד 200 תווים.");
  await page.getByLabel("הערה").fill("שני ילדים.\nיש כלב.");
  await sendButton(page).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("הבקשות שלי");
  await expect(page.getByRole("status").filter({ hasText: "הבקשה נשלחה." })).toBeVisible();
  const request = card(page, name);
  await expect(request).toContainText("ממתינה לתשובה");
  await expect(request.getByText(new RegExp(`^יום .+ 20\\.${nextMonth() + 1}$`))).toBeVisible();
  await expect(request.getByText("20:00 עד 23:00", { exact: true })).toBeVisible();
  await expect(request).toContainText("חולון");
  await expect(request).toContainText("שני ילדים.\nיש כלב.", { useInnerText: true });
  await expect(request).toContainText("מספרי הטלפון יוצגו רק אחרי אישור.");
  // The badge, as in the results.
  await expect(request.locator("svg path")).toHaveCSS("fill", "rgb(207, 228, 241)");

  // The whole screen again, because the body of an answer that moves to another screen cannot always be read.
  sent.push((await page.reload())!.text());
  const everything = (await Promise.all(sent)).join("\n");
  // Only the answer with the requests has the note, so that answer was read too.
  for (const shown of [name, "שני ילדים."]) expect(everything).toContain(shown);
  for (const hidden of ["0500000003", "Hidden-name", "2001-02-03"]) expect(everything).not.toContain(hidden);
});

test("AC4.1 a note that is too long is refused, and stays", async ({ page }, info) => {
  const { name } = await sitterAndParent(page, info, 20);
  await openProfile(page, name, 20);
  const long = "א".repeat(201);
  await page.getByLabel("הערה").fill(long);
  await sendButton(page).click();
  await expect(page.getByLabel("הערה")).toHaveAccessibleDescription(/ההערה ארוכה מדי: עד 200 תווים\./);
  await expect(page.getByLabel("הערה")).toBeFocused();
  await expect(page.getByLabel("הערה")).toHaveValue(long);
});

test("AC4.2 hours that were taken meanwhile, and a request that was already sent, are explained", async ({ page }, info) => {
  const { name, sitter } = await sitterAndParent(page, info, 21);
  await sendRequest(page, name, 21);
  await openProfile(page, name, 21);
  await sendButton(page).click();
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toHaveText("כבר שלחת בקשה לשעות האלה.");

  await openProfile(page, name, 21, "18:00", "19:00");
  const { data } = await sitter.from("availability").select("id").single();
  expect((await sitter.rpc("delete_free_hours", { hours_id: data!.id })).error).toBeNull();
  await sendButton(page).click();
  await expect(alert).toHaveText("השעות האלה כבר לא פנויות. אפשר לחפש שעות אחרות.");
});

test("AC4.14 cancelling asks first, and then the request is cancelled for both sides", async ({ page }, info) => {
  const { name, sitter } = await sitterAndParent(page, info, 22);
  await sendRequest(page, name, 22);
  await cancelButton(page, name).click();
  const dialog = page.getByRole("dialog", { name: "לבטל את הבקשה?" });
  await expect(dialog).toContainText("אי אפשר לשחזר בקשה שבוטלה.");
  // Pressing Enter twice must not cancel.
  await expect(dialog.getByRole("button", { name: "חזרה" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(card(page, name)).toContainText("ממתינה לתשובה");

  await cancelButton(page, name).click();
  await confirm(page).click();
  await expect(page.getByRole("status").filter({ hasText: "הבקשה בוטלה." })).toBeVisible();
  await expect(card(page, name)).toContainText("הבקשה בוטלה על ידך לפני שהתקבלה תשובה.");
  await expect(cancelButton(page, name)).toHaveCount(0);
  const { data } = await sitter.from("requests").select("status").single();
  expect(data).toEqual({ status: "cancelled" });
  // The message that it was sent does not come back.
  await page.reload();
  await expect(card(page, name)).toContainText("בוטלה");
  await expect(page.getByText("הבקשה נשלחה.")).toHaveCount(0);
});

test("AC4.14 if there was an answer a moment earlier, nothing is cancelled and the parent is told", async ({ page }, info) => {
  const { name, sitter } = await sitterAndParent(page, info, 23);
  await sendRequest(page, name, 23);
  await cancelButton(page, name).click();
  await answer(sitter, "accept_request");
  await confirm(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("התקבלה תשובה לפני הביטול, ולכן הבקשה לא בוטלה.");
  await expect(card(page, name)).toContainText("מאושרת");
  await expect(cancelButton(page, name)).toHaveCount(0);
});

test("AC4.3 AC4.13 a decline, a cancelled booking and deleted hours are shown in words", async ({ page }, info) => {
  const { name: declined, sitter: first } = await sitterAndParent(page, info, 24);
  const [cancelled, gone] = [unique("ליאור"), unique("שירה")];
  const second = await freeSitter(info, { name: cancelled, rate: 50, day: 24 });
  const third = await freeSitter(info, { name: gone, rate: 50, day: 24 });
  for (const name of [declined, cancelled, gone]) await sendRequest(page, name, 24);

  await answer(first, "decline_request");
  await answer(second, "accept_request");
  await answer(second, "cancel_booking");
  const { data } = await third.from("availability").select("id").single();
  expect((await third.rpc("delete_free_hours", { hours_id: data!.id })).error).toBeNull();
  await page.reload();

  await expect(card(page, declined)).toContainText("נדחתה");
  await expect(card(page, declined)).toContainText("אפשר לשלוח בקשה אחרת דרך החיפוש.");
  await expect(card(page, cancelled)).toContainText(`ההזמנה בוטלה על ידי ${cancelled}.`);
  await expect(card(page, gone)).toContainText("כבר לא זמינה");
  await expect(card(page, gone)).toContainText("השעות האלה כבר לא פנויות.");
  for (const name of [declined, cancelled]) await expect(cancelButton(page, name)).toHaveCount(0);
  // AC4.14: a request that is no longer available can be cancelled, so as not to wait for it.
  await expect(cancelButton(page, gone)).toBeVisible();
  // Newest first.
  const names = await page.getByRole("main").getByRole("listitem").getByRole("heading").allTextContents();
  expect(names).toEqual([gone, cancelled, declined]);

  // AC4.14: if the hours are free again, it waits again, and can still be cancelled.
  const hours = { on_day: nextMonthDay(24), start_time: "18:00", end_time: "23:30" };
  expect((await third.rpc("add_free_hours", hours)).error).toBeNull();
  await page.reload();
  await expect(card(page, gone)).toContainText("ממתינה לתשובה");
  await expect(cancelButton(page, gone)).toBeVisible();
});

test("AC4.16 AC4.12 after acceptance the parent sees the babysitter's name and phone, with a call button", async ({ page }, info) => {
  const { name, sitter } = await sitterAndParent(page, info, 26);
  await sendRequest(page, name, 26);
  await expect(card(page, name).getByText("טלפון:")).toHaveCount(0);
  await answer(sitter, "accept_request");
  await page.reload();
  const request = card(page, name);
  await expect(request).toContainText("מאושרת");
  await expect(request).toContainText(`${name} Hidden-name`);
  await expect(request).toContainText("טלפון: 050-000-0003");
  await expect(request.getByRole("link", { name: `חיוג ל${name}` })).toHaveAttribute("href", "tel:0500000003");
  await answer(sitter, "cancel_booking");
  await page.reload();
  await expect(request).toContainText("בוטלה");
  await expect(request).not.toContainText("050-000-0003");
});

test("AC4.15 AC4.14 a parent cancels a request that is no longer available, and deletes it from the list only", async ({ page }, info) => {
  const { name, sitter } = await sitterAndParent(page, info, 27);
  await sendRequest(page, name, 27);
  const { data } = await sitter.from("availability").select("id").single();
  expect((await sitter.rpc("delete_free_hours", { hours_id: data!.id })).error).toBeNull();
  await page.reload();
  await expect(card(page, name).getByRole("button", { name: "מחיקה מהרשימה" })).toHaveCount(0);
  await cancelButton(page, name).click();
  await confirm(page).click();
  await expect(card(page, name)).toContainText("הבקשה בוטלה על ידך לפני שהתקבלה תשובה.");

  await card(page, name).getByRole("button", { name: "מחיקה מהרשימה" }).click();
  const remove = page.getByRole("dialog", { name: "למחוק את הבקשה מהרשימה?" });
  await expect(remove.getByRole("button", { name: "חזרה" })).toBeFocused();
  await remove.getByRole("button", { name: "כן, למחוק" }).click();
  await expect(page.getByRole("status").filter({ hasText: "הבקשה נמחקה מהרשימה." })).toBeVisible();
  await expect(card(page, name)).toHaveCount(0);
  // The babysitter still sees it.
  const { data: seen } = await sitter.rpc("requests_received");
  expect(seen).toMatchObject([{ state: "cancelled", cancelled_before_answer: true }]);
});

test("AC5.2 a parent without requests is told so, and the bar moves between the screens", async ({ page }, info) => {
  await newParent(page, info);
  await expect(bar(page).getByRole("link", { name: "חיפוש" })).toHaveAttribute("aria-current", "page");
  await bar(page).getByRole("link", { name: "הבקשות שלי" }).click();
  await expect(page).toHaveURL("/requests");
  await expect(page.getByText("עוד לא שלחת בקשות.")).toBeVisible();
  // The babysitter's screen leads a parent back (AC1.3).
  await page.goto("/received");
  await expect(page).toHaveURL("/search");
  await page.goto("/requests");
  await expect(bar(page).getByRole("link", { name: "הבקשות שלי" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("main").getByRole("link", { name: "לחיפוש" }).click();
  await expect(page).toHaveURL("/search");
});

test("AC5.2 when the connection is lost, nothing is lost and the parent is told", async ({ page }, info) => {
  const { name } = await sitterAndParent(page, info, 25);
  await openProfile(page, name, 25);
  await page.getByLabel("הערה").fill("יש כלב.");
  await page.context().setOffline(true);
  await sendButton(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("לא הצלחנו לשלוח את הבקשה. אפשר לנסות שוב.");
  await expect(page.getByLabel("הערה")).toHaveValue("יש כלב.");
  await page.context().setOffline(false);
  await sendButton(page).click();
  await expect(card(page, name)).toContainText("יש כלב.");

  await page.context().setOffline(true);
  await cancelButton(page, name).click();
  await confirm(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("לא הצלחנו לבטל את הבקשה. אפשר לנסות שוב.");
  await page.context().setOffline(false);
  await expect(card(page, name)).toContainText("ממתינה לתשובה");
});

test("AC1.3 a visitor and a babysitter cannot open My requests", async ({ page }, info) => {
  await page.goto("/requests");
  await expect(page).toHaveURL("/sign-in");
  await fillBabysitter(page, newEmail("noa", info), { day: "1", month: "1", year: "2000" });
  await create(page);
  await expect(page).toHaveURL("/profile");
  await page.goto("/requests");
  await expect(page).toHaveURL("/profile");
});

test("AC5.1 the request screens fit a phone without scrolling sideways, and the bar covers nothing", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Only the phone width can show sideways scrolling.");
  const fits = async (what: string) => {
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: document.documentElement.clientWidth,
    }));
    expect(content, what).toBeLessThanOrEqual(screen);
  };
  const name = "Alexandra-Josephine-" + crypto.randomUUID().slice(0, 8);
  await freeSitter(info, { name, rate: 300, day: 26 });
  await newParent(page, info);
  await openProfile(page, name, 26);
  await page.getByLabel("הערה").fill("w".repeat(200));
  await fits("profile");
  await sendButton(page).click();
  await expect(card(page, name)).toBeVisible();
  await fits("requests");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const last = await cancelButton(page, name).boundingBox();
  expect(last!.y + last!.height).toBeLessThanOrEqual((await bar(page).boundingBox())!.y);
  await cancelButton(page, name).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await fits("window");
});
