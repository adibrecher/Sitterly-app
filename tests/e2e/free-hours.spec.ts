import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { create, field, fillBabysitter, monthName, newEmail, nextMonth, pick, pickTimes } from "./people";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

async function newSitter(page: Page, info: TestInfo) {
  await fillBabysitter(page, newEmail("noa", info), { day: "1", month: "1", year: "2000" });
  await create(page);
  await expect(page).toHaveURL("/profile");
  await page.getByRole("button", { name: "הוספת שעות" }).click();
}

const add = (page: Page) => page.getByRole("button", { name: "הוספה", exact: true }).click();

test("AC2.2 a babysitter adds free hours, sees them after reloading, and deletes them", async ({ page }, info) => {
  await newSitter(page, info);
  await pickTimes(page, "20:00", "00:30");
  await add(page);
  const hours = new RegExp(`^יום .+ 10\\.${nextMonth() + 1}, 20:00 עד 00:30 למחרת$`);
  await expect(page.getByText(hours)).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "השעות נוספו." })).toBeVisible();
  await page.reload();
  await expect(page.getByText(hours)).toBeVisible();
  await page.getByRole("button", { name: /^מחיקת / }).click();
  await expect(page.getByText(hours)).toHaveCount(0);
  await expect(page.getByText("עוד לא הוספת שעות פנויות.")).toBeVisible();
});

test("AC2.2 missing details are named next to their fields", async ({ page }, info) => {
  await newSitter(page, info);
  await add(page);
  await expect(field(page, "חודש")).toHaveAccessibleDescription("חסר חודש");
  await expect(field(page, "יום")).toHaveAccessibleDescription("חסר יום");
  await expect(field(page, "משעה")).toHaveAccessibleDescription("חסרה שעת התחלה");
  await expect(field(page, "עד שעה")).toHaveAccessibleDescription("חסרה שעת סיום");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("השעות לא נוספו. יש לתקן את השדות המסומנים.");
  await expect(field(page, "חודש")).toBeFocused();
});

test("AC2.2 the form can be closed without adding hours", async ({ page }, info) => {
  await newSitter(page, info);
  await pick(page, "משעה", "20:00");
  await add(page);
  await expect(page.getByText("חסר חודש")).toBeVisible();
  await page.getByRole("button", { name: "ביטול" }).click();
  await expect(field(page, "חודש")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "הוספת שעות" })).toBeFocused();
  await expect(page.getByText("עוד לא הוספת שעות פנויות.")).toBeVisible();
  await page.getByRole("button", { name: "הוספת שעות" }).click();
  await expect(field(page, "משעה")).toHaveText("בחירה");
  await expect(page.getByText("חסר חודש")).toHaveCount(0);
});

test("AC2.3 hours that touch existing ones are refused with an explanation, and the choice stays", async ({ page }, info) => {
  await newSitter(page, info);
  await pickTimes(page, "18:00", "21:00");
  await add(page);
  await expect(page.getByText("השעות נוספו.")).toBeVisible();
  await page.getByRole("button", { name: "הוספת שעות" }).click();
  await pickTimes(page, "21:00", "23:00");
  await add(page);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("השעות האלה חופפות או צמודות לשעות שכבר הוספת.");
  await expect(field(page, "משעה")).toHaveText("21:00");
});

test("AC3.10 each list opens below its field, scrolls, and opens at the chosen value", async ({ page }, info) => {
  await newSitter(page, info);
  await pick(page, "משעה", "20:00");
  await field(page, "משעה").click();
  const list = page.getByRole("listbox", { name: "משעה" });
  await expect(list.getByRole("option", { name: "20:00" })).toBeInViewport();
  await expect(list.getByRole("option", { name: "00:00" })).not.toBeInViewport();
  const [fieldBox, listBox] = [(await field(page, "משעה").boundingBox())!, (await list.boundingBox())!];
  expect(listBox.y).toBeGreaterThanOrEqual(fieldBox.y + fieldBox.height);
  expect(listBox.height).toBeLessThanOrEqual(220);

  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await field(page, "חודש").click();
  await expect(page.getByRole("listbox", { name: "חודש" }).getByRole("option")).toHaveText(
    [0, 1, 2].map((ahead) => monthName(Number(today().slice(5, 7)) - 1 + ahead)),
  );
});

test("AC3.10 choosing another month clears the day", async ({ page }, info) => {
  await newSitter(page, info);
  await field(page, "יום").click();
  await expect(page.getByText("יש לבחור חודש קודם.")).toBeVisible();
  await pickTimes(page, "18:00", "21:00");
  await pick(page, "חודש", monthName(nextMonth() + 1));
  await expect(field(page, "יום")).toHaveText("בחירה");
});

