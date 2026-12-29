"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { cityName } from "@/lib/cities";
import { canCancel, explain, type MyRequest, stateNames } from "@/lib/requests";
import { rangeParts } from "@/lib/times";
import { NameBadge } from "../name-badge";
import { orTell } from "../or-tell";
import { cancelRequest, type CancelState } from "./actions";
import form from "../form.module.css";
import styles from "./requests.module.css";

const cancel = orTell<CancelState, string>(cancelRequest, { problem: "לא הצלחנו לבטל את הבקשה.\nאפשר לנסות שוב." });

/** The parent's requests, with cancelling one that is still pending (AC4.14). */
export function RequestList({ requests, justSent }: { requests: MyRequest[]; justSent: boolean }) {
  const [state, action, pending] = useActionState(cancel, {
    done: justSent ? "הבקשה נשלחה.\nהתשובה תופיע כאן." : undefined,
  });
  const [asked, setAsked] = useState(""); // the request that the window asks about
  const windowRef = useRef<HTMLDialogElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);

  // So that reloading the screen does not say again that the request was sent.
  useEffect(() => {
    if (justSent) window.history.replaceState(null, "", "/requests");
  }, [justSent]);

  // The button that was pressed may be gone, so the keyboard continues from the message.
  const first = useRef(state);
  useEffect(() => {
    if (state !== first.current) messageRef.current?.focus();
  }, [state]);

  return (
    <>
      <div ref={messageRef} tabIndex={-1} className={styles.message}>
        {state.problem && !pending && (
          <p role="alert" className={form.problem}>
            {state.problem}
          </p>
        )}
        <p role="status" className={styles.done}>
          {pending ? "מבטלים..." : state.done}
        </p>
      </div>
      <ul className={styles.requests}>
        {requests.map((request) => {
          const { day, hours } = rangeParts(request.starts_at, request.ends_at);
          const explanation = explain(request);
          return (
            <li key={request.id}>
              <div className={styles.top}>
                <h2>
                  <NameBadge name={request.first_name} shape={request.badge_shape} color={request.badge_color} />
                </h2>
                <div>
                  <p className={`${styles.state} ${styles[request.state] ?? ""}`}>{stateNames[request.state]}</p>
                  <p className={styles.when}>{day}</p>
                  <p className={styles.when}>{hours}</p>
                  <p className={styles.soft}>{cityName(request.area)}</p>
                </div>
              </div>
              {request.note && <p className={styles.lines}>ההערה שלך: {request.note}</p>}
              {explanation && (
                <p className={`${styles.lines} ${request.state === "pending" ? styles.soft : ""}`}>{explanation}</p>
              )}
              {canCancel(request) && (
                <div className={styles.buttons}>
                  <button
                    type="button"
                    className={styles.cancel}
                    onClick={() => {
                      if (pending) return;
                      setAsked(request.id);
                      windowRef.current?.showModal();
                      backRef.current?.focus(); // so that pressing Enter twice does not cancel
                    }}
                  >
                    ביטול הבקשה
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <dialog ref={windowRef} className={form.window} aria-labelledby="cancel-title" aria-describedby="cancel-text">
        <h2 id="cancel-title">לבטל את הבקשה?</h2>
        <p id="cancel-text" className={styles.lines}>
          {"אי אפשר לשחזר בקשה שבוטלה.\nאפשר לשלוח בקשה חדשה."}
        </p>
        <button
          type="button"
          className={form.primary}
          onClick={() => {
            windowRef.current?.close();
            startTransition(() => action(asked));
          }}
        >
          כן, לבטל
        </button>
        <button ref={backRef} type="button" className={form.secondary} onClick={() => windowRef.current?.close()}>
          חזרה
        </button>
      </dialog>
    </>
  );
}
