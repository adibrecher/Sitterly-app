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
const edit = (page: Page) => page.getByRole("button", { name: "עריכה" }).click();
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
  await edit(page);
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
  await expect(page.getByRole("group", { name: "עיר לעבודה" })).toHaveAccessibleDescription("ניתן לבחור יותר מאחת חסרה לפחות עיר אחת");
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
  await edit(page);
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
  await edit(page);
  await addCity(page, "חולון");
  await page.getByText("שכונות בחולון").click();
  await expect(page.getByLabel("קריית שרת")).not.toBeChecked();
});

test("AC2.8 required fields are marked, and until they are saved every screen leads to the profile", async ({ page }, info) => {
  const email = await newSitter(page, info);
  for (const label of ["עיר לעבודה", "שנות ניסיון", "₪ לשעה", "תיאור קצר"]) {
    await expect(page.getByText(`${label} *`, { exact: true })).toBeVisible();
  }
  for (const path of ["/", "/search", "/search/results", "/sign-up", "/sign-in", "/received", "/requests"]) {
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
  await edit(page);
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
  await edit(page);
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
  await edit(page);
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
  await edit(page);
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

test("AC2.10 a saved profile is shown as text, without fields and without a save button", async ({ page }, info) => {
  await newSitter(page, info);
  // The first time, there is only the large save button, after the fields.
  await expect(page.getByRole("button", { name: "עריכה" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "ביטול" })).toHaveCount(0);
  const large = (await page.getByRole("button", { name: "שמירה" }).boundingBox())!;
  const last = (await page.getByLabel("תיאור קצר").boundingBox())!;
  expect(large.width).toBe(last.width);
  expect(large.y).toBeGreaterThan(last.y);
  await fillProfile(page);
  await addCity(page, "בת ים");
  await page.getByText("שכונות בחולון").click();
  await page.getByLabel("קריית שרת").check();
  await page.getByLabel("נאות רחל").check();
  await save(page);
  await saved(page);
  await expect(page.getByRole("button", { name: "עריכה" })).toBeFocused();

  const shown = async () => {
    await expect(page.getByRole("textbox")).toHaveCount(0);
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "שמירה" })).toHaveCount(0);
    await expect(page.getByText("שדות עם * הם חובה.")).toHaveCount(0);
    const main = page.getByRole("main");
    await expect(main.locator("dl")).toHaveText(/ערים.*חולון.*ניסיון.*5 שנים.*לשעה.*50 ₪/);
    await expect(main.locator("dl")).toContainText("בת ים");
    await expect(main.getByText("סבלנית ואוהבת ילדים.")).toBeVisible();
    await expect(main.getByText(/^שכונות בחולון: /)).toContainText("קריית שרת");
    await expect(main.getByText(/^שכונות בחולון: /)).toContainText("נאות רחל");
    await expect(main.getByText(/^שכונות בבת ים/)).toHaveCount(0);
    await expect(main.getByText("Noa Invented", { exact: true })).toBeVisible();
  };
  await shown();
  await page.reload();
  await shown();
  await expect(page.getByText("הפרופיל נשמר.")).toHaveCount(0);
});

test("AC2.10 edit becomes save in the same place, away from the name, and saving returns to the text", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await save(page);
  await saved(page);
  await page.reload();
  const editButton = page.getByRole("button", { name: "עריכה" });
  const saveButton = page.getByRole("button", { name: "שמירה" });
  const title = page.getByRole("heading", { name: "הפרטים שלי" });
  // The left edge and the distance from the title: the header above grows by a line while editing.
  const place = async (button: Locator) => {
    const [box, from] = [(await button.boundingBox())!, (await title.boundingBox())!];
    return { left: Math.round(box.x), height: Math.round(box.height), down: Math.round(box.y - from.y) };
  };
  const before = await place(editButton);
  await edit(page);
  const name = (await page.getByText(/^Noa Invented, גיל/).boundingBox())!;
  expect((await saveButton.boundingBox())!.y).toBeGreaterThan(name.y + name.height);
  await expect(editButton).toHaveCount(0);
  await expect(saveButton).toHaveCount(1);
  expect(await place(saveButton)).toEqual(before);
  await expect(page.getByText("שדות עם * הם חובה.")).toBeVisible();

  await page.getByLabel("₪ לשעה").fill("65");
  await saveButton.click();
  await saved(page);
  await expect(page.getByText("65 ₪")).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("65 ₪")).toBeVisible();
});

