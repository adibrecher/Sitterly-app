import { cities, type CityId } from "./cities";
import { messages as profileMessages, sameName } from "./sitter-profile";
import { checkTimes, type TimeErrors, type TimeField } from "./times";

/** What the search form holds. An empty text means not chosen. */
export type SearchFields = Record<TimeField | "city" | "neighborhood", string>;
export type SearchErrors = TimeErrors & { city?: string; neighborhood?: string };

/** A search that can run. The neighborhood may be empty. */
export type Search = { city: CityId; neighborhood: string; day: string; start: string; end: string };

export const messages = {
  city: "חסרה עיר.",
  neighborhood_long: profileMessages.neighborhood_long,
} as const;

/** Checks the search form, so the screen can name the field to fix. The database checks it again. */
export function checkSearch(
  form: SearchFields,
  now: Date,
): { ok: true; search: Search } | { ok: false; errors: SearchErrors } {
  const city = cities.find(({ id }) => id === form.city);
  const times = checkTimes(form, now);
  const errors: SearchErrors = times.ok ? {} : times.errors;
  if (!city) errors.city = messages.city;

  // A typed name that is on the list gets the spelling of the list, as in a babysitter's profile.
  const typed = form.neighborhood.trim().replace(/\s+/g, " ");
  const key = sameName(typed);
  const listed = city?.neighborhoods.find((name) => sameName(name) === key);
  if ([...typed].length > 40) errors.neighborhood = messages.neighborhood_long;

  if (!city || !times.ok || errors.neighborhood) return { ok: false, errors };
  const { day, start, end } = times;
  return { ok: true, search: { city: city.id, neighborhood: key && (listed ?? typed), day, start, end } };
}

/** The search as it is written in the address of a screen. A day already says its month. */
export function toQuery(search: Partial<SearchFields>): string {
  const { city, neighborhood, month, day, start, end } = search;
  const details = { city, neighborhood, month: day ? "" : month, day, start, end };
  return new URLSearchParams(Object.entries(details).filter((pair): pair is [string, string] => !!pair[1])).toString();
}

export function fromQuery(query: URLSearchParams): SearchFields {
  const text = (name: string) => query.get(name) ?? "";
  return {
    city: text("city"),
    neighborhood: text("neighborhood"),
    month: text("month") || text("day").slice(0, 7),
    day: text("day"),
    start: text("start"),
    end: text("end"),
  };
}

export function experienceText(years: number): string {
  if (years === 0) return "בלי ניסיון קודם";
  return years === 1 ? "שנת ניסיון אחת" : `${years} שנות ניסיון`;
}

export function resultsTitle(found: number): string {
  if (found === 0) return "לא מצאנו בייביסיטר פנויה";
  return found === 1 ? "בייביסיטר אחת פנויה" : `${found} בייביסיטרים פנויות`;
}
