import { describe, expect, test } from "vitest";
import { checkSignUp, messages } from "@/lib/sign-up";

const today = "2026-12-24";
const parent = {
  email: "dana@example.com",
  password: "eight-ch",
  role: "parent",
  first_name: "Dana",
  phone: "050-000-0001",
  adult: "on",
};
const babysitter = {
  ...parent,
  role: "babysitter",
  last_name: "Invented",
  birth_day: "17",
  birth_month: "5",
  birth_year: "2000",
};

describe("AC1.1 valid details become the details sent to sign-up", () => {
  test("AC1.1 a parent", () => {
    expect(checkSignUp(parent, today)).toEqual({
      ok: true,
      email: "dana@example.com",
      password: "eight-ch",
      data: { role: "parent", first_name: "Dana", phone: "0500000001", adult: true },
    });
  });

  test.each(["dana@example.com", "dana.levi+sitter_1@mail.example.co.il", "d'ana@ex-ample.com", "1@a1.com"])("AC1.1 the email %s", (email) => {
    expect(checkSignUp({ ...parent, email }, today)).toMatchObject({ ok: true, email });
  });

  test.each(["x".repeat(72), "א".repeat(36)])("AC1.1 the longest password", (password) => {
    expect(checkSignUp({ ...parent, password }, today)).toMatchObject({ ok: true, password });
  });

  test.each(["בת אל", "José", "Мария", "سارة", "O'Neil", "א"])("AC1.1 the name %s", (first_name) => {
    expect(checkSignUp({ ...parent, first_name }, today)).toMatchObject({ ok: true, data: { first_name } });
  });

  test.each(["א".repeat(20), "𐐀".repeat(20)])("AC1.1 the longest name, %s", (name) => {
    const result = checkSignUp({ ...babysitter, first_name: ` ${name} `, last_name: name }, today);
    expect(result).toMatchObject({ ok: true, data: { first_name: name, last_name: name } });
  });

  test("AC1.1 a babysitter, with spaces trimmed", () => {
    const result = checkSignUp({ ...babysitter, first_name: " Noa ", last_name: " Invented " }, today);
    expect(result).toEqual({
      ok: true,
      email: "dana@example.com",
      password: "eight-ch",
      data: {
        role: "babysitter",
        first_name: "Noa",
        phone: "0500000001",
        adult: true,
        last_name: "Invented",
        birth_date: "2000-05-17",
      },
    });
  });
});

describe("AC1.2 a missing or wrong detail names the field to fix", () => {
  test.each([
    ["email", { ...parent, email: "dana" }],
    ["password", { ...parent, password: "seven-c" }],
    ["password", { ...parent, password: "😀😀😀😀" }],
    ["password", { ...parent, password: "x".repeat(73) }],
    ["password", { ...parent, password: "א".repeat(37) }],
    ["email", { ...parent, email: "דוד@example.com" }],
    ["email", { ...parent, email: "da,na@example.com" }],
    ["email", { ...parent, email: "dana@exam_ple.com" }],
    ["email", { ...parent, email: "dana@-example.com" }],
    ["first_name", { ...parent, first_name: "\t\n" }],
    ["first_name", { ...parent, first_name: "\u200B\u200F" }],
    ["last_name", { ...babysitter, last_name: "\u00A0\u200B" }],
    ["first_name", { ...parent, first_name: "\u2800" }],
    ["first_name", { ...parent, first_name: "\u115F\u1160\u3164\uFFA0" }],
    ["first_name", { ...parent, first_name: "\u034F\uFE0F\u206A\u{E0020}" }],
    ["first_name", { ...parent, first_name: "12-3." }],
    ["last_name", { ...babysitter, last_name: "\u115F" }],
    ["first_name", { ...parent, first_name: "א".repeat(21) }],
    ["last_name", { ...babysitter, last_name: "א".repeat(21) }],
    ["last_name", { ...parent, last_name: "א".repeat(21) }],
    ["role", { ...parent, role: "" }],
    ["first_name", { ...parent, first_name: "  " }],
    ["phone", { ...parent, phone: "0300000001" }],
    ["phone", { ...parent, phone: "05000" }],
    ["adult", { ...parent, adult: undefined }],
  ])("AC1.2 %s", (field, details) => {
    const result = checkSignUp(details, today);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors)).toEqual([field]);
      expect(result.errors[field as keyof typeof result.errors]).toMatch(/[א-ת]/);
    }
  });

  test("AC1.2 every wrong field is named at once", () => {
    const result = checkSignUp({}, today);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(["adult", "email", "first_name", "password", "phone", "role"]);
    }
  });
});

describe("AC1.4 a babysitter gives her last name and an adult date of birth", () => {
  test.each([
    ["last_name", { ...babysitter, last_name: "" }],
    ["birth_date", { ...babysitter, birth_day: "" }],
    ["birth_date", { ...babysitter, birth_day: "31", birth_month: "2" }],
  ])("AC1.4 %s missing or impossible", (field, details) => {
    const result = checkSignUp(details, today);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toEqual([field]);
  });

  test("AC1.4 younger than 18 by one day is refused, and the message says why", () => {
    const result = checkSignUp({ ...babysitter, birth_day: "25", birth_month: "12", birth_year: "2008" }, today);
    expect(result).toEqual({ ok: false, errors: { birth_date: expect.stringContaining("18") } });
  });

  test("AC1.4 18 today is accepted", () => {
    const result = checkSignUp({ ...babysitter, birth_day: "24", birth_month: "12", birth_year: "2008" }, today);
    expect(result.ok).toBe(true);
  });

  test("AC1.4 born on 29 February is 18 only from 1 March, like the database", () => {
    const born = { ...babysitter, birth_day: "29", birth_month: "2", birth_year: "2008" };
    expect(checkSignUp(born, "2026-02-28").ok).toBe(false);
    expect(checkSignUp(born, "2026-03-01").ok).toBe(true);
  });

  test("AC1.4 a parent's date of birth is not sent, and her last name is, trimmed", () => {
    const result = checkSignUp({ ...babysitter, role: "parent", last_name: " Invented " }, today);
    expect(result.ok && result.data).toEqual({ role: "parent", first_name: "Dana", last_name: "Invented", phone: "0500000001", adult: true });
  });

  test("AC1.4 a parent's last name is optional, and an empty one is not sent", () => {
    for (const last_name of [undefined, "", "   "]) {
      const result = checkSignUp({ ...parent, last_name }, today);
      expect(result.ok && result.data, String(last_name)).toEqual({ role: "parent", first_name: "Dana", phone: "0500000001", adult: true });
    }
  });
});

test("AC1.2 a name that is too long says so, and is not called missing", () => {
  const long = "א".repeat(21);
  expect(checkSignUp({ ...babysitter, first_name: long, last_name: long }, today)).toEqual({
    ok: false,
    errors: { first_name: "השם הפרטי ארוך מדי: עד 20 תווים.", last_name: "שם המשפחה ארוך מדי: עד 20 תווים." },
  });
});

test("AC1.2 the messages use the owner's words", () => {
  expect(messages).toMatchObject({
    email: "חסרה כתובת מייל תקינה",
    password: "הסיסמה צריכה להכיל לפחות 8 תווים.",
    role: "יש לבחור הורה או בייביסיטר.",
    first_name: "חסר שם פרטי",
    phone: "חסר מספר נייד ישראלי: 10 ספרות שמתחילות ב-05",
    adult: "יש לאשר שמלאו לך 18.",
    last_name: "חסר שם משפחה",
    birth_date_missing: "חסר תאריך לידה מלא",
  });
});
