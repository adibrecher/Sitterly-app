import type { CityId } from "./cities";
import type { BadgeColor, BadgeShape } from "./sitter-profile";

/** booked: another accepted booking overlaps it. The parent sees it as unavailable (AC4.13). */
export type RequestState = "pending" | "accepted" | "declined" | "expired" | "booked" | "unavailable" | "cancelled" | "ended";

/** What a parent sees about a request. The database calculates the state and sends nothing private. */
export type MyRequest = {
  id: string;
  state: RequestState;
  sitter_id: string;
  first_name: string;
  badge_shape: BadgeShape;
  badge_color: BadgeColor;
  area: CityId;
  starts_at: string;
  ends_at: string;
  note: string | null;
  cancelled_by_me: boolean;
  cancelled_before_answer: boolean;
  /** The other side cancelled this booking, and this list has not shown it yet (AC4.11). */
  cancelled_new: boolean;
};

/** What a babysitter sees about a request she received. The database sends nothing private. */
export type ReceivedRequest = {
  id: string;
  state: RequestState;
  parent_id: string;
  first_name: string;
  area: CityId;
  starts_at: string;
  ends_at: string;
  note: string | null;
  cancelled_by_me: boolean;
  cancelled_before_answer: boolean;
  /** The other side cancelled this booking, and this list has not shown it yet (AC4.11). */
  cancelled_new: boolean;
};

/** The other side of an accepted booking, which the rule on contacts shows only then (AC4.16). */
export type Contact = { phone: string; last_name: string | null };

export const stateNames: Record<RequestState, string> = {
  pending: "ממתינה לתשובה",
  accepted: "מאושרת",
  declined: "נדחתה",
  expired: "פג תוקף",
  booked: "השעות כבר תפוסות",
  unavailable: "כבר לא זמינה",
  cancelled: "בוטלה",
  ended: "הסתיימה",
};

/** The parent can cancel a request that waits, also when it is no longer available (AC4.14). */
export const canCancel = ({ state }: { state: RequestState }) => state === "pending" || state === "unavailable";

/** The babysitter can cancel a request that she cannot answer, so that it does not wait (AC4.13). */
export const canCancelReceived = ({ state }: { state: RequestState }) => state === "booked" || state === "unavailable";

/** Either side can cancel an accepted booking until it starts (AC4.9). */
export const canCancelBooking = (
  { state, starts_at }: { state: RequestState; starts_at: string },
  now = new Date(),
) => state === "accepted" && new Date(starts_at) > now;

/** Only a request that can no longer happen can be deleted from a list (AC4.15). */
export const canDelete = ({ state }: { state: RequestState }) =>
  state === "declined" || state === "expired" || state === "cancelled" || state === "ended";

/** Only a request that waits, and is not locked, can be answered (AC4.3, AC4.13). */
export const canAnswer = ({ state }: { state: RequestState }) => state === "pending";

/** A phone number the way it is read aloud, such as 050-000-0000. */
export const phoneText = (phone: string) => `${phone.slice(0, 3)}-${phone.slice(3, 6)}-${phone.slice(6)}`;

/** The first name, and the last name when there is one. */
export const fullName = (firstName: string, contact: Contact) => [firstName, contact.last_name].filter(Boolean).join(" ");

const another = "אפשר לשלוח בקשה אחרת דרך החיפוש.";

/** What the state means for the parent, with each sentence on its own line. */
export function explain(request: MyRequest): string {
  switch (request.state) {
    case "pending":
      return "מספרי הטלפון יוצגו רק אחרי אישור.";
    case "accepted":
      return "";
    case "ended":
      return "ההזמנה הזאת כבר עברה.";
    case "declined":
      return another;
    case "expired":
      return "לא ניתנה תשובה עד שעת ההתחלה.";
    case "booked":
    case "unavailable":
      return `השעות האלה כבר לא פנויות.\n${another}`;
    case "cancelled":
      return cancelledText(request);
  }
}

/** Who cancelled, and whether it was a request before an answer or a booking. */
function cancelledText(request: { first_name: string; cancelled_by_me: boolean; cancelled_before_answer: boolean }) {
  const by = request.cancelled_by_me ? "על ידך" : `על ידי ${request.first_name}`;
  return request.cancelled_before_answer ? `הבקשה בוטלה ${by} לפני שהתקבלה תשובה.` : `ההזמנה בוטלה ${by}.`;
}

/** What the state means for the babysitter, with each sentence on its own line. */
export function explainReceived(request: ReceivedRequest): string {
  switch (request.state) {
    case "pending":
      return "אישור יציג להורה את שם המשפחה שלך, ולשניכם את מספרי הטלפון.";
    case "accepted":
    case "declined":
      return "";
    case "ended":
      return "ההזמנה הזאת כבר עברה.";
    case "expired":
      return "לא ניתנה תשובה עד שעת ההתחלה.";
    case "booked":
      return "יש לך הזמנה מאושרת בשעות האלה.";
    case "unavailable":
      return "השעות האלה כבר לא ברשימת השעות הפנויות שלך.";
    case "cancelled":
      return cancelledText(request);
  }
}

export const noteTooLong = "ההערה ארוכה מדי: עד 200 תווים.";

/** Checks the optional note, so the screen can say what to fix. The database checks it again. */
export function checkNote(typed: string): { ok: true; note: string | null } | { ok: false; problem: string } {
  const note = typed.replaceAll("\r\n", "\n").trim();
  if ([...note].length > 200) return { ok: false, problem: noteTooLong };
  return { ok: true, note: note || null };
}
