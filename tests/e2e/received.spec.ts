import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { freeSitter, newEmail, nextMonthDay, unique } from "./people";

type Client = Awaited<ReturnType<typeof freeSitter>>;

const card = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: name });
const button = (page: Page, name: string, label: string) => card(page, name).getByRole("button", { name: label });
const bar = (page: Page) => page.getByRole("navigation", { name: "ניווט ראשי" });
const status = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

async function must<T>(call: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await call;
  if (error) throw error;
  return data;
}

/** A babysitter with a full profile, free on a day of next month from 18:00 to 23:30, signed in on this page. */
async function signedInSitter(page: Page, info: TestInfo, day: number) {
  const email = newEmail("sitter", info);
  const sitter = await freeSitter(info, { name: unique("נועה"), rate: 50, day, email });
  await page.goto("/sign-in");
  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByRole("button", { name: "להתחברות" }).click();
  await expect(page).toHaveURL("/received");
  const id = (await sitter.auth.getUser()).data.user!.id;
  return { sitter, id };
}

/** An invented parent who signed up with a last name, outside the page. */
async function parent(info: TestInfo, name: string, phone: string) {
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const data = { role: "parent", first_name: name, last_name: "Of-the-parent", phone, adult: true };
  await must(client.auth.signUp({ email: newEmail(crypto.randomUUID(), info), password: "eight-ch", options: { data } }));
  return client;
}

const send = (from: Client, to: string, day: number, start = "20:00", end = "23:00", note: string | null = null) =>
  must(from.rpc("send_request", { to_sitter: to, in_city: "holon", on_day: nextMonthDay(day), start_time: start, end_time: end, new_note: note }));

async function onlyRequest(from: Client): Promise<{ id: string; state: string; cancelled_by_me: boolean }> {
  const rows = (await must(from.rpc("my_requests"))) as { id: string; state: string; cancelled_by_me: boolean }[];
  return rows[0];
}

test("AC2.8 AC5.2 signing in with a full profile opens Requests received, and the bar moves to the profile", async ({ page }, info) => {
  await signedInSitter(page, info, 10);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("בקשות שקיבלתי");
  await expect(page.getByText("עוד לא קיבלת בקשות.")).toBeVisible();
  await expect(bar(page).getByRole("link", { name: "בקשות שקיבלתי" })).toHaveAttribute("aria-current", "page");
  await bar(page).getByRole("link", { name: "הפרופיל והשעות שלי" }).click();
  await expect(page).toHaveURL("/profile");
  await expect(bar(page).getByRole("link", { name: "הפרופיל והשעות שלי" })).toHaveAttribute("aria-current", "page");
  // A parent cannot open it (AC1.3).
  await page.goto("/search");
  await expect(page).toHaveURL("/received");
});

