/** The sign-up fields that can have a message next to them. */
export type Field = "email" | "password" | "role" | "first_name" | "phone" | "adult" | "last_name" | "birth_date";

/** The details the database checks again when the account is created. */
export type SignUpData = {
  role: "parent" | "babysitter";
  first_name: string;
  phone: string;
  adult: true;
  last_name?: string;
  birth_date?: string;
};

export type SignUpCheck =
  | { ok: true; email: string; password: string; data: SignUpData }
  | { ok: false; errors: Partial<Record<Field, string>> };

export const messages = {
  email: "חסרה כתובת מייל תקינה",
  password: "הסיסמה צריכה להכיל לפחות 8 תווים.",
  password_long: "הסיסמה ארוכה מדי: עד 72 תווים באנגלית.",
  role: "יש לבחור הורה או בייביסיטר.",
  first_name: "חסר שם פרטי",
  first_name_long: "השם הפרטי ארוך מדי: עד 20 תווים.",
  phone: "חסר מספר נייד ישראלי: 10 ספרות שמתחילות ב-05",
  adult: "יש לאשר שמלאו לך 18.",
  last_name: "חסר שם משפחה",
  last_name_long: "שם המשפחה ארוך מדי: עד 20 תווים.",
  birth_date_missing: "חסר תאריך לידה מלא",
  birth_date_impossible: "התאריך הזה לא קיים.",
  birth_date_young: "אפשר להירשם כבייביסיטר רק מגיל 18.",
  email_taken: "כבר יש חשבון עם המייל הזה.",
} as const;

/** Blank and invisible characters, the same list as in the database function `trimmed`. */
const blank = "[\\t-\\r \\u0085\\u00A0\\u00AD\\u061C\\u1680\\u180E\\u2000-\\u200F\\u2028-\\u202F\\u205F-\\u2064\\u2066-\\u2069\\u3000\\u3164\\uFEFF]+";
const blanksAround = new RegExp(`^${blank}|${blank}$`, "g");

/** A name needs a letter, in any alphabet. Four Hangul fillers count as letters, although they show nothing. */
const hasLetter = (name: string) => /\p{L}/u.test(name.replace(/[\u115F\u1160\u3164\uFFA0]/g, ""));

/** English letters, digits and the signs that Supabase Auth takes. It refuses any other email. */
const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z0-9-]*[a-z0-9]$/i;

/** The most characters in a first name, and in a last name. The database has the same number. */
export const longestName = 20;

const pad = (n: number) => String(n).padStart(2, "0");

/** Today's date in Israel, as yyyy-mm-dd. */
export function israelToday(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
}

/** The date a number of years before, as yyyy-mm-dd. Like the database, 29 February becomes 28 February. */
function yearsBefore(date: string, years: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year - years, month, 0)).getUTCDate();
  return `${year - years}-${pad(month)}-${pad(Math.min(day, lastDay))}`;
}

/**
 * Checks the sign-up form the way the database will, so the screen can name the field to fix.
 * `today` is the date in Israel, as yyyy-mm-dd.
 */
export function checkSignUp(form: Record<string, string | undefined>, today: string): SignUpCheck {
  const text = (name: string) => (form[name] ?? "").replace(blanksAround, "");
  const errors: Partial<Record<Field, string>> = {};

  const email = text("email");
  if (!emailPattern.test(email)) errors.email = messages.email;

  const password = form.password ?? "";
  // Counted in characters, as AC1.1 says. Supabase keeps at most 72 bytes of a password.
  if ([...password].length < 8) errors.password = messages.password;
  else if (new TextEncoder().encode(password).length > 72) errors.password = messages.password_long;

  const role = text("role");
  if (role !== "parent" && role !== "babysitter") errors.role = messages.role;

  const first_name = text("first_name");
  if (!hasLetter(first_name)) errors.first_name = messages.first_name;
  else if ([...first_name].length > longestName) errors.first_name = messages.first_name_long;

  const phone = text("phone").replace(/[\s-]/g, "");
  if (!/^05[0-9]{8}$/.test(phone)) errors.phone = messages.phone;

  if (form.adult !== "on") errors.adult = messages.adult;

  const data: SignUpData = { role: role as SignUpData["role"], first_name, phone, adult: true };

  // A babysitter must give a last name. For a parent it is optional, and an empty one is not sent (AC1.4).
  const last_name = text("last_name");
  if (last_name) {
    if (!hasLetter(last_name)) errors.last_name = messages.last_name;
    else if ([...last_name].length > longestName) errors.last_name = messages.last_name_long;
    data.last_name = last_name;
  }

  if (role === "babysitter") {
    if (!last_name) errors.last_name = messages.last_name;

    const [day, month, year] = ["birth_day", "birth_month", "birth_year"].map((name) => Number(text(name)));
    if (!day || !month || !year) {
      errors.birth_date = messages.birth_date_missing;
    } else {
      const birth = `${year}-${pad(month)}-${pad(day)}`;
      const real = new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10) === birth;
      if (!real) errors.birth_date = messages.birth_date_impossible;
      else if (birth > yearsBefore(today, 18)) errors.birth_date = messages.birth_date_young;
      data.birth_date = birth;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, email, password, data };
}
