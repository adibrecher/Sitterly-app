import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("S1 shows the name and says in short what Sitterly does", async ({ page }) => {
  await expect(page).toHaveTitle("Sitterly");
  await expect(page.getByRole("heading", { level: 1, name: "Sitterly" })).toBeVisible();
  await expect(page.getByText("מוצאים בייביסיטר בלי לשאול את כל השכונה.", { exact: true })).toBeVisible();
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

test("S1 loads its style: a pink card with space on both sides", async ({ page }) => {
  const card = page.getByRole("heading", { level: 1 }).locator("..");
  await expect(card).toHaveCSS("background-color", "rgb(246, 213, 220)");
  const box = await card.boundingBox();
  const width = page.viewportSize()!.width;
  expect(box!.x).toBeGreaterThan(0);
  expect(box!.x + box!.width).toBeLessThan(width);
});