test("AC4.3 AC4.4 AC4.16 accepting asks first, and then both sides see each other's name and phone", async ({ page }, info) => {
  const { id } = await signedInSitter(page, info, 11);
  const name = unique("יואב");
  const asker = await parent(info, name, "0500000091");
  await send(asker, id, 11, "20:00", "23:00", "שני ילדים.");
  const answers: Promise<string>[] = [];
  page.on("response", (response) => {
    if (response.url().startsWith("http://localhost:3000/received")) answers.push(response.text().catch(() => ""));
  });
  answers.push((await page.reload())!.text());

  const request = card(page, name);
  await expect(request).toContainText("ממתינה לתשובה");
  await expect(request.getByText(new RegExp(`^יום .+, 20:00 עד 23:00$`))).toBeVisible();
  await expect(request).toContainText(`${name}, חולון`);
  await expect(request).toContainText("הערה: שני ילדים.");
  await expect(request).toContainText("אישור יציג להורה את שם המשפחה שלך, ולשניכם את מספרי הטלפון.");
  for (const hidden of ["0500000091", "Of-the-parent"]) expect((await Promise.all(answers)).join("\n")).not.toContain(hidden);

  await button(page, name, "אישור").click();
  const dialog = page.getByRole("dialog", { name: "לאשר את הבקשה?" });
  await expect(dialog).toContainText(`שם המשפחה שלך יוצג ל${name}, ומספרי הטלפון יוצגו לשניכם.`);
  await expect(dialog.getByRole("button", { name: "חזרה" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(request).toContainText("ממתינה לתשובה");

  await button(page, name, "אישור").click();
  await dialog.getByRole("button", { name: "כן, לאשר" }).click();
  await expect(status(page, "הבקשה אושרה.")).toBeVisible();
  await expect(request).toContainText("מאושרת");
  await expect(request).toContainText(`${name} Of-the-parent`);
  await expect(request).toContainText("טלפון: 050-000-0091");
  await expect(request.getByRole("link", { name: `חיוג ל${name}` })).toHaveAttribute("href", "tel:0500000091");
  await expect(request.getByRole("button")).toHaveText(["ביטול ההזמנה"]); // the answer cannot change (AC4.9)
  expect((await onlyRequest(asker)).state).toBe("accepted");
});

test("AC4.3 AC4.15 declining asks first, and a declined request can be deleted from her list only", async ({ page }, info) => {
  const { id } = await signedInSitter(page, info, 12);
  const name = unique("גיל");
  const asker = await parent(info, name, "0500000092");
  await send(asker, id, 12);
  await page.reload();

  await button(page, name, "דחייה").click();
  const dialog = page.getByRole("dialog", { name: "לדחות את הבקשה?" });
  await expect(dialog).toContainText("אי אפשר לשנות את התשובה אחרי הדחייה.");
  await expect(dialog).not.toContainText("מספרי הטלפון"); // declining shares nothing
  await dialog.getByRole("button", { name: "כן, לדחות" }).click();
  await expect(status(page, "הבקשה נדחתה.")).toBeVisible();
  await expect(card(page, name)).toContainText("נדחתה");
  await expect(button(page, name, "אישור")).toHaveCount(0);

  await button(page, name, "מחיקה מהרשימה").click();
  const remove = page.getByRole("dialog", { name: "למחוק את הבקשה מהרשימה?" });
  await expect(remove).toContainText("הבקשה תימחק רק מהרשימה שלך.\nאי אפשר להחזיר אותה.", { useInnerText: true });
  await remove.getByRole("button", { name: "כן, למחוק" }).click();
  await expect(status(page, "הבקשה נמחקה מהרשימה.")).toBeVisible();
  await expect(card(page, name)).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("עוד לא קיבלת בקשות.")).toBeVisible();
  expect((await onlyRequest(asker)).state).toBe("declined");
});

test("AC4.13 AC4.6 a request whose hours are booked or deleted cannot be answered, says why, and can be cancelled", async ({ page }, info) => {
  const { sitter, id } = await signedInSitter(page, info, 13);
  const [booked, gone, winner] = [unique("אורי"), unique("מיכל"), unique("תמר")];
  const [first, second, third] = await Promise.all([
    parent(info, booked, "0500000093"), parent(info, gone, "0500000094"), parent(info, winner, "0500000095"),
  ]);
  await must(sitter.rpc("add_free_hours", { on_day: nextMonthDay(14), start_time: "18:00", end_time: "23:30" }));
  await send(first, id, 13, "19:00", "22:00");
  await send(third, id, 13, "20:00", "23:00");
  await send(second, id, 14);
  await must(sitter.rpc("accept_request", { request_id: (await onlyRequest(third)).id }));
  const hours = (await must(sitter.from("availability").select("id, starts_at").order("starts_at")))!;
  await must(sitter.rpc("delete_free_hours", { hours_id: hours[1].id }));
  await page.reload();

  await expect(card(page, booked)).toContainText("השעות כבר תפוסות");
  await expect(card(page, booked)).toContainText("יש לך הזמנה מאושרת בשעות האלה.");
  await expect(card(page, gone)).toContainText("כבר לא זמינה");
  await expect(card(page, gone)).toContainText("השעות האלה כבר לא ברשימת השעות הפנויות שלך.");
  for (const name of [booked, gone]) {
    await expect(card(page, name).getByRole("button")).toHaveText(["ביטול הבקשה"]);
  }
  await button(page, booked, "ביטול הבקשה").click();
  const dialog = page.getByRole("dialog", { name: "לבטל את הבקשה?" });
  await expect(dialog).toContainText("אי אפשר לשחזר בקשה שבוטלה.");
  await expect(dialog).not.toContainText("בקשה חדשה"); // a babysitter does not send requests
  await expect(dialog.getByRole("button", { name: "חזרה" })).toBeFocused();
  await dialog.getByRole("button", { name: "כן, לבטל" }).click();
  await expect(status(page, "הבקשה בוטלה.")).toBeVisible();
  await expect(card(page, booked)).toContainText("הבקשה בוטלה על ידך לפני שהתקבלה תשובה.");
  await expect(button(page, booked, "מחיקה מהרשימה")).toBeVisible();
  expect(await onlyRequest(first)).toMatchObject({ state: "cancelled", cancelled_by_me: false });
  await expect(card(page, winner)).toContainText("מאושרת");
});

test("AC4.3 AC4.14 if the parent cancelled while the window was open, nothing is accepted and she is told", async ({ page }, info) => {
  const { id } = await signedInSitter(page, info, 15);
  const name = unique("עדי");
  const asker = await parent(info, name, "0500000096");
  await send(asker, id, 15);
  await page.reload();
  await button(page, name, "אישור").click();
  await must(asker.rpc("cancel_request", { request_id: (await onlyRequest(asker)).id }));
  await page.getByRole("dialog").getByRole("button", { name: "כן, לאשר" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("הבקשה כבר בוטלה או נענתה, ולכן התשובה לא נשלחה.");
  await expect(card(page, name)).toContainText(`הבקשה בוטלה על ידי ${name} לפני שהתקבלה תשובה.`);
  await expect(button(page, name, "מחיקה מהרשימה")).toBeVisible();
});

test("AC5.1 Requests received fits a phone without scrolling sideways", async ({ page }, info) => {
  test.skip(info.project.name !== "phone");
  const { id } = await signedInSitter(page, info, 16);
  await send(await parent(info, unique("שירה"), "0500000097"), id, 16, "20:00", "23:00", "א".repeat(200));
  await page.reload();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("AC4.13 a list opened before the hours were deleted does not decline the request, and says why", async ({ page }, info) => {
  const { sitter, id } = await signedInSitter(page, info, 18);
  const name = unique("יואב");
  const asker = await parent(info, name, "0500000098");
  await send(asker, id, 18);
  await page.goto("/received");
  await expect(button(page, name, "דחייה")).toBeVisible();
  const hours = (await must(sitter.from("availability").select("id"))) as { id: string }[];
  await must(sitter.rpc("delete_free_hours", { hours_id: hours[0].id }));
  await button(page, name, "דחייה").click();
  await page.getByRole("dialog").getByRole("button", { name: "כן, לדחות" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "השעות האלה כבר לא ברשימת השעות הפנויות שלך, ולכן הבקשה לא נדחתה.\nאפשר לבטל אותה.",
  );
  await expect(button(page, name, "ביטול הבקשה")).toBeVisible();
  expect((await onlyRequest(asker)).state).toBe("unavailable");
});
