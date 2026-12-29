/** Choosing and showing dates and hours. Everything the user sees is in Israel time. */

export const monthNames = [
  "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
  "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר",
];
const weekdays = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

export type Option = { value: string; label: string };

const pad = (n: number) => String(n).padStart(2, "0");

/** A date (yyyy-mm-dd) as "רביעי 23.12". */
function dayLabel(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()]} ${day}.${month}`;
}

/** The current month and the next two (AC3.10). `today` is the date in Israel, as yyyy-mm-dd. */
export function monthOptions(today: string): Option[] {
  const [year, month] = today.split("-").map(Number);
  return [0, 1, 2].map((ahead) => {
    const first = new Date(Date.UTC(year, month - 1 + ahead, 1));
    return { value: first.toISOString().slice(0, 7), label: monthNames[first.getUTCMonth()] };
  });
}

/** The days of a month (yyyy-mm) that have not passed. */
export function dayOptions(month: string, today: string): Option[] {
  const [year, number] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return Array.from({ length: last }, (_, i) => `${month}-${pad(i + 1)}`)
    .filter((date) => date >= today)
    .map((date) => ({ value: date, label: dayLabel(date) }));
}

/** The whole day in half-hour steps. */
export const hourOptions: Option[] = Array.from({ length: 48 }, (_, i) => {
  const hour = `${pad(Math.floor(i / 2))}:${i % 2 ? "30" : "00"}`;
  return { value: hour, label: hour };
});

/** The date (yyyy-mm-dd) and hour (hh:mm) in Israel at a moment. */
function inIsrael(moment: Date): { date: string; hour: string } {
  const [date, hour] = moment
    .toLocaleString("sv-SE", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" })
    .split(" ");
  return { date, hour };
}

export type TimeField = "month" | "day" | "start" | "end";
export type TimeErrors = Partial<Record<TimeField, string>>;

export const messages = {
  month: "חסר חודש",
  day: "חסר יום",
  day_passed: "היום הזה כבר עבר.",
  start: "חסרה שעת התחלה",
  end: "חסרה שעת סיום",
  identical: "שעת הסיום זהה לשעת ההתחלה.",
  started: "השעה הזאת כבר עברה.",
  skipped: "אחת השעות לא קיימת בתאריך הזה, בגלל המעבר לשעון קיץ.",
} as const;

/** Checks a date and hours that were chosen from the lists. The database checks them again. */
export function checkTimes(
  chosen: Record<TimeField, string>,
  now: Date,
): { ok: true; day: string; start: string; end: string } | { ok: false; errors: TimeErrors } {
  const { month, day, start, end } = chosen;
  const { date: today, hour } = inIsrael(now);
  const has = (options: Option[], value: string) => options.some((option) => option.value === value);
  const errors: TimeErrors = {};

  const monthIsListed = has(monthOptions(today), month);
  if (month && day.startsWith(month) && /^\d{4}-\d{2}-\d{2}$/.test(day) && day < today) {
    // It passed while the screen was open, for example at midnight.
    errors.day = messages.day_passed;
  } else {
    if (!monthIsListed) errors.month = messages.month;
    if (!monthIsListed || !has(dayOptions(month, today), day)) errors.day = messages.day;
  }
  if (!has(hourOptions, start)) errors.start = messages.start;
  else if (!errors.day && day === today && start <= hour) errors.start = messages.started;
  if (!has(hourOptions, end)) errors.end = messages.end;
  else if (start === end) errors.end = messages.identical;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, day, start, end };
}

const dayText = (day: string) => `יום ${dayLabel(day)}`;
const spanText = (start: string, end: string) => `${start} עד ${end}${end > start ? "" : " למחרת"}`;

/** Hours that were chosen, for example "יום רביעי 23.12, 18:00 עד 23:30". */
export function hoursText(day: string, start: string, end: string): string {
  return `${dayText(day)}, ${spanText(start, end)}`;
}

/** The day and the hours apart, for hours that are stored as moments. */
export function rangeParts(startsAt: string, endsAt: string): { day: string; hours: string } {
  const start = inIsrael(new Date(startsAt));
  return { day: dayText(start.date), hours: spanText(start.hour, inIsrael(new Date(endsAt)).hour) };
}

/** The same in one line. */
export function rangeText(startsAt: string, endsAt: string): string {
  const { day, hours } = rangeParts(startsAt, endsAt);
  return `${day}, ${hours}`;
}
