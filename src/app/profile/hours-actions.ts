"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/current-user";
import { checkTimes, messages, type TimeErrors } from "@/lib/times";

export type HoursState = { errors: TimeErrors; problem?: string; done?: string; added?: boolean };

const fix = "השעות לא נוספו.\nיש לתקן את השדות המסומנים.";
const again = "לא הצלחנו לשמור את השינוי.\nאפשר לנסות שוב.";

/** What the database answers when it refuses, in words. */
const refusals: Record<string, HoursState> = {
  hours_overlap: { errors: {}, problem: "השעות האלה חופפות או צמודות לשעות שכבר הוספת." },
  hours_already_started: { errors: { start: messages.started }, problem: fix },
  hours_identical: { errors: { end: messages.identical }, problem: fix },
  hour_does_not_exist: { errors: {}, problem: "אחת השעות לא קיימת בתאריך הזה, בגלל המעבר לשעון קיץ." },
  hours_booked: { errors: {}, problem: "אי אפשר למחוק שעות שיש בהן הזמנה שאושרה." },
};

export async function addHours(_previous: HoursState, form: FormData): Promise<HoursState> {
  const { supabase } = await requireUser("babysitter");
  const text = (name: string) => String(form.get(name) ?? "");
  const check = checkTimes(
    { month: text("month"), day: text("day"), start: text("start"), end: text("end") },
    new Date(),
  );
  if (!check.ok) return { errors: check.errors, problem: fix };

  const { error } = await supabase.rpc("add_free_hours", {
    on_day: check.day,
    start_time: check.start,
    end_time: check.end,
  });
  if (error) return refusals[error.message] ?? { errors: {}, problem: again };
  revalidatePath("/profile");
  return { errors: {}, done: "השעות נוספו.", added: true };
}

export async function deleteHours(_previous: HoursState, form: FormData): Promise<HoursState> {
  const { supabase } = await requireUser("babysitter");
  const { error } = await supabase.rpc("delete_free_hours", { hours_id: String(form.get("id")) });
  // Hours that are already gone, for example deleted on another phone, count as deleted.
  if (error && error.message !== "hours_not_found") return refusals[error.message] ?? { errors: {}, problem: again };
  revalidatePath("/profile");
  return { errors: {}, done: "השעות נמחקו." };
}
