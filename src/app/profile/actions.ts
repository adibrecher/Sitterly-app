"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/current-user";
import { checkSitterProfile, type ProfileErrors } from "@/lib/sitter-profile";

export type ProfileState = { errors: ProfileErrors; saved?: boolean; problem?: string };

/** Checks the details, then saves the whole profile. The database checks them again. */
export async function saveProfile(_previous: ProfileState, form: FormData): Promise<ProfileState> {
  const { supabase } = await requireUser("babysitter");
  const check = checkSitterProfile(form);
  if (!check.ok) return { errors: check.errors, problem: "הפרופיל לא נשמר.\nיש לתקן את השדות המסומנים." };

  const { profile } = check;
  const { error } = await supabase.rpc("save_sitter_profile", {
    new_experience_years: profile.experience_years,
    new_description: profile.description,
    new_hourly_rate: profile.hourly_rate,
    new_cities: profile.cities,
    new_neighborhoods: profile.neighborhoods,
    new_badge_shape: profile.badge_shape,
    new_badge_color: profile.badge_color,
  });
  if (error) return { errors: {}, problem: "לא הצלחנו לשמור את הפרופיל.\nאפשר לנסות שוב." };
  revalidatePath("/profile");
  return { errors: {}, saved: true };
}
