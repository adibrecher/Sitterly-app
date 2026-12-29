"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/current-user";
import {
  type ActionState,
  deleteRefusals,
  type RequestAction,
} from "../request-answer";

/** What the database answers when it does not take an answer, in words. */
const answerRefusals: Record<string, ActionState> = {
  request_already_answered: {
    problem: "הבקשה כבר בוטלה או נענתה, ולכן התשובה לא נשלחה.",
  },
  request_expired: { problem: "שעת ההתחלה כבר עברה, ולכן התשובה לא נשלחה." },
  hours_already_booked: {
    problem: "יש לך כבר הזמנה מאושרת בשעות האלה, ולכן הבקשה לא אושרה.",
  },
  hours_not_available: {
    problem: "השעות האלה כבר לא ברשימת השעות הפנויות שלך, ולכן הבקשה לא אושרה.",
  },
};

/** What the database answers when it does not cancel, in words. */
const cancelRefusals: Record<string, ActionState> = {
  request_already_cancelled: { done: "הבקשה בוטלה." },
  request_already_answered: { problem: "הבקשה כבר נענתה, ולכן היא לא בוטלה." },
  request_expired: { problem: "שעת ההתחלה כבר עברה, ולכן הבקשה לא בוטלה." },
  request_can_be_answered: { problem: "השעות האלה פנויות שוב, ולכן אפשר לאשר את הבקשה או לדחות אותה." },
};

const functions = {
  accept: "accept_request",
  decline: "decline_request",
  cancel: "cancel_request",
  delete: "hide_request",
} as const;
const done = {
  accept: "הבקשה אושרה.",
  decline: "הבקשה נדחתה.",
  cancel: "הבקשה בוטלה.",
  delete: "הבקשה נמחקה מהרשימה.",
};
const failed = {
  accept: "לא הצלחנו לשלוח את התשובה.\nאפשר לנסות שוב.",
  decline: "לא הצלחנו לשלוח את התשובה.\nאפשר לנסות שוב.",
  cancel: "לא הצלחנו לבטל את הבקשה.\nאפשר לנסות שוב.",
  delete: "לא הצלחנו למחוק את הבקשה.\nאפשר לנסות שוב.",
};
const refusals = { accept: answerRefusals, decline: answerRefusals, cancel: cancelRefusals, delete: deleteRefusals };

/**
 * Accepts or declines a request (AC4.3), cancels one that she cannot answer (AC4.13), or deletes one
 * from her list (AC4.15).
 */
export async function actOnReceived(
  _previous: ActionState,
  details: { action: RequestAction; id: string },
): Promise<ActionState> {
  const { supabase } = await requireUser("babysitter");
  const action = details.action;
  const { error } = await supabase.rpc(functions[action], { request_id: String(details.id) });
  revalidatePath("/received"); // also after a refusal, to show the state that caused it
  if (!error) return { done: done[action] };
  return refusals[action][error.message] ?? { problem: failed[action] };
}
