/** What a button on a request does. A call button is a link, so it is not here. */
export type RequestAction = "accept" | "decline" | "cancel" | "cancelBooking" | "delete";

/** The answer of the server to a button, in words. */
export type ActionState = { done?: string; problem?: string };

/** What the screen says when the server does not answer at all, for example without a connection. */
export const failed: Record<RequestAction, string> = {
  accept: "לא הצלחנו לשלוח את התשובה.\nאפשר לנסות שוב.",
  decline: "לא הצלחנו לשלוח את התשובה.\nאפשר לנסות שוב.",
  cancel: "לא הצלחנו לבטל את הבקשה.\nאפשר לנסות שוב.",
  cancelBooking: "לא הצלחנו לבטל את ההזמנה.\nאפשר לנסות שוב.",
  delete: "לא הצלחנו למחוק את הבקשה.\nאפשר לנסות שוב.",
};

/** What the database answers when it refuses to delete. */
export const deleteRefusals: Record<string, ActionState> = {
  request_still_open: { problem: "אפשר למחוק רק בקשה שכבר לא יכולה להתקיים." },
};

/** What the database answers when it does not cancel a booking (AC4.9). */
export const bookingRefusals: Record<string, ActionState> = {
  booking_not_accepted: { done: "ההזמנה כבר בוטלה." }, // by the other side, or on another phone
  booking_already_started: { problem: "ההזמנה כבר התחילה, ולכן היא לא בוטלה." },
};
