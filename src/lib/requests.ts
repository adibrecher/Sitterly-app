import type { CityId } from "./cities";
import type { BadgeColor, BadgeShape } from "./sitter-profile";

export type RequestState = "pending" | "accepted" | "declined" | "expired" | "unavailable" | "cancelled";

/** What a parent sees about a request. The database calculates the state and sends nothing private. */
export type MyRequest = {
  id: string;
  state: RequestState;
  first_name: string;
  badge_shape: BadgeShape;
  badge_color: BadgeColor;
  area: CityId;
  starts_at: string;
  ends_at: string;
  note: string | null;
  cancelled_by_me: boolean;
  cancelled_before_answer: boolean;
};

export const stateNames: Record<RequestState, string> = {
  pending: "ממתינה לתשובה",
  accepted: "מאושרת",
  declined: "נדחתה",
  expired: "פג תוקף",
  unavailable: "כבר לא זמינה",
  cancelled: "בוטלה",
};

/** The states of a request that is still pending. One that is no longer available can come back (AC4.10). */
export const canCancel = ({ state }: MyRequest) => state === "pending" || state === "unavailable";

const another = "אפשר לשלוח בקשה אחרת דרך החיפוש.";

/** What the state means for the parent, with each sentence on its own line. */
export function explain(request: MyRequest): string {
  switch (request.state) {
    case "pending":
      return "מספרי הטלפון יוצגו רק אחרי אישור.";
    case "accepted":
      return "";
    case "declined":
      return another;
    case "expired":
      return "לא ניתנה תשובה עד שעת ההתחלה.";
    case "unavailable":
      return `השעות האלה כבר לא פנויות.\n${another}`;
    case "cancelled":
      if (request.cancelled_before_answer) return "הבקשה בוטלה על ידך לפני שהתקבלה תשובה.";
      return request.cancelled_by_me ? "ההזמנה בוטלה על ידך." : `ההזמנה בוטלה על ידי ${request.first_name}.`;
  }
}

export const noteTooLong = "ההערה ארוכה מדי: עד 200 תווים.";

/** Checks the optional note, so the screen can say what to fix. The database checks it again. */
export function checkNote(typed: string): { ok: true; note: string | null } | { ok: false; problem: string } {
  const note = typed.replaceAll("\r\n", "\n").trim();
  if ([...note].length > 200) return { ok: false, problem: noteTooLong };
  return { ok: true, note: note || null };
}
