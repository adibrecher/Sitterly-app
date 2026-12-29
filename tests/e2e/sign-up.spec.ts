import { expect, test, type Page } from "@playwright/test";
import { create, fillBabysitter, fillParent, newEmail, send } from "./people";

/** Signs up again with the same email and valid details: this works only if no account was created before. */
async function expectNoAccount(page: Page, email: string) {
  await fillParent(page, email);
  await create(page);
  await expect(page).toHaveURL("/search");
}

test("AC1.1 a parent signs up and is signed in", async ({ page }, info) => {
  await fillParent(page, newEmail("dana", info));
  await create(page);
  await expect(page).toHaveURL("/search");
  await expect(page.getByRole("heading", { name: "חיפוש בייביסיטר" })).toBeVisible();
});

test("AC1.4 a parent may give a last name, and only a babysitter is asked for a date of birth", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("הורה", { exact: true }).check();
  await expect(page.getByLabel("שם משפחה")).toHaveAccessibleDescription("לא חובה");
  await expect(page.getByLabel("יום")).toBeHidden();
  await page.getByLabel("בייביסיטר", { exact: true }).check();
  await expect(page.getByLabel("שם משפחה")).toHaveAccessibleDescription("");
  await expect(page.getByLabel("יום")).toBeVisible();
});

test("AC1.2 every required field is marked, and the last name only for a babysitter", async ({ page }) => {
  await page.goto("/sign-up");
  await expect(page.getByText("שדות עם * הם חובה.")).toBeVisible();
  const mark = (name: string) => page.locator("label, legend").filter({ hasText: name }).getByText("*", { exact: true });
  const always = ["נרשמים בתור", "שם פרטי", "טלפון נייד", "מייל", "סיסמה", "מלאו לי 18"];
  for (const name of always) await expect(mark(name), name).toHaveCSS("color", "rgb(162, 51, 58)");
  await expect(mark("שם משפחה")).toHaveCount(0);
  await page.getByLabel("בייביסיטר", { exact: true }).check();
  for (const name of [...always, "שם משפחה", "תאריך לידה"]) await expect(mark(name), name).toBeVisible();
  // Told to screen readers too.
  for (const name of ["שם משפחה", "יום", "חודש", "שנה", "מייל", "מלאו לי 18"])
    await expect(page.getByLabel(name), name).toHaveAttribute("aria-required", "true");
  await page.getByLabel("הורה", { exact: true }).check();
  await expect(mark("שם משפחה")).toHaveCount(0);
  await expect(page.getByLabel("שם משפחה")).toHaveAttribute("aria-required", "false");
  for (const name of always) await expect(mark(name), name).toBeVisible();
});

test("AC4.4 the note under the phone says who sees it, and only after acceptance", async ({ page }) => {
  await page.goto("/sign-up");
  await expect(page.getByLabel("טלפון נייד")).toHaveAccessibleDescription("");
  await page.getByLabel("הורה", { exact: true }).check();
  await expect(page.getByLabel("טלפון נייד")).toHaveAccessibleDescription("מספר הטלפון יוצג לבייביסיטר רק אחרי אישור הבקשה");
  await page.getByLabel("בייביסיטר", { exact: true }).check();
  await expect(page.getByLabel("טלפון נייד")).toHaveAccessibleDescription("מספר הטלפון יוצג להורה רק אחרי אישור הבקשה");
});

test("AC1.2 AC4.4 a wrong phone is named after the note", async ({ page }, info) => {
  await fillParent(page, newEmail("wrong-phone", info));
  await page.getByLabel("טלפון נייד").fill("123");
  await send(page);
  await expect(page.getByLabel("טלפון נייד")).toHaveAccessibleDescription(
    "מספר הטלפון יוצג לבייביסיטר רק אחרי אישור הבקשה חסר מספר נייד ישראלי: 10 ספרות שמתחילות ב-05",
  );
});

test("AC1.4 AC1.5 a parent with a last name confirms it too", async ({ page }, info) => {
  await fillParent(page, newEmail("dana-last", info));
  await page.getByLabel("שם משפחה").fill("Invented");
  await send(page);
  const window = page.getByRole("dialog");
  await expect(window).toHaveAccessibleDescription("אחרי יצירת החשבון אי אפשר לשנות את השם ושם המשפחה.");
  await window.getByRole("button", { name: "כן, ליצור חשבון" }).click();
  await expect(page).toHaveURL("/search");
});

