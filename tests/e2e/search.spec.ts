import { expect, test, type Page } from "@playwright/test";
import { field, freeSitter, newParent, nextMonthDay, pick, pickTimes } from "./people";

const search = (page: Page) => page.getByRole("button", { name: "חיפוש", exact: true }).click();
const card = (page: Page, name: string) => page.getByRole("listitem").filter({ hasText: name });
/** A first name that no other test uses, because all of them search the same database. */
const unique = (name: string) => name + Array.from({ length: 5 }, () => "אבגדהוזחטיכלמנס"[Math.floor(Math.random() * 15)]).join("");

test("AC3.4 missing details are named next to their fields, and the search does not run", async ({ page }, info) => {
  await newParent(page, info);
  await search(page);
  const missing = { עיר: "חסרה עיר", חודש: "חסר חודש", יום: "חסר יום", משעה: "חסרה שעת התחלה", "עד שעה": "חסרה שעת סיום" };
  for (const [name, message] of Object.entries(missing)) {
    await expect(field(page, name), name).toHaveAccessibleDescription(message);
    await expect(page.getByText(`${name} *`, { exact: true })).toBeVisible();
  }
  await expect(field(page, "שכונה")).toHaveAccessibleDescription("");
  await expect(field(page, "עיר")).toBeFocused();
  await expect(page).toHaveURL(/\/search(\?|$)/);
});

test("AC3.1 AC3.2 AC2.9 a parent finds who is free, opens the profile, and gets nothing private", async ({ page }, info) => {
  const [cheap, dear] = [unique("דנה"), unique("מאיה")];
  await freeSitter(info, { name: dear, rate: 60, neighborhood: "שכונה סודית" });
  await freeSitter(info, { name: cheap, rate: 45 });
  await newParent(page, info);

  // Everything the server sends from here on.
  const sent: Promise<string>[] = [];
  page.on("response", (response) => {
    if (response.url().startsWith("http://localhost:3000/search")) sent.push(response.text().catch(() => ""));
  });
  await pick(page, "עיר", "חולון");
  await pickTimes(page, "20:00", "23:00");
  await search(page);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^נמצאו \d+ התאמות$/);
  await expect(page.getByText(/^חולון, יום .+, 20:00 עד 23:00$/)).toBeVisible();
  const result = card(page, cheap);
  // The badge she chose: a cloud, in light blue.
  const cloud = page.getByRole("main").locator("svg path");
  await expect(result.locator("svg path")).toHaveCSS("fill", "rgb(207, 228, 241)");
  await expect(result.locator("svg path")).toHaveAttribute("d", /^M28 75/);
  await expect(result).toContainText("45 ₪ לשעה");
  await expect(result).toContainText(/גיל 2\d, 3 שנות ניסיון/);
  await expect(result).toContainText("ערים: חולון, בת ים");
  const names = await page.getByRole("listitem").getByRole("heading").allTextContents();
  expect(names.filter((name) => [cheap, dear].includes(name))).toEqual([cheap, dear]);

  await page.getByRole("link", { name: `לפרופיל של ${dear}` }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`הפרופיל של ${dear}`);
  const main = page.getByRole("main");
  await expect(main.getByRole("term")).toHaveText(["ערים", "גיל", "ניסיון", "לשעה"]);
  await expect(cloud).toHaveCSS("fill", "rgb(207, 228, 241)");
  await expect(cloud).toHaveAttribute("d", /^M28 75/);
  for (const text of ["60 ₪", "3 שנים", "חולון, בת ים", "סטודנטית לחינוך."]) await expect(main).toContainText(text);
  await expect(main.getByText(/^חולון, יום .+, 20:00 עד 23:00$/)).toBeVisible();
  await page.reload();
  await expect(main).toContainText("60 ₪");

  const everything = (await Promise.all(sent)).join("\n");
  expect(everything).toContain(dear);
  for (const hidden of ["0500000003", "Hidden-name", "2001-02-03", "שכונה סודית"]) expect(everything).not.toContain(hidden);
});

