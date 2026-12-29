"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/current-user";
import {
  type ActionState,
  bookingRefusals,
  deleteRefusals,
  failed,
  type RequestAction,
} from "../request-answer";

/** What the database answers when it does not cancel, in words. */
const cancelRefusals: Record<string, ActionState> = {
  request_already_cancelled: { done: "הבקשה בוטלה." }, // for example on another phone
  request_already_answered: {
    problem: "התקבלה תשובה לפני הביטול, ולכן הבקשה לא בוטלה.",
  },
  request_expired: { problem: "שעת ההתחלה כבר עברה, ולכן הבקשה לא בוטלה." },
};

/**
 * Cancels a request that waits (AC4.14) or an accepted booking (AC4.9), or deletes a request from the
 * parent's list (AC4.15).
 */
export async function actOnRequest(
  _previous: ActionState,
  details: { action: RequestAction; id: string },
): Promise<ActionState> {
  const { supabase } = await requireUser("parent");
  const request_id = String(details.id);
  revalidatePath("/requests"); // also after a refusal, to show the state that caused it
  if (details.action === "delete") {
    const { error } = await supabase.rpc("hide_request", { request_id });
    if (!error) return { done: "הבקשה נמחקה מהרשימה." };
    return (
      deleteRefusals[error.message] ?? {
        problem: "לא הצלחנו למחוק את הבקשה.\nאפשר לנסות שוב.",
      }
    );
  }
  if (details.action === "cancelBooking") {
    const { error } = await supabase.rpc("cancel_booking", { request_id });
    if (!error) return { done: "ההזמנה בוטלה." };
    return bookingRefusals[error.message] ?? { problem: failed.cancelBooking };
  }
  if (details.action !== "cancel")
    return { problem: "לא הצלחנו לבטל את הבקשה.\nאפשר לנסות שוב." };
  const { error } = await supabase.rpc("cancel_request", { request_id });
  if (!error) return { done: "הבקשה בוטלה." };
  return (
    cancelRefusals[error.message] ?? {
      problem: "לא הצלחנו לבטל את הבקשה.\nאפשר לנסות שוב.",
    }
  );
}
