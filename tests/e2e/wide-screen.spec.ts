import { expect, type Locator, type Page, test } from "@playwright/test";
import { create, fillBabysitter, freeSitter, newEmail, newParent, pick, pickTimes, unique } from "./people";

const signOut = (page: Page) => page.getByRole("button", { name: "יציאה" });
const menu = (page: Page) => page.getByRole("navigation", { name: "ניווט ראשי" });
const drawing = (page: Page) => page.locator('img[src*="welcome"]:visible');

async function box(what: Locator) {
  await expect(what).toBeVisible();
  return (await what.boundingBox())!;
}

/** The first is on the right of the second, and they share a row. */
async function expectBeside(right: Locator, left: Locator) {
  const [first, second] = [await box(right), await box(left)];
  expect(first.x).toBeGreaterThanOrEqual(second.x + second.width);
  expect(first.y).toBeLessThan(second.y + second.height);
  expect(second.y).toBeLessThan(first.y + first.height);
}

async function expectMenuOnTop(page: Page) {
  const bar = await box(menu(page));
  const title = await box(page.getByRole("heading", { level: 1 }));
  expect(bar.y + bar.height).toBeLessThanOrEqual(title.y);
  await expectBeside(page.getByText("Sitterly", { exact: true }), menu(page));
  await expectBeside(menu(page), signOut(page)); // the only one in sight
}

/** Checks that nothing is cut at the narrowest computer width either. */
async function expectNoSideways(page: Page) {
  const { width, height } = page.viewportSize()!;
  for (const one of [1024, width]) {
    await page.setViewportSize({ width: one, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
}

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "computer", "These tests set the width of the window themselves.");
});

for (const path of ["/", "/sign-up", "/sign-in"]) {
  test(`AC5.3 ${path} has the drawing on the left of a wide window`, async ({ page }) => {
    await page.goto(path);
    for (const width of [1280, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      // On the welcome screen the drawing is part of the main content.
      const words = path === "/" ? page.getByRole("heading", { level: 1 }) : page.getByRole("main");
      await expectBeside(words, drawing(page));
      await expectNoSideways(page);
    }
  });
}

test("AC5.3 the parent's screens use the width of a computer", async ({ page }, info) => {
  const neighborhood = unique("רחבה");
  const names = Array.from({ length: 4 }, () => unique("ר"));
  for (const [index, name] of names.entries()) await freeSitter(info, { name, rate: 40 + index, neighborhood });
  await newParent(page, info);

  await expectMenuOnTop(page);
  await expectBeside(page.getByRole("combobox", { name: "חודש" }), page.getByRole("combobox", { name: "עד שעה" }));
  await expectBeside(page.getByRole("combobox", { name: "עיר" }), drawing(page));
  await expectNoSideways(page);

  await pick(page, "עיר", "חולון");
  await pick(page, "שכונה", "אחרת");
  await page.getByLabel("שם השכונה").fill(neighborhood);
  await pickTimes(page, "19:00", "22:00");
  await page.getByRole("button", { name: "חיפוש" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /^נמצאו \d+ התאמות$/ })).toBeVisible();
  await expectMenuOnTop(page);
  const results = page.getByRole("main").getByRole("listitem");
  await expectBeside(results.nth(0), results.nth(1));
  await expectBeside(results.nth(1), results.nth(2));
  expect((await box(results.nth(3))).y).toBeGreaterThan((await box(results.nth(0))).y);
  await expectNoSideways(page);
  const address = page.url();

  for (const name of names.slice(0, 2)) {
    await page.goto(address);
    await page.getByRole("link", { name: `לפרופיל של ${name}` }).click();
    await expectBeside(page.getByText("אוהבת לקרוא סיפורים."), page.getByRole("button", { name: "שליחת בקשה" }).locator(".."));
    await expectMenuOnTop(page);
    await expectNoSideways(page);
    await page.getByRole("button", { name: "שליחת בקשה" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "הבקשות שלי" })).toBeVisible();
  }

  await expectMenuOnTop(page);
  const requests = page.getByRole("main").getByRole("listitem");
  await expectBeside(requests.nth(0), requests.nth(1));
  await expectNoSideways(page);
});