test("AC5.2 free hours can be added with the keyboard", async ({ page }, info) => {
  await newSitter(page, info);
  await expect(field(page, "חודש")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByRole("listbox", { name: "חודש" })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(field(page, "חודש")).toHaveText(monthName(nextMonth()));
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(field(page, "יום")).toHaveText(new RegExp(` 2\\.${nextMonth() + 1}$`));
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.keyboard.press("End");
  await page.keyboard.press("Space");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(field(page, "משעה")).toHaveText("23:30");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(field(page, "עד שעה")).toHaveText("00:00");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByText("השעות נוספו.")).toBeVisible();
});

test("AC5.1 the free hours fit a phone without scrolling sideways", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Only the phone width can show sideways scrolling.");
  await newSitter(page, info);
  await add(page);
  await expect(page.getByText("חסרה שעת סיום")).toBeVisible();
  for (const name of ["חודש", "יום", "משעה", "עד שעה"]) {
    await field(page, name).click();
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: document.documentElement.clientWidth,
    }));
    expect(content, name).toBeLessThanOrEqual(screen);
  }
});

test("AC2.7 adding free hours after a refused save keeps the neighborhoods she marked", async ({ page }, info) => {
  await fillBabysitter(page, newEmail("noa", info), { day: "1", month: "1", year: "2000" });
  await create(page);
  await page.getByRole("button", { name: "הוספת עיר" }).click();
  await page.getByRole("button", { name: "חולון", exact: true }).click();
  await page.getByLabel("שנות ניסיון").fill("5");
  await page.getByLabel("₪ לשעה").fill("50");
  await page.getByLabel("תיאור קצר").fill("סבלנית.");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText("הפרופיל נשמר.")).toBeVisible();
  await page.reload();

  await page.getByRole("button", { name: "עריכה" }).click();
  await page.getByText("שכונות בחולון").click();
  await page.getByLabel("קריית שרת").check();
  await page.getByLabel("תיאור קצר").fill("");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText("חסר תיאור קצר")).toBeVisible();

  await page.getByRole("button", { name: "הוספת שעות" }).click();
  await pickTimes(page, "18:00", "21:00");
  await add(page);
  await expect(page.getByRole("button", { name: /^מחיקת / })).toBeVisible();
  await expect(page.getByLabel("קריית שרת")).toBeChecked();
  await page.getByRole("button", { name: /^מחיקת / }).click();
  await expect(page.getByText("השעות נמחקו.")).toBeVisible();
  await expect(page.getByLabel("קריית שרת")).toBeChecked();
});

test("AC5.2 the keyboard keeps its place when hours are deleted while the form is open", async ({ page }, info) => {
  await newSitter(page, info);
  await pickTimes(page, "18:00", "21:00");
  await add(page);
  await expect(page.getByText("השעות נוספו.")).toBeVisible();
  await page.getByRole("button", { name: "הוספת שעות" }).click();
  await page.getByRole("button", { name: /^מחיקת / }).press("Enter");
  await expect(page.getByText("השעות נמחקו.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "השעות הפנויות שלי" })).toBeFocused();
});

test("AC5.2 when the connection is lost while adding hours, she is told and keeps what she chose", async ({ page }, info) => {
  await newSitter(page, info);
  await pickTimes(page, "18:00", "21:00");
  await page.context().setOffline(true);
  await add(page);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("לא הצלחנו לשמור את השינוי. אפשר לנסות שוב.");
  await expect(field(page, "משעה")).toHaveText("18:00");
  await page.context().setOffline(false);
});

test("AC2.10 free hours are added also while a saved profile is shown as text", async ({ page }, info) => {
  await fillBabysitter(page, newEmail("noa", info), { day: "1", month: "1", year: "2000" });
  await create(page);
  await page.getByRole("button", { name: "הוספת עיר" }).click();
  await page.getByRole("button", { name: "חולון", exact: true }).click();
  await page.getByLabel("שנות ניסיון").fill("0");
  await page.getByLabel("₪ לשעה").fill("50");
  await page.getByLabel("תיאור קצר").fill("סבלנית.");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText("הפרופיל נשמר.")).toBeVisible();
  await page.getByRole("button", { name: "הוספת שעות" }).click();
  await pickTimes(page, "18:00", "21:00");
  await add(page);
  await expect(page.getByText("השעות נוספו.")).toBeVisible();
  await expect(page.getByRole("button", { name: "עריכה" })).toBeVisible();
  await page.getByRole("button", { name: /^מחיקת / }).click();
  await expect(page.getByText("השעות נמחקו.")).toBeVisible();
});

test("AC2.2 the message that hours were added or deleted goes away by itself", async ({ page }, info) => {
  await newSitter(page, info);
  await pickTimes(page, "18:00", "21:00");
  await add(page);
  const goes = async (message: string) => {
    await expect(page.getByText(message)).toBeVisible();
    await page.waitForTimeout(4000); // long enough to read it
    await expect(page.getByText(message)).toBeVisible();
    await expect(page.getByText(message)).toHaveCount(0, { timeout: 2000 });
  };
  await goes("השעות נוספו.");
  await page.getByRole("button", { name: /^מחיקת / }).click();
  await goes("השעות נמחקו.");
});
