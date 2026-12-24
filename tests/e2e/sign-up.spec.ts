import { expect, test, type Page, type TestInfo } from "@playwright/test";

/** An invented email that no earlier run used. */
function newEmail(name: string, info: TestInfo) {
  return `${name}-${info.project.name}-${Date.now()}@example.com`;
}

async function fillParent(page: Page, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("הורה", { exact: true }).check();
  await page.getByLabel("שם פרטי").fill("Dana");
  await page.getByLabel("טלפון נייד").fill("0500000001");
  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByLabel("מלאו לי 18").check();
}

async function fillBabysitter(page: Page, email: string, born: { day: string; month: string; year: string }) {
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

const create = (page: Page) => page.getByRole("button", { name: "יצירת חשבון" }).click();

test("AC1.1 a parent signs up and is signed in", async ({ page }, info) => {
  await fillParent(page, newEmail("dana", info));
  await create(page);
  await expect(page).toHaveURL("/home");
  await expect(page.getByRole("heading", { name: "שלום Dana" })).toBeVisible();
  await expect(page.getByText("נרשמת כהורה.")).toBeVisible();
});

test("AC1.4 only a babysitter is asked for her last name and date of birth", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("הורה", { exact: true }).check();
  await expect(page.getByLabel("שם משפחה")).toBeHidden();
  await expect(page.getByLabel("יום")).toBeHidden();
  await page.getByLabel("בייביסיטר", { exact: true }).check();
  await expect(page.getByLabel("שם משפחה")).toBeVisible();
  await expect(page.getByLabel("יום")).toBeVisible();
});

test("AC1.1 a babysitter signs up with her last name and date of birth", async ({ page }, info) => {
  await fillBabysitter(page, newEmail("noa", info), { day: "17", month: "5", year: "2000" });
  await create(page);
  await expect(page).toHaveURL("/home");
  await expect(page.getByRole("heading", { name: "שלום Noa" })).toBeVisible();
  await expect(page.getByText("נרשמת כבייביסיטר.")).toBeVisible();
});

test("AC1.2 a short password is named next to its field, and no account is created", async ({ page }, info) => {
  const email = newEmail("short", info);
  await fillParent(page, email);
  await page.getByLabel("סיסמה").fill("seven-c");
  await create(page);
  await expect(page).toHaveURL("/sign-up");
  await expect(page.getByLabel("סיסמה")).toHaveAccessibleDescription("הסיסמה צריכה לפחות 8 תווים.");
  await expect(page.getByLabel("מייל")).toHaveValue(email);

  await page.goto("/sign-in");
  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("seven-c");
  await page.getByRole("button", { name: "להתחברות" }).click();
  // Next.js adds an alert of its own for page changes, outside main.
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("המייל או הסיסמה לא נכונים.");
});

test("AC1.2 an email that already has an account is named", async ({ page }, info) => {
  const email = newEmail("twice", info);
  await fillParent(page, email);
  await create(page);
  await expect(page).toHaveURL("/home");
  await page.getByRole("button", { name: "יציאה" }).click();
  await fillParent(page, email);
  await create(page);
  await expect(page.getByLabel("מייל")).toHaveAccessibleDescription("כבר יש חשבון עם המייל הזה.");
});

test("AC1.4 a babysitter younger than 18 is told why, and no account is created", async ({ page }, info) => {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).split("-").map(Number);
  const year = String(today[0] - 17);
  await fillBabysitter(page, newEmail("young", info), { day: "1", month: "1", year });
  await create(page);
  await expect(page).toHaveURL("/sign-up");
  await expect(page.getByRole("group", { name: "תאריך לידה" })).toHaveAccessibleDescription(
    "אפשר להירשם כבייביסיטר רק מגיל 18.",
  );
});

test("AC1.1 a signed-up parent signs out and signs in again", async ({ page }, info) => {
  const email = newEmail("again", info);
  await fillParent(page, email);
  await create(page);
  await page.getByRole("button", { name: "יציאה" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/home");
  await expect(page).toHaveURL("/sign-in");

  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByRole("button", { name: "להתחברות" }).click();
  await expect(page).toHaveURL("/home");
  await expect(page.getByRole("heading", { name: "שלום Dana" })).toBeVisible();
});

test("AC5.1 the sign-up page fits a phone without scrolling sideways", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("בייביסיטר", { exact: true }).check();
  const { content, screen } = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    screen: document.documentElement.clientWidth,
  }));
  expect(content).toBeLessThanOrEqual(screen);
});