test("AC3.3 with no results, the screen says so and suggests what to change", async ({ page }, info) => {
  await newParent(page, info);
  await pick(page, "עיר", "באר שבע");
  await pickTimes(page, "03:00", "04:00");
  await search(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("לא נמצאו התאמות");
  await expect(page.getByText("אפשר לנסות שעות אחרות או עיר אחרת.")).toBeVisible();
  await page.getByRole("link", { name: "לשינוי החיפוש" }).click();
  await expect(field(page, "עיר")).toHaveText("באר שבע");
});

test("AC3.9 a neighborhood is chosen from the city's list or typed, and puts those who marked it first", async ({ page }, info) => {
  const [cheap, dear] = [unique("רוני"), unique("נועה")];
  await freeSitter(info, { name: cheap, rate: 40, day: 12 });
  await freeSitter(info, { name: dear, rate: 70, day: 12, neighborhood: "נווה מומצאת" });
  await newParent(page, info);

  await field(page, "שכונה").click();
  await expect(page.getByText("יש לבחור עיר קודם.")).toBeVisible();
  await pick(page, "עיר", "חולון");
  await pick(page, "שכונה", "קריית שרת");
  // Another city has other neighborhoods.
  await pick(page, "עיר", "חיפה");
  await expect(field(page, "שכונה")).toHaveText("לא משנה");
  await pick(page, "עיר", "חולון");
  await pick(page, "שכונה", "אחרת");
  await page.getByLabel("שם השכונה").fill("נווה-מומצאת");
  await pickTimes(page, "20:00", "23:00", 12);
  await search(page);

  await expect(card(page, dear)).toBeVisible();
  const names = await page.getByRole("listitem").getByRole("heading").allTextContents();
  expect(names.filter((name) => [cheap, dear].includes(name))).toEqual([dear, cheap]);

  await page.getByRole("link", { name: "חזרה לחיפוש" }).click();
  await expect(page.getByLabel("שם השכונה")).toHaveValue("נווה-מומצאת");
});

test("AC3.4 going back to the search keeps the form filled, by the link and by the browser", async ({ page }, info) => {
  await newParent(page, info);
  await pick(page, "עיר", "חולון");
  await pick(page, "שכונה", "מולדת");
  await pickTimes(page, "20:00", "23:00");
  const filled = async () => {
    for (const [name, value] of Object.entries({ עיר: "חולון", שכונה: "מולדת", משעה: "20:00", "עד שעה": "23:00" })) {
      await expect(field(page, name), name).toHaveText(value);
    }
    await expect(field(page, "יום")).toHaveText(/ 10\.\d+$/);
  };
  await search(page);
  await expect(page).toHaveURL(/\/search\/results\?/);
  await page.goBack();
  await filled();
  await search(page);
  await page.getByRole("link", { name: "חזרה לחיפוש" }).click();
  await filled();
});

test("AC3.4 AC3.10 an address with details that cannot be searched explains it", async ({ page }, info) => {
  await newParent(page, info);
  const good = { city: "holon", day: nextMonthDay(10), start: "20:00", end: "23:00" };
  const cases = [
    { wrong: { start: "20:15" }, problem: "חסרה שעת התחלה" },
    { wrong: { day: "2020-01-01" }, problem: "היום הזה כבר עבר." },
    { wrong: { city: "eilat" }, problem: "חסרה עיר" },
    { wrong: { end: "" }, problem: "חסרה שעת סיום" },
  ];
  for (const { wrong, problem } of cases) {
    await page.goto(`/search/results?${new URLSearchParams({ ...good, ...wrong })}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("החיפוש לא הושלם");
    await expect(page.getByText(problem, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "לשינוי החיפוש" })).toBeVisible();
  }
});

test("AC3.1 a profile of someone who is no longer in the results does not open, and says so", async ({ page }, info) => {
  const name = unique("תמר");
  const client = await freeSitter(info, { name, rate: 50, day: 14 });
  await newParent(page, info);
  await pick(page, "עיר", "בת ים");
  await pickTimes(page, "20:00", "23:00", 14);
  await search(page);
  await expect(card(page, name)).toBeVisible();

  const { data } = await client.from("availability").select("id").single();
  expect((await client.rpc("delete_free_hours", { hours_id: data!.id })).error).toBeNull();
  await page.getByRole("link", { name: `לפרופיל של ${name}` }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("הפרופיל לא זמין");
  await expect(page.getByText("הפרופיל הזה כבר לא מופיע בתוצאות החיפוש.")).toBeVisible();
  await page.getByRole("link", { name: "חזרה לתוצאות" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/התאמ/);
  await expect(card(page, name)).toHaveCount(0);
});

test("AC1.3 a visitor cannot open the search screens", async ({ page }) => {
  for (const path of ["/search", "/search/results", `/search/${crypto.randomUUID()}`]) {
    await page.goto(path);
    await expect(page, path).toHaveURL("/sign-in");
  }
});

test("AC5.2 when the connection is lost, the parent is told and keeps what was chosen", async ({ page }, info) => {
  await newParent(page, info);
  await pick(page, "עיר", "חולון");
  await pickTimes(page, "20:00", "23:00");
  await page.context().setOffline(true);
  await search(page);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("לא הצלחנו לחפש. אפשר לנסות שוב.");
  await expect(field(page, "עיר")).toHaveText("חולון");
  await page.context().setOffline(false);
  await search(page);
  await expect(page).toHaveURL(/\/search\/results\?/);
});

test("AC5.2 a whole search with the keyboard", async ({ page }, info) => {
  const name = unique("יעל");
  await freeSitter(info, { name, rate: 50, day: 16 });
  await newParent(page, info);
  const choose = async (label: string, downs: number) => {
    await expect(field(page, label)).toBeFocused();
    await page.keyboard.press("Enter");
    for (let i = 0; i < downs; i++) await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
  };
  await field(page, "עיר").focus();
  await choose("עיר", 3);
  await choose("שכונה", 1);
  await choose("חודש", 1);
  await choose("יום", 15);
  await choose("משעה", 40);
  await choose("עד שעה", 46);
  await page.keyboard.press("Enter");
  await expect(card(page, name)).toBeVisible();
  await page.getByRole("link", { name: `לפרופיל של ${name}` }).press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`הפרופיל של ${name}`);
});

test("AC5.1 the search screens fit a phone without scrolling sideways", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Only the phone width can show sideways scrolling.");
  const fits = async (what: string) => {
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: document.documentElement.clientWidth,
    }));
    expect(content, what).toBeLessThanOrEqual(screen);
  };
  const name = "Alexandra-Josephine-" + crypto.randomUUID().slice(0, 8);
  await freeSitter(info, { name, rate: 300, day: 18 });
  await newParent(page, info);
  await search(page);
  await expect(page.getByText("חסרה עיר")).toBeVisible();
  await fits("messages");
  await pick(page, "עיר", "חולון");
  await pick(page, "שכונה", "אחרת");
  await fits("typed neighborhood");
  await pickTimes(page, "20:00", "23:00", 18);
  await search(page);
  await expect(card(page, name)).toBeVisible();
  await fits("results");
  await page.getByRole("link", { name: `לפרופיל של ${name}` }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`הפרופיל של ${name}`);
  await fits("profile");
});
