import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { create, fillBabysitter, fillParent, newEmail } from "./people";

/** Signs up an invented babysitter, who lands on her profile. */
async function newSitter(page: Page, info: TestInfo) {
  const email = newEmail("noa", info);
  await fillBabysitter(page, email, { day: "1", month: "1", year: "2000" });
  await create(page);
  await expect(page).toHaveURL("/profile");
  return email;
}

async function addCity(page: Page, name: string) {
  await page.getByRole("button", { name: "הוספת עיר" }).click();
  await page.getByRole("button", { name, exact: true }).click();
}

async function fillProfile(page: Page) {
  await addCity(page, "חולון");
  await page.getByLabel("שנות ניסיון").fill("5");
  await page.getByLabel("₪ לשעה").fill("50");
  await page.getByLabel("תיאור קצר").fill("סבלנית ואוהבת ילדים.");
}

const save = (page: Page) => page.getByRole("button", { name: "שמירה" }).click();
const saved = (page: Page) => expect(page.getByRole("status")).toHaveText("הפרופיל נשמר.");

test("AC2.6 the profile shows the name and age from sign-up, and they cannot be edited", async ({ page }, info) => {
  await newSitter(page, info);
  const year = Number(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).slice(0, 4));
  await expect(page.getByText(`Noa Invented, בת ${year - 2000}`)).toBeVisible();
  await expect(page.getByLabel("שם פרטי")).toHaveCount(0);
  await expect(page.getByLabel("שם משפחה")).toHaveCount(0);
});

test("AC2.1 a saved profile is there after reloading", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await addCity(page, "תל אביב");
  await save(page);
  await saved(page);
  await page.reload();
  await expect(page.getByRole("button", { name: "הסרת חולון" })).toBeVisible();
  await expect(page.getByRole("button", { name: "הסרת תל אביב" })).toBeVisible();
  await expect(page.getByLabel("שנות ניסיון")).toHaveValue("5");
  await expect(page.getByLabel("₪ לשעה")).toHaveValue("50");
  await expect(page.getByLabel("תיאור קצר")).toHaveValue("סבלנית ואוהבת ילדים.");
});

test("AC2.1 missing details are named next to their fields, and what was typed stays", async ({ page }, info) => {
  await newSitter(page, info);
  await page.getByLabel("שנות ניסיון").fill("61");
  await save(page);
  await expect(page.getByRole("group", { name: "ערים שאליהן אני מגיעה" })).toHaveAccessibleDescription("חסרה לפחות עיר אחת.");
  await expect(page.getByLabel("שנות ניסיון")).toHaveAccessibleDescription("חסרות שנות ניסיון: מספר שלם בין 0 ל-60.");
  await expect(page.getByLabel("₪ לשעה")).toHaveAccessibleDescription("חסר מחיר לשעה: מספר שלם בין 1 ל-300.");
  await expect(page.getByLabel("תיאור קצר")).toHaveAccessibleDescription("חסר תיאור קצר.");
  await expect(page.getByLabel("שנות ניסיון")).toHaveValue("61");
  await page.reload();
  await expect(page.getByLabel("שנות ניסיון")).toHaveValue("");
});

test("AC2.7 neighborhoods are marked for each city, and removing the city removes them", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await page.getByText("שכונות בחולון").click();
  await page.getByLabel("קריית שרת").check();
  await page.getByLabel("שכונה אחרת בחולון").fill("שכונה חדשה");
  await save(page);
  await saved(page);

  await page.reload();
  await page.getByText("שכונות בחולון").click();
  await expect(page.getByLabel("קריית שרת")).toBeChecked();
  await expect(page.getByLabel("נאות רחל")).not.toBeChecked();
  await expect(page.getByLabel("שכונה אחרת בחולון")).toHaveValue("שכונה חדשה");

  await page.getByRole("button", { name: "הסרת חולון" }).click();
  await expect(page.getByText("שכונות בחולון")).toHaveCount(0);
  await addCity(page, "חיפה");
  await save(page);
  await saved(page);
  await page.reload();
  await addCity(page, "חולון");
  await page.getByText("שכונות בחולון").click();
  await expect(page.getByLabel("קריית שרת")).not.toBeChecked();
});

test("AC2.8 required fields are marked, and until they are saved every screen leads to the profile", async ({ page }, info) => {
  const email = await newSitter(page, info);
  for (const label of ["ערים שאליהן אני מגיעה", "שנות ניסיון", "₪ לשעה", "תיאור קצר"]) {
    await expect(page.getByText(`${label} *`, { exact: true })).toBeVisible();
  }
  for (const path of ["/", "/home", "/sign-up", "/sign-in"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL("/profile");
  }
  await page.getByRole("button", { name: "יציאה" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/sign-in");
  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByRole("button", { name: "להתחברות" }).click();
  await expect(page).toHaveURL("/profile");
});

test("AC1.3 a parent and a visitor cannot open the babysitter's profile screen", async ({ page }, info) => {
  await page.goto("/profile");
  await expect(page).toHaveURL("/sign-in");
  await fillParent(page, newEmail("dana", info));
  await create(page);
  await expect(page).toHaveURL("/home");
  await page.goto("/profile");
  await expect(page).toHaveURL("/home");
});

test("AC2.9 the badge starts as a pink circle, and her choice is saved", async ({ page }, info) => {
  await newSitter(page, info);
  await expect(page.getByLabel("עיגול")).toBeChecked();
  await expect(page.getByLabel("ורוד")).toBeChecked();
  await fillProfile(page);
  await page.getByLabel("ענן").check();
  await page.getByLabel("תכלת").check();
  await save(page);
  await saved(page);
  await page.reload();
  await expect(page.getByLabel("ענן")).toBeChecked();
  await expect(page.getByLabel("תכלת")).toBeChecked();
});

test("AC5.1 the profile fits a phone without scrolling sideways", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Only the phone width can show sideways scrolling.");
  const fits = async () => {
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: document.documentElement.clientWidth,
    }));
    expect(content).toBeLessThanOrEqual(screen);
  };
  await newSitter(page, info);
  await save(page);
  await expect(page.getByText("חסר תיאור קצר.")).toBeVisible();
  await fits();
  await fillProfile(page);
  await addCity(page, "ראשון לציון");
  await page.getByText("שכונות בראשון לציון").click();
  await page.getByRole("button", { name: "הוספת עיר" }).click();
  await fits();
});

test("AC5.2 the whole profile can be filled in with the keyboard", async ({ page }, info) => {
  await newSitter(page, info);
  await page.getByRole("button", { name: "הוספת עיר" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "הסרת תל אביב" })).toBeVisible();
  await page.getByLabel("עיגול").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByLabel("ענן")).toBeChecked();
});
