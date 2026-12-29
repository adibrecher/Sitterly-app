import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("S1 shows the name and says in short what Sitterly does", async ({ page }) => {
  await expect(page).toHaveTitle("Sitterly");
  await expect(page.getByRole("heading", { level: 1, name: "מוצאים בייביסיטר בלי לשאול את כל השכונה." })).toBeVisible();
  await expect(page.getByText("Sitterly", { exact: true })).toBeVisible();
  await expect(page.getByText("מחפשים, שולחים בקשה, ויוצאים.", { exact: true })).toBeVisible();
});

test("S1 starts each sentence on a new line", async ({ page }) => {
  const first = await page.getByText("מוצאים בייביסיטר בלי לשאול את כל השכונה.", { exact: true }).boundingBox();
  const second = await page.getByText("מחפשים, שולחים בקשה, ויוצאים.", { exact: true }).boundingBox();
  expect(second!.y).toBeGreaterThanOrEqual(first!.y + first!.height);
});

test("AC5.1 the page is in Hebrew and right to left", async ({ page }) => {
  await expect(page.locator("html")).toHaveAttribute("lang", "he");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("AC5.1 the page does not scroll sideways", async ({ page }) => {
  const { content, screen } = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    screen: document.documentElement.clientWidth,
  }));
  expect(content).toBeLessThanOrEqual(screen);
});

test("S1 shows the drawing of a young woman lifting a child", async ({ page }, info) => {
  const drawing = page.getByRole("img", { name: "בחורה צעירה מרימה ילד" });
  await expect(drawing).toBeVisible();
  await expect.poll(() => drawing.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  const box = await drawing.boundingBox();
  const sentence = await page.getByText("מחפשים, שולחים בקשה, ויוצאים.", { exact: true }).boundingBox();
  // Below the sentences on a phone. On a computer it is beside them (AC5.3).
  if (info.project.name === "phone") expect(box!.y).toBeGreaterThanOrEqual(sentence!.y + sentence!.height);
  else expect(box!.x + box!.width).toBeLessThanOrEqual(sentence!.x);
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("S1 loads its style: the name is on a pink hill at the bottom of the screen", async ({ page }) => {
  const hill = page.getByText("Sitterly", { exact: true });
  await expect(hill).toHaveCSS("background-color", "rgb(246, 213, 220)");
  const box = await hill.boundingBox();
  const drawing = await page.getByRole("img").boundingBox();
  const bottom = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(box!.width).toBe(page.viewportSize()!.width);
  expect(Math.round(box!.y + box!.height)).toBe(bottom);
  // The hill covers only the bottom edge of the drawing.
  expect(box!.y).toBeGreaterThan(drawing!.y + drawing!.height * 0.75);
});

test("S1 leads to sign-up and to sign-in", async ({ page }) => {
  await page.getByRole("link", { name: "להרשמה מהירה" }).click();
  await expect(page).toHaveURL("/sign-up");
  await page.goto("/");
  await page.getByRole("link", { name: "להתחברות" }).click();
  await expect(page).toHaveURL("/sign-in");
});

test("AC5.1 the whole welcome screen, with the name, fits a small phone without scrolling", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Only the small phone is short enough to cut the screen.");
  const box = await page.getByText("Sitterly", { exact: true }).boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
});
