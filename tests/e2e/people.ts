import { type Page, type TestInfo } from "@playwright/test";

/** An invented email that no earlier run used. */
export function newEmail(name: string, info: TestInfo) {
  return `${name}-${info.project.name}-${Date.now()}@example.com`;
}

export async function fillParent(page: Page, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("הורה", { exact: true }).check();
  await page.getByLabel("שם פרטי").fill("Dana");
  await page.getByLabel("טלפון נייד").fill("0500000001");
  await page.getByLabel("מייל").fill(email);
  await page.getByLabel("סיסמה").fill("eight-ch");
  await page.getByLabel("מלאו לי 18").check();
}

export async function fillBabysitter(page: Page, email: string, born: { day: string; month: string; year: string }) {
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

/** Presses the button of the sign-up form. */
export const send = (page: Page) => page.getByRole("button", { name: "יצירת חשבון" }).click();

/** Signs up with valid details, which also need a confirmation (AC1.5). */
export async function create(page: Page) {
  await send(page);
  await page.getByRole("dialog").getByRole("button", { name: "כן, ליצור חשבון" }).click();
}
