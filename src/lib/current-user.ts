import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

/** The signed-in user, for screens of one role. Anyone else is sent to the screen they can use (AC1.3). */
export async function requireUser(role: "parent" | "babysitter") {
  const supabase = await createClient();
  const { data, error: refused } = await supabase.auth.getUser();
  // Only these answers mean signed out. No answer, or a fault in the service, does not.
  if (refused && ![400, 401, 403, 404].includes(refused.status ?? 0)) throw refused;
  if (!data.user) redirect("/sign-in");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, first_name")
    .eq("user_id", data.user.id)
    .single();
  if (error) throw error;
  if (profile.role !== role) redirect(profile.role === "parent" ? "/search" : "/received");

  return { supabase, id: data.user.id, firstName: profile.first_name as string };
}
