import { describe, expect, test } from "vitest";
import { checkNote, explain, type MyRequest, stateNames } from "@/lib/requests";

const request: MyRequest = {
  id: "1", state: "pending", first_name: "ליאור", badge_shape: "star", badge_color: "pink", area: "holon",
  starts_at: "2026-12-30T18:00:00Z", ends_at: "2026-12-30T21:00:00Z", note: null,
  cancelled_by_me: false, cancelled_before_answer: false,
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
      pending: "ממתינה לתשובה", accepted: "מאושרת", declined: "נדחתה",
      expired: "פג תוקף", unavailable: "כבר לא זמינה", cancelled: "בוטלה",
    });
  });

  test("AC4.14 a cancelled request says who cancelled it, and whether it was a booking", () => {
    const cancelled = { ...request, state: "cancelled" as const };
    expect(explain(cancelled)).toBe("ההזמנה בוטלה על ידי ליאור.");
    expect(explain({ ...cancelled, cancelled_by_me: true })).toBe("ההזמנה בוטלה על ידך.");
    expect(explain({ ...cancelled, cancelled_by_me: true, cancelled_before_answer: true })).toBe(
      "הבקשה בוטלה על ידך לפני שהתקבלה תשובה.",
    );
  });
});
