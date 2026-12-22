import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("S1 shows the name and says in one sentence what Sitterly does", async ({ page }) => {
  await expect(page).toHaveTitle("Sitterly");
  await expect(page.getByRole("heading", { level: 1, name: "Sitterly" })).toBeVisible();
  await expect(page.getByText("מוצאים שמרטפית פנויה, שולחים בקשה ומקבלים תשובה.")).toBeVisible();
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