test("AC1.1 a babysitter signs up with her last name and date of birth, and lands on her profile", async ({ page }, info) => {
  await fillBabysitter(page, newEmail("noa", info), { day: "17", month: "5", year: "2000" });
  await create(page);
  await expect(page).toHaveURL("/profile");
  await expect(page.getByText("Noa Invented")).toBeVisible();
});

test("AC1.2 a short password is named next to its field, and no account is created", async ({ page }, info) => {
  const email = newEmail("short", info);
  await fillParent(page, email);
  await page.getByLabel("סיסמה").fill("seven-c");
  await send(page);
  await expect(page).toHaveURL("/sign-up");
  await expect(page.getByLabel("סיסמה")).toHaveAccessibleDescription("הסיסמה צריכה להכיל לפחות 8 תווים.");
  await expect(page.getByLabel("מייל")).toHaveValue(email);

  // No account was created, so the same email can still sign up.
  await expectNoAccount(page, email);
});

test("AC1.2 a wrong email or password at sign-in is told in words", async ({ page }, info) => {
  await page.goto("/sign-in");
  await page.getByLabel("מייל").fill(newEmail("nobody", info));
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByRole("button", { name: "להתחברות" }).click();
  // Next.js adds an alert of its own for page changes, outside main.
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("המייל או הסיסמה לא נכונים.");
});

test("AC1.2 an email that already has an account is named", async ({ page }, info) => {
  const email = newEmail("twice", info);
  await fillParent(page, email);
  await create(page);
  await expect(page).toHaveURL("/search");
  await page.getByRole("button", { name: "יציאה" }).click();
  await expect(page).toHaveURL("/");
  await fillParent(page, email);
  await create(page);
  await expect(page.getByLabel("מייל")).toHaveAccessibleDescription("כבר יש חשבון עם המייל הזה.");
});

test("AC1.4 a babysitter younger than 18 is told why, and no account is created", async ({ page }, info) => {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).split("-").map(Number);
  const year = String(today[0] - 17);
  const email = newEmail("young", info);
  await fillBabysitter(page, email, { day: "1", month: "1", year });
  await send(page);
  await expect(page).toHaveURL("/sign-up");
  await expect(page.getByRole("group", { name: "תאריך לידה" })).toHaveAccessibleDescription(
    "אפשר להירשם כבייביסיטר רק מגיל 18.",
  );
  await expectNoAccount(page, email);
});

test("AC1.1 a signed-up parent signs out and signs in again", async ({ page }, info) => {
  const email = newEmail("again", info);
  await fillParent(page, email);
  await create(page);
  await page.getByRole("button", { name: "יציאה" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/search");
  await expect(page).toHaveURL("/sign-in");

  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByRole("button", { name: "להתחברות" }).click();
  await expect(page).toHaveURL("/search");
  await expect(page.getByRole("heading", { name: "חיפוש בייביסיטר" })).toBeVisible();
});

test("AC5.1 sign-up with every message, sign-in and the screen after them fit a phone without scrolling sideways", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "Only the phone width can show sideways scrolling.");
  const fits = async () => {
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: document.documentElement.clientWidth,
    }));
    expect(content).toBeLessThanOrEqual(screen);
  };
  await page.goto("/sign-up");
  await page.getByLabel("בייביסיטר", { exact: true }).check();
  await send(page);
  await expect(page.getByText("חסר שם משפחה")).toBeVisible();
  await fits();
  await fillBabysitter(page, newEmail("window", info), { day: "17", month: "5", year: "2000" });
  await send(page);
  await expect(page.getByRole("dialog")).toBeVisible();
  await fits();
  await page.goto("/sign-in");
  await fits();
  await fillParent(page, newEmail("wide", info));
  await create(page);
  await expect(page).toHaveURL("/search");
  await fits();
});

