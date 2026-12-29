"use server";

import { createClient } from "@/lib/supabase/server";

/** Whether the other side cancelled a booking that the user's list has not shown yet (AC4.11). */
export async function hasUnseenCancellations(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("unseen_cancellations");
  // Without an answer the bar shows no dot, and the list still shows the mark when it opens.
  if (error) return false;
  return (data as number) > 0;
}
