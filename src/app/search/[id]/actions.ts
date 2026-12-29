"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/current-user";
import { checkNote, noteTooLong } from "@/lib/requests";
import { checkSearch, fromQuery } from "@/lib/search";
import { messages } from "@/lib/times";

export type SendState = { note?: string; problem?: string; alreadySent?: boolean };
export type SendDetails = { sitter: string; query: string; note: string };

const taken = "השעות האלה כבר לא פנויות.\nאפשר לחפש שעות אחרות.";

/** What the database answers when it refuses, in words. */
const refusals: Record<string, SendState> = {
  hours_not_available: { problem: taken },
  hours_already_started: { problem: messages.started },
  request_already_sent: { problem: "כבר שלחת בקשה לשעות האלה.", alreadySent: true },
  note_too_long: { note: noteTooLong },
};

/** Sends a request for the hours that were searched (AC4.1, AC4.2). */
export async function sendRequest(_previous: SendState, details: SendDetails): Promise<SendState> {
  const { supabase } = await requireUser("parent");
  const note = checkNote(String(details.note));
  if (!note.ok) return { note: note.problem };
  const check = checkSearch(fromQuery(new URLSearchParams(String(details.query))), new Date());
  if (!check.ok) return { problem: Object.values(check.errors).join("\n") };

  const { city, day, start, end } = check.search;
  const { error } = await supabase.rpc("send_request", {
    to_sitter: String(details.sitter),
    in_city: city,
    on_day: day,
    start_time: start,
    end_time: end,
    new_note: note.note,
  });
  if (error) return refusals[error.message] ?? { problem: "לא הצלחנו לשלוח את הבקשה.\nאפשר לנסות שוב." };
  redirect("/requests?sent=1");
}