test("AC1.2 a password that sign-up would refuse is named before the account is created", async ({ page }, info) => {
  await fillParent(page, newEmail("long", info));
  await page.getByLabel("סיסמה").fill("x".repeat(73));
  await send(page);
  await expect(page.getByLabel("סיסמה")).toHaveAccessibleDescription("הסיסמה ארוכה מדי: עד 72 תווים באנגלית.");
});

test("AC1.4 the list of years starts 14 years before this year", async ({ page }) => {
  const year = Number(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).slice(0, 4));
  await page.goto("/sign-up");
  await page.getByLabel("בייביסיטר", { exact: true }).check();
  await expect(page.getByLabel("שנה").locator("option").nth(1)).toHaveText(String(year - 14));
});

test("AC1.5 before the account is created, a babysitter confirms the details that cannot change", async ({ page }, info) => {
  const email = newEmail("sure", info);
  await fillBabysitter(page, email, { day: "17", month: "5", year: "2000" });
  await send(page);
  const window = page.getByRole("dialog", { name: "הפרטים נכונים?" });
  await expect(window).toHaveAccessibleDescription("אחרי יצירת החשבון אי אפשר לשנות את השם, שם המשפחה ותאריך הלידה.");

  // Going back creates nothing and keeps everything, the password too.
  await window.getByRole("button", { name: "חזרה לתיקון" }).click();
  await expect(window).toBeHidden();
  await expect(page).toHaveURL("/sign-up");
  await expect(page.getByLabel("בייביסיטר", { exact: true })).toBeChecked();
  await expect(page.getByLabel("מלאו לי 18")).toBeChecked();
  const filled = { "שם פרטי": "Noa", "שם משפחה": "Invented", "יום": "17", "חודש": "5", "שנה": "2000", "טלפון נייד": "0500000002", "מייל": email, "סיסמה": "eight-ch" };
  for (const [label, value] of Object.entries(filled)) await expect(page.getByLabel(label), label).toHaveValue(value);
  await expectNoAccount(page, email);
});

test("AC1.5 a parent is told only about the first name, and Escape goes back", async ({ page }, info) => {
  await fillParent(page, newEmail("sure-parent", info));
  await send(page);
  const window = page.getByRole("dialog");
  await expect(window).toHaveAccessibleDescription("אחרי יצירת החשבון אי אפשר לשנות את השם.");
  await page.keyboard.press("Escape");
  await expect(window).toBeHidden();

  // With the keyboard: Enter alone does not confirm, because going back has the focus.
  await page.getByLabel("סיסמה").press("Enter");
  await expect(window.getByRole("button", { name: "חזרה לתיקון" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/search");
});

test("AC1.5 wrong details are named without asking to confirm", async ({ page }, info) => {
  await fillParent(page, newEmail("unsure", info));
  await page.getByLabel("שם פרטי").fill("");
  await send(page);
  await expect(page.getByLabel("שם פרטי")).toHaveAccessibleDescription("חסר שם פרטי");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("AC1.5 without the window, for example before the page is ready, no account is created", async ({ browser, page }, info) => {
  const email = newEmail("early", info);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const early = await context.newPage();
  await fillParent(early, email);
  await send(early);
  await expect(early.getByText("החשבון עוד לא נוצר.")).toBeVisible();
  await expect(early).toHaveURL("/sign-up");
  await context.close();
  await expectNoAccount(page, email);
});

test("AC1.2 an email in Hebrew letters is named before the account is created", async ({ page }) => {
  await fillParent(page, "דוד@example.com");
  await send(page);
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByLabel("מייל")).toHaveAccessibleDescription("חסרה כתובת מייל תקינה");
});

test("AC1.2 no more than 20 characters can be typed in a first name or a last name", async ({ page }) => {
  await page.goto("/sign-up");
  for (const role of ["הורה", "בייביסיטר"]) {
    await page.getByLabel(role, { exact: true }).check();
    for (const name of ["שם פרטי", "שם משפחה"]) {
      const input = page.getByLabel(name);
      await input.fill("");
      await input.pressSequentially("אבגדהוזחטיכלמנסעפצקרשת");
      await expect(input).toHaveValue("אבגדהוזחטיכלמנסעפצקר");
    }
  }
});