test("AC2.10 cancelling an edit saves nothing, and the old details and messages are gone the next time", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await save(page);
  await saved(page);
  await edit(page);
  await page.getByLabel("₪ לשעה").fill("999");
  await page.getByLabel("ענן").check();
  await page.getByRole("button", { name: "הסרת חולון" }).click();
  await save(page);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("הפרופיל לא נשמר. יש לתקן את השדות המסומנים.");
  await expect(page.getByLabel("₪ לשעה")).toHaveValue("999");

  await page.getByRole("button", { name: "ביטול" }).click();
  await expect(page.getByText("50 ₪")).toBeVisible();
  await expect(page.getByText("הפרופיל נשמר.")).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "עריכה" })).toBeFocused();
  await edit(page);
  await expect(page.getByLabel("₪ לשעה")).toHaveValue("50");
  await expect(page.getByLabel("₪ לשעה")).toHaveAccessibleDescription("");
  await expect(page.getByLabel("כוכב")).toBeChecked();
  await expect(page.getByRole("button", { name: "הסרת חולון" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);

  // Also a change that could be saved.
  await page.getByLabel("₪ לשעה").fill("65");
  await page.getByRole("button", { name: "ביטול" }).click();
  await expect(page.getByText("50 ₪")).toBeVisible();
  await page.reload();
  await expect(page.getByText("50 ₪")).toBeVisible();
});

test("AC2.10 the save button stays in sight while scrolling, and a field to fix is not hidden behind it", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await save(page);
  await saved(page);
  await edit(page);
  await page.getByText("שכונות בחולון").click();
  await page.getByLabel("תיאור קצר").fill("");
  await page.getByLabel("שכונה אחרת בחולון").scrollIntoViewIfNeeded();
  const saveButton = page.getByRole("button", { name: "שמירה" });
  await expect(saveButton).toBeInViewport({ ratio: 1 });
  await saveButton.click();
  const field = page.getByLabel("תיאור קצר");
  await expect(field).toBeFocused();
  await expect(page.getByRole("main").getByRole("alert")).toBeInViewport({ ratio: 1 });
  // What is drawn at the top edge of the field is the field itself.
  expect(
    await field.evaluate((element) => {
      const { left, top, width } = element.getBoundingClientRect();
      return document.elementFromPoint(left + width / 2, top + 4) === element;
    }),
  ).toBe(true);
});

test("AC2.10 when the connection is lost while saving an edit, the fields stay open", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await save(page);
  await saved(page);
  await edit(page);
  await page.getByLabel("₪ לשעה").fill("70");
  await page.context().setOffline(true);
  await save(page);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("לא הצלחנו לשמור את הפרופיל. אפשר לנסות שוב.");
  await expect(page.getByLabel("₪ לשעה")).toHaveValue("70");
  // The same failure again after cancelling is told again.
  await page.getByRole("button", { name: "ביטול" }).click();
  await edit(page);
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await page.getByLabel("₪ לשעה").fill("70");
  await save(page);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("לא הצלחנו לשמור את הפרופיל. אפשר לנסות שוב.");
  await page.context().setOffline(false);
  await save(page);
  await saved(page);
  await expect(page.getByText("70 ₪")).toBeVisible();
});

test("AC2.10 a double click on edit only opens the fields", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  await save(page);
  await saved(page);
  await page.reload();
  await page.getByRole("button", { name: "עריכה" }).dblclick();
  await expect(page.getByLabel("₪ לשעה")).toBeVisible();
  // A save would close the fields after its answer. Free hours wait behind it, so they show when it is over.
  await page.getByRole("button", { name: "הוספת שעות" }).click();
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByText("חסרה שעת סיום")).toBeVisible();
  await expect(page.getByLabel("₪ לשעה")).toBeVisible();
});

