import { describe, expect, test } from "vitest";
import {
  canAnswer, canCancel, canCancelBooking, canCancelReceived, canDelete, checkNote, explain, explainReceived, fullName, type MyRequest, phoneText,
  type ReceivedRequest, type RequestState, stateNames,
} from "@/lib/requests";

const request: MyRequest = {
  id: "1", state: "pending", sitter_id: "2", first_name: "ליאור", badge_shape: "star", badge_color: "pink", area: "holon",
  starts_at: "2026-12-30T18:00:00Z", ends_at: "2026-12-30T21:00:00Z", note: null,
  cancelled_by_me: false, cancelled_before_answer: false, cancelled_new: false,
};

describe("AC4.1 the note", () => {
  test("AC4.1 it is optional, and up to 200 characters as the reader counts them", () => {
    expect(checkNote("  ")).toEqual({ ok: true, note: null });
    expect(checkNote(" שני ילדים.\r\nיש כלב. ")).toEqual({ ok: true, note: "שני ילדים.\nיש כלב." });
    expect(checkNote("🙂".repeat(200)).ok).toBe(true);
    expect(checkNote("א".repeat(201))).toEqual({ ok: false, problem: "ההערה ארוכה מדי: עד 200 תווים." });
  });
});

describe("every state is written in words", () => {
  test("AC4.7 AC4.13 the names of the states", () => {
    expect(stateNames).toEqual({
      pending: "ממתינה לתשובה", accepted: "מאושרת", declined: "נדחתה", expired: "פג תוקף",
      booked: "השעות כבר תפוסות", unavailable: "כבר לא זמינה", cancelled: "בוטלה", ended: "הסתיימה",
    });
  });

  test("AC4.7 AC4.14 what each state explains, and which requests can be cancelled", () => {
    const states = Object.keys(stateNames) as RequestState[];
    expect(states.filter((state) => canCancel({ state }))).toEqual(["pending", "unavailable"]);
    expect(explain({ ...request, state: "expired" })).toBe("לא ניתנה תשובה עד שעת ההתחלה.");
    expect(explain({ ...request, state: "declined" })).toBe("אפשר לשלוח בקשה אחרת דרך החיפוש.");
  });

  test("AC4.14 a cancelled request says who cancelled it, and whether it was a booking", () => {
    const cancelled = { ...request, state: "cancelled" as const };
    expect(explain(cancelled)).toBe("ההזמנה בוטלה על ידי ליאור.");
    expect(explain({ ...cancelled, cancelled_by_me: true })).toBe("ההזמנה בוטלה על ידך.");
    expect(explain({ ...cancelled, cancelled_by_me: true, cancelled_before_answer: true })).toBe(
      "הבקשה בוטלה על ידך לפני שהתקבלה תשובה.",
    );
    // AC4.13: the babysitter cancelled a request that she could not answer.
    expect(explain({ ...cancelled, cancelled_before_answer: true })).toBe("הבקשה בוטלה על ידי ליאור לפני שהתקבלה תשובה.");
  });
});

describe("AC4.9 which bookings can be cancelled", () => {
  test("AC4.9 only an accepted booking that has not started", () => {
    const now = new Date("2026-12-30T17:00:00Z");
    const states = Object.keys(stateNames) as RequestState[];
    expect(states.filter((state) => canCancelBooking({ ...request, state }, now))).toEqual(["accepted"]);
    expect(canCancelBooking({ ...request, state: "accepted" }, new Date("2026-12-30T18:00:00Z"))).toBe(false);
  });
});

describe("AC4.15 what can be deleted, and AC4.3 what can be answered", () => {
  const states = Object.keys(stateNames) as RequestState[];

  test("AC4.15 only a request that can no longer happen can be deleted", () => {
    expect(states.filter((state) => canDelete({ state }))).toEqual(["declined", "expired", "cancelled", "ended"]);
    expect(explain({ ...request, state: "ended" })).toBe("ההזמנה הזאת כבר עברה.");
  });

  test("AC4.3 AC4.13 only a waiting request that is not locked can be answered", () => {
    expect(states.filter((state) => canAnswer({ state }))).toEqual(["pending"]);
    // The babysitter cancels instead a request that she cannot answer.
    expect(states.filter((state) => canCancelReceived({ state }))).toEqual(["booked", "unavailable"]);
  });
});

describe("what the babysitter reads about each request", () => {
  const received: ReceivedRequest = {
    id: "1", state: "pending", parent_id: "3", first_name: "עדי", area: "holon",
    starts_at: "2026-12-30T18:00:00Z", ends_at: "2026-12-30T21:00:00Z", note: null,
    cancelled_by_me: false, cancelled_before_answer: false, cancelled_new: false,
  };

  test("AC4.4 AC4.13 each state is explained, and a locked request says why", () => {
    expect(explainReceived(received)).toBe("אישור יציג להורה את שם המשפחה שלך, ולשניכם את מספרי הטלפון.");
    expect(explainReceived({ ...received, state: "booked" })).toBe("יש לך הזמנה מאושרת בשעות האלה.");
    expect(explainReceived({ ...received, state: "unavailable" })).toBe("השעות האלה כבר לא ברשימת השעות הפנויות שלך.");
    expect(explainReceived({ ...received, state: "expired" })).toBe("לא ניתנה תשובה עד שעת ההתחלה.");
    expect(explainReceived({ ...received, state: "ended" })).toBe("ההזמנה הזאת כבר עברה.");
  });

  test("AC4.14 a cancelled request says who cancelled it", () => {
    const cancelled = { ...received, state: "cancelled" as const };
    expect(explainReceived({ ...cancelled, cancelled_before_answer: true })).toBe("הבקשה בוטלה על ידי עדי לפני שהתקבלה תשובה.");
    expect(explainReceived(cancelled)).toBe("ההזמנה בוטלה על ידי עדי.");
    expect(explainReceived({ ...cancelled, cancelled_by_me: true })).toBe("ההזמנה בוטלה על ידך.");
    expect(explainReceived({ ...cancelled, cancelled_by_me: true, cancelled_before_answer: true })).toBe(
      "הבקשה בוטלה על ידך לפני שהתקבלה תשובה.",
    );
  });

  test("AC4.16 the other side's name and phone in an accepted booking", () => {
    expect(phoneText("0501234567")).toBe("050-123-4567");
    expect(fullName("עדי", { phone: "0501234567", last_name: "Invented" })).toBe("עדי Invented");
    expect(fullName("עדי", { phone: "0501234567", last_name: null })).toBe("עדי");
  });
});
