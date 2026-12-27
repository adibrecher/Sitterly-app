import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { cities } from "../../src/lib/cities";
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
const saved = (page: Page) => expect(page.getByRole("status").filter({ hasText: "הפרופיל נשמר." })).toBeVisible();

test("AC2.6 the profile shows the name and age from sign-up, and they cannot be edited", async ({ page }, info) => {
  await newSitter(page, info);
  const year = Number(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).slice(0, 4));
  await expect(page.getByText(`Noa Invented, גיל ${year - 2000}`)).toBeVisible();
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
  await expect(page.getByRole("group", { name: "עיר לעבודה * (ניתן לבחור יותר מאחת)" })).toHaveAccessibleDescription("חסרה לפחות עיר אחת");
  await expect(page.getByLabel("שנות ניסיון")).toHaveAccessibleDescription("חסרות שנות ניסיון: מספר שלם בין 0 ל-60");
  await expect(page.getByLabel("₪ לשעה")).toHaveAccessibleDescription("חסר מחיר לשעה: מספר שלם בין 1 ל-300");
  await expect(page.getByLabel("תיאור קצר")).toHaveAccessibleDescription("חסר תיאור קצר");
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
  await expect(page.getByText("עיר לעבודה * (ניתן לבחור יותר מאחת)", { exact: true })).toBeVisible();
  for (const label of ["שנות ניסיון", "₪ לשעה", "תיאור קצר"]) {
    await expect(page.getByText(`${label} *`, { exact: true })).toBeVisible();
  }
  for (const path of ["/", "/search", "/search/results", "/sign-up", "/sign-in"]) {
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
  await expect(page).toHaveURL("/search");
  await page.goto("/profile");
  await expect(page).toHaveURL("/search");
});

test("AC2.9 the badge starts as a pink star, and her choice is saved", async ({ page }, info) => {
  await newSitter(page, info);
  const shapes = page.getByRole("group", { name: "הצורה שלי" });
  await expect(shapes.getByRole("radio")).toHaveCount(3);
  for (const shape of ["כוכב", "ענן", "לב"]) {
    await expect(shapes.getByRole("radio", { name: shape, exact: true })).toBeVisible();
    const option = shapes.locator("label", { hasText: shape });
    await expect(option.locator("svg > *")).toBeVisible();
    await expect(option.getByText("Noa", { exact: true })).toBeVisible();
  }
  await expect(page.getByLabel("כוכב")).toBeChecked();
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
  await expect(page.getByText("חסר תיאור קצר")).toBeVisible();
  await fits();
  await fillProfile(page);
  await addCity(page, "ראשון לציון");
  await page.getByText("שכונות בראשון לציון").click();
  await page.getByRole("button", { name: "הוספת עיר" }).click();
  await fits();
});

/** Moves with the Tab key, as a keyboard user does, until the element has the focus. */
async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("The Tab key does not reach the element.");
}

test("AC5.2 the whole profile can be filled in and saved with the keyboard", async ({ page }, info) => {
  await newSitter(page, info);
  await tabTo(page, page.getByLabel("כוכב"));
  await page.keyboard.press("ArrowDown");
  await tabTo(page, page.getByLabel("ורוד"));
  await page.keyboard.press("ArrowDown");
  await tabTo(page, page.getByRole("button", { name: "הוספת עיר" }));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByRole("button", { name: "חולון", exact: true }));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByLabel("שנות ניסיון"));
  await page.keyboard.type("5");
  await tabTo(page, page.getByLabel("₪ לשעה"));
  await page.keyboard.type("50");
  await tabTo(page, page.getByLabel("תיאור קצר"));
  await page.keyboard.type("סבלנית.");
  await tabTo(page, page.locator("summary"));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByLabel("קריית שרת"));
  await page.keyboard.press("Space");
  await tabTo(page, page.getByRole("button", { name: "שמירה" }));
  await page.keyboard.press("Enter");
  await saved(page);
  await page.reload();
  await expect(page.getByLabel("ענן")).toBeChecked();
  await expect(page.getByLabel("תכלת")).toBeChecked();
  await expect(page.getByLabel("קריית שרת")).toBeChecked();
});

test("AC5.2 the keyboard keeps its place when all the cities are chosen", async ({ page }, info) => {
  await newSitter(page, info);
  for (const { name } of cities) await addCity(page, name);
  await expect(page.getByRole("button", { name: "הוספת עיר" })).toBeFocused();
  await page.getByRole("button", { name: "הסרת חיפה" }).click();
  await expect(page.getByRole("button", { name: "הוספת עיר" })).toBeFocused();
});

test("AC5.2 while the profile loads, the screen says so in words", async ({ page }, info) => {
  await newSitter(page, info);
  // The server sends these words first, and the profile replaces them.
  expect(await (await page.request.get("/profile")).text()).toContain("טוענים...");
  await page.reload();
  await expect(page.getByLabel("תיאור קצר")).toBeVisible();
  await expect(page.getByText("טוענים...")).toHaveCount(0);
});

test("AC5.2 when the connection is lost while saving, she is told and keeps what she typed", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await page.context().setOffline(true);
  await save(page);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("לא הצלחנו לשמור את הפרופיל. אפשר לנסות שוב.");
  await expect(page.getByLabel("תיאור קצר")).toHaveValue("סבלנית ואוהבת ילדים.");
  await page.context().setOffline(false);
  await save(page);
  await saved(page);
});

test("AC2.7 a city that is removed and added again before saving starts without neighborhoods", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await page.getByText("שכונות בחולון").click();
  await page.getByLabel("קריית שרת").check();
  await save(page);
  await saved(page);
  await page.getByRole("button", { name: "הסרת חולון" }).click();
  await addCity(page, "חולון");
  await page.getByText("שכונות בחולון").click();
  await expect(page.getByLabel("קריית שרת")).not.toBeChecked();
});

test("AC2.7 a typed name that is on the list is marked on the list after saving", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await page.getByText("שכונות בחולון").click();
  await page.getByLabel("שכונה אחרת בחולון").fill("קריית-שרת");
  await save(page);
  await saved(page);
  await expect(page.getByLabel("קריית שרת")).toBeChecked();
  await expect(page.getByLabel("שכונה אחרת בחולון")).toHaveValue("");
});

test("AC2.7 a neighborhood to fix is shown each time, also if its list was closed", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await page.getByText("שכונות בחולון").click();
  await page.getByLabel("שכונה אחרת בחולון").fill("א".repeat(41));
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.getByText("שכונות בחולון").click(); // closes it
    await expect(page.getByLabel("שכונה אחרת בחולון")).toBeHidden();
    await save(page);
    await expect(page.getByLabel("שכונה אחרת בחולון")).toBeFocused();
    await expect(page.getByLabel("שכונה אחרת בחולון")).toHaveAccessibleDescription("שם השכונה ארוך מדי: עד 40 תווים.");
  }
  // Added again, the city starts clean, without the old message.
  await page.getByRole("button", { name: "הסרת חולון" }).click();
  await addCity(page, "חולון");
  await page.getByText("שכונות בחולון").click();
  await expect(page.getByLabel("שכונה אחרת בחולון")).toHaveAccessibleDescription("");
});