test("AC5.1 a saved profile and its editing fit a phone without scrolling sideways", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Only the phone width can show sideways scrolling.");
  const fits = async () => {
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: document.documentElement.clientWidth,
    }));
    expect(content).toBeLessThanOrEqual(screen);
  };
  await newSitter(page, info);
  await fillProfile(page);
  for (const { name } of cities.filter(({ name }) => name !== "חולון")) await addCity(page, name);
  await page.getByLabel("תיאור קצר").fill("א".repeat(300));
  await save(page);
  await saved(page);
  await fits();
  await edit(page);
  await fits();
});

test("AC2.1 a save pressed before the page is ready keeps what was typed, and out of the address", async ({ page }, info) => {
  await newSitter(page, info);
  let ready = () => {};
  const wait = new Promise<void>((resolve) => (ready = resolve));
  await page.route("**/*.js*", async (route) => {
    await wait;
    await route.continue();
  });
  await page.reload({ waitUntil: "commit" });
  await page.getByLabel("תיאור קצר").fill("סבלנית.");
  await save(page);
  ready();
  await expect(page.getByText("חסר מחיר לשעה")).toBeVisible();
  await expect(page.getByLabel("תיאור קצר")).toHaveValue("סבלנית.");
  await expect(page).toHaveURL("/profile");
});

test("AC2.10 the message that the profile was saved goes away by itself, each time", async ({ page }, info) => {
  await newSitter(page, info);
  await fillProfile(page);
  for (let time = 0; time < 2; time++) {
    if (time > 0) await edit(page);
    await save(page);
    await saved(page);
    await page.waitForTimeout(4000); // long enough to read it
    await saved(page);
    await expect(page.getByText("הפרופיל נשמר.")).toHaveCount(0, { timeout: 2000 });
    await expect(page.getByRole("button", { name: "עריכה" })).toBeFocused();
  }
});

test("AC2.6 a saved profile shows both names inside the badge, in the center, and the age beside the other details", async ({ page }, info) => {
  await fillBabysitter(page, newEmail("noa", info), { day: "1", month: "1", year: "2000" });
  await page.getByLabel("שם פרטי").fill("אלכסנדרה-מרים");
  await page.getByLabel("שם משפחה").fill("כהן-רוזנבלום-אברהמי");
  await create(page);
  await expect(page).toHaveURL("/profile");
  await fillProfile(page);
  for (const shape of ["כוכב", "ענן", "לב"]) {
    if (shape !== "כוכב") await edit(page);
    await page.getByRole("radio", { name: shape, exact: true }).check();
    await save(page);
    await saved(page);
    const names = page.getByRole("main").getByText("אלכסנדרה-מרים כהן-רוזנבלום-אברהמי", { exact: true });
    await expect(names).toBeVisible();
    await expect(page.getByText("כהן-רוזנבלום-אברהמי", { exact: true })).toHaveCount(1);
    // No part of a name is cut.
    for (const name of await names.locator("span").all()) {
      expect(await name.evaluate((line) => line.scrollWidth - line.clientWidth)).toBeLessThanOrEqual(0);
    }
    const [text, badge] = [(await names.boundingBox())!, (await page.getByRole("main").locator("svg").boundingBox())!];
    expect(text.x).toBeGreaterThanOrEqual(badge.x);
    expect(text.x + text.width).toBeLessThanOrEqual(badge.x + badge.width);
    expect(text.y).toBeGreaterThanOrEqual(badge.y);
    expect(text.y + text.height).toBeLessThanOrEqual(badge.y + badge.height);
    // On a computer her details are a card beside the free hours, and the badge is in its center (AC5.3).
    const around =
      info.project.name === "phone"
        ? { x: 0, width: await page.evaluate(() => document.documentElement.clientWidth) }
        : (await page.getByRole("region", { name: "הפרטים שלי" }).boundingBox())!;
    expect(Math.abs(badge.x + badge.width / 2 - (around.x + around.width / 2))).toBeLessThanOrEqual(1);
  }
  const year = Number(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }).slice(0, 4));
  await expect(page.getByRole("main").locator("dl")).toHaveText(new RegExp(`גיל\\s*${year - 2000}`));
});