test("AC5.3 the babysitter's screens use the width of a computer", async ({ page }, info) => {
  await freeSitter(info, { name: "Noa", rate: 45, email: newEmail("wide", info) }).then(async (client) => {
    const { data } = await client.auth.getUser();
    await page.goto("/sign-in");
    await page.getByLabel("מייל").fill(data.user!.email!);
    await page.getByLabel("סיסמה").fill("eight-ch");
    await page.getByRole("button", { name: "להתחברות" }).click();
  });
  await expect(page.getByRole("heading", { level: 1, name: "בקשות שקיבלתי" })).toBeVisible();
  await expectMenuOnTop(page);
  await menu(page).getByRole("link", { name: "הפרופיל והשעות שלי" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "הפרופיל שלי" })).toBeVisible();
  await expectMenuOnTop(page);
  const hours = page.getByRole("region", { name: "השעות הפנויות שלי" });
  await expectBeside(page.getByRole("heading", { name: "הפרטים שלי" }), hours);
  await expectNoSideways(page);

  // While editing, the row with the save button stays in sight below the bar.
  await page.getByRole("button", { name: "עריכה" }).click();
  await expectBeside(page.getByRole("heading", { name: "הפרטים שלי" }), hours);
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.getByLabel("תיאור קצר").scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 600);
  const save = page.getByRole("button", { name: "שמירה" });
  const bar = await box(menu(page).locator("../..")); // the whole bar, not only the menu in it
  expect((await box(save)).y).toBeGreaterThanOrEqual(bar.y + bar.height);

  // A field that is behind that row moves out of it when the keyboard reaches it.
  const field = page.getByLabel("שנות ניסיון");
  const row = save.locator("..");
  await field.evaluate((input) => window.scrollBy({ top: input.getBoundingClientRect().top - 95, behavior: "instant" }));
  expect((await box(field)).y).toBeLessThan((await box(row)).y + (await box(row)).height);
  await page.getByLabel("₪ לשעה").evaluate((input: HTMLElement) => input.focus({ preventScroll: true }));
  await page.keyboard.press("Shift+Tab");
  await expect(field).toBeFocused();
  expect((await box(field)).y).toBeGreaterThanOrEqual((await box(row)).y + (await box(row)).height);
});

test("AC5.3 the first profile has no menu yet, and still has one sign-out button", async ({ page }, info) => {
  await fillBabysitter(page, newEmail("first", info), { day: "3", month: "2", year: "2001" });
  await create(page);
  await expect(page).toHaveURL("/profile");
  await expect(menu(page)).toHaveCount(0);
  const title = await box(page.getByRole("heading", { level: 1 }));
  expect((await box(signOut(page))).y).toBeLessThan(title.y);
  await signOut(page).click();
  await expect(page).toHaveURL("/");
});

test("AC5.3 a window narrower than 1024 pixels keeps the phone layout", async ({ page }, info) => {
  await page.setViewportSize({ width: 1023, height: 800 });
  await newParent(page, info);
  const bar = await box(menu(page));
  expect(bar.y + bar.height).toBeGreaterThan(780);
  await expect(drawing(page)).toHaveCount(0);
  const [month, end] = [page.getByRole("combobox", { name: "חודש" }), page.getByRole("combobox", { name: "עד שעה" })];
  expect((await box(end)).y).toBeGreaterThan((await box(month)).y);
  expect((await box(signOut(page))).y).toBeGreaterThan((await box(end)).y);
  // The same screen, in a window that is wide enough.
  await page.setViewportSize({ width: 1024, height: 800 });
  await expectMenuOnTop(page);
  await expectNoSideways(page);
});
