"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { orTell } from "../../or-tell";
import { sendRequest, type SendDetails, type SendState } from "./actions";
import form from "../../form.module.css";
import screen from "../../screen.module.css";
import styles from "../search.module.css";

const send = orTell<SendState, SendDetails>(sendRequest, { problem: "לא הצלחנו לשלוח את הבקשה.\nאפשר לנסות שוב." });

/** The hours of the search, an optional note, and sending them as a request (AC4.1). */
export function SendRequest(props: { sitter: { id: string; name: string }; query: string; summary: string }) {
  const [state, action, pending] = useActionState(send, {});
  const noteRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state.note) noteRef.current?.focus();
  }, [state]);

  return (
    <form
      noValidate
      className={`${form.form} ${styles.request}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const note = noteRef.current!.value;
        startTransition(() => action({ sitter: props.sitter.id, query: props.query, note }));
      }}
    >
      <section className={styles.hours} aria-labelledby="hours-title">
        <h2 id="hours-title">הבקשה שלך</h2>
        <p>{props.summary}</p>
        <div className={`${form.field} ${styles.note}`}>
          <label htmlFor="note">הערה</label>
          <p id="note-help" className={screen.note}>
            לא חובה, עד 200 תווים.
          </p>
          <textarea
            ref={noteRef}
            id="note"
            rows={3}
            aria-invalid={state.note ? true : undefined}
            aria-describedby={state.note ? "note-help note-error" : "note-help"}
          />
          {state.note && (
            <p id="note-error" className={form.error}>
              {state.note}
            </p>
          )}
        </div>
      </section>
      {state.problem && !pending && (
        <div>
          <p role="alert" className={form.problem}>
            {state.problem}
          </p>
          {state.alreadySent && <Link href="/requests">לבקשות שלי</Link>}
        </div>
      )}
      <button type="submit" className={form.primary} aria-disabled={pending}>
        {pending ? "שולחים..." : "שליחת בקשה"}
      </button>
      <p className={screen.note}>שם המשפחה של {props.sitter.name} ומספרי הטלפון יוצגו רק אחרי אישור.</p>
    </form>
  );
}
