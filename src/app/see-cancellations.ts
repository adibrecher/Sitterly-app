import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Marks the cancellations that a list is about to show as seen, so that the dot in the bar goes and the
 * mark does not return the next time (AC4.11). Only the ids that this list shows, so that a booking
 * cancelled while the list was being drawn keeps its mark.
 */
export async function seeCancellations(supabase: SupabaseClient, requests: { id: string; cancelled_new: boolean }[]) {
  const request_ids = requests.filter((request) => request.cancelled_new).map(({ id }) => id);
  if (request_ids.length === 0) return;
  const { error } = await supabase.rpc("see_cancellations", { request_ids });
  // The list itself is right without it: the mark would only show once more, so the screen does not fail.
  if (error) console.error("see_cancellations", error.message);
}
