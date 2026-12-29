"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/current-user";

export type CancelState = { done?: string; problem?: string };

/** What the database answers when it does not cancel, in words. */
const refusals: Record<string, CancelState> = {
  request_already_cancelled: { done: "הבקשה בוטלה." }, // for example on another phone
  request_already_answered: { problem: "התקבלה תשובה לפני הביטול, ולכן הבקשה לא בוטלה." },
  request_expired: { problem: "שעת ההתחלה כבר עברה, ולכן הבקשה לא בוטלה." },
};

/** Cancels a request that is still pending (AC4.14). */
export async function cancelRequest(_previous: CancelState, id: string): Promise<CancelState> {
  const { supabase } = await requireUser("parent");
  const { error } = await supabase.rpc("cancel_request", { request_id: String(id) });
  revalidatePath("/requests"); // also after a refusal, to show the state that caused it
  if (!error) return { done: "הבקשה בוטלה." };
  return refusals[error.message] ?? { problem: "לא הצלחנו לבטל את הבקשה.\nאפשר לנסות שוב." };
}
