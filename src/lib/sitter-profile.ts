import { cities, type CityId } from "./cities";

export const badgeShapes = [
  { id: "star", name: "כוכב" },
  { id: "cloud", name: "ענן" },
  { id: "heart", name: "לב" },
] as const;

export const badgeColors = [
  { id: "pink", name: "ורוד" },
  { id: "blue", name: "תכלת" },
  { id: "green", name: "ירוק" },
] as const;

export type BadgeShape = (typeof badgeShapes)[number]["id"];
export type BadgeColor = (typeof badgeColors)[number]["id"];

export type Neighborhood = { city: CityId; name: string };

export type SitterProfile = {
  cities: CityId[];
  neighborhoods: Neighborhood[];
  experience_years: number;
  hourly_rate: number;
  description: string;
  badge_shape: BadgeShape;
  badge_color: BadgeColor;
};

/** The profile fields that can have a message next to them. Each city has its own "other" field. */
export type ProfileField = "cities" | "experience_years" | "hourly_rate" | "description" | `other.${CityId}`;
export type ProfileErrors = Partial<Record<ProfileField, string>>;

export const messages = {
  cities: "חסרה לפחות עיר אחת",
  experience_years: "חסרות שנות ניסיון: מספר שלם בין 0 ל-60",
  hourly_rate: "חסר מחיר לשעה: מספר שלם בין 1 ל-300",
  description: "חסר תיאור קצר",
  description_long: "התיאור ארוך מדי: עד 300 תווים.",
  neighborhood_long: "שם השכונה ארוך מדי: עד 40 תווים.",
} as const;

/** Names are the same if they differ only in spaces and hyphens (AC3.9). */
export const sameName = (name: string) => name.replace(/[\s\-־]/g, "");

/** A whole number in the range, or null. */
function wholeNumber(text: string, lowest: number, highest: number): number | null {
  if (!/^\d{1,3}$/.test(text)) return null;
  const number = Number(text);
  return number >= lowest && number <= highest ? number : null;
}

/** Checks the profile form the way the database will, so the screen can name the field to fix. */
export function checkSitterProfile(
  form: FormData,
): { ok: true; profile: SitterProfile } | { ok: false; errors: ProfileErrors } {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const errors: ProfileErrors = {};

  const wanted = form.getAll("cities");
  const chosen = cities.filter((city) => wanted.includes(city.id));
  if (chosen.length === 0) errors.cities = messages.cities;

  const experience_years = wholeNumber(text("experience_years"), 0, 60);
  if (experience_years === null) errors.experience_years = messages.experience_years;

  const hourly_rate = wholeNumber(text("hourly_rate"), 1, 300);
  if (hourly_rate === null) errors.hourly_rate = messages.hourly_rate;

  // A browser sends a new line as two characters.
  const description = text("description").replaceAll("\r\n", "\n");
  if (!description) errors.description = messages.description;
  else if ([...description].length > 300) errors.description = messages.description_long;

  const neighborhoods: Neighborhood[] = [];
  for (const city of chosen) {
    const typed = text(`other.${city.id}`)
      .split(",")
      .map((name) => name.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    if (typed.some((name) => [...name].length > 40)) errors[`other.${city.id}`] = messages.neighborhood_long;

    // A typed name that is on the list gets the spelling of the list, and no name is kept twice.
    const names = new Map<string, string>();
    const listed = new Map<string, string>(city.neighborhoods.map((name) => [sameName(name), name]));
    for (const name of [...form.getAll(`neighborhoods.${city.id}`).map(String), ...typed]) {
      const key = sameName(name);
      if (key && !names.has(key)) names.set(key, listed.get(key) ?? name);
    }
    neighborhoods.push(...[...names.values()].map((name) => ({ city: city.id, name })));
  }

  if (Object.keys(errors).length > 0 || experience_years === null || hourly_rate === null) return { ok: false, errors };
  return {
    ok: true,
    profile: {
      cities: chosen.map((city) => city.id),
      neighborhoods,
      experience_years,
      hourly_rate,
      description,
      badge_shape: badgeShapes.find((shape) => shape.id === form.get("badge_shape"))?.id ?? "star",
      badge_color: badgeColors.find((color) => color.id === form.get("badge_color"))?.id ?? "pink",
    },
  };
}

/** The age on a date. Both are yyyy-mm-dd. Born on 29 February: a year older on 1 March, as at sign-up. */
export function ageOn(birthDate: string, date: string): number {
  const years = Number(date.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return date.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

/** Years of experience in words, for the profile as text (S5, S7). */
export const yearsText = (years: number) => (years === 0 ? "אין" : years === 1 ? "שנה" : `${years} שנים`);
