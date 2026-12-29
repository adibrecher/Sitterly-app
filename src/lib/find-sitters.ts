import { requireUser } from "./current-user";
import { cityName, type CityId } from "./cities";
import { checkSearch, fromQuery, toQuery } from "./search";
import type { BadgeColor, BadgeShape } from "./sitter-profile";
import { hoursText, messages } from "./times";

/** What a parent may see about a babysitter. The database sends nothing else (AC3.2). */
export type FoundSitter = {
  sitter_id: string;
  first_name: string;
  age: number;
  cities: CityId[];
  experience_years: number;
  hourly_rate: number;
  description: string;
  badge_shape: BadgeShape;
  badge_color: BadgeColor;
};

/** What the database answers when time passed since the check here, or an hour is skipped, in words. */
const refusals: Record<string, string> = {
  hours_already_started: messages.started,
  hour_does_not_exist: messages.skipped,
};

/** Runs the search that is written in the address of a screen, as the signed-in parent. */
export async function findSitters(address: Record<string, string | string[] | undefined>) {
  const { supabase } = await requireUser("parent");
  const single = Object.entries(address).filter((pair): pair is [string, string] => typeof pair[1] === "string");
  const form = fromQuery(new URLSearchParams(single));
  const check = checkSearch(form, new Date());
  if (!check.ok) return { ok: false as const, query: toQuery(form), problem: Object.values(check.errors).join("\n") };

  const { search } = check;
  const query = toQuery(search);
  const { data, error } = await supabase.rpc("search_sitters", {
    in_city: search.city,
    on_day: search.day,
    start_time: search.start,
    end_time: search.end,
    near: search.neighborhood,
  });
  if (error) {
    // Anything else ends in the error screen, which says so in words.
    if (!refusals[error.message]) throw error;
    return { ok: false as const, query, problem: refusals[error.message] };
  }
  return {
    ok: true as const,
    query,
    summary: `${cityName(search.city)}, ${hoursText(search.day, search.start, search.end)}`,
    sitters: data as FoundSitter[],
  };
}
