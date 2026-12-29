"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import {
  type ReactNode,
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { type ActionState, failed, type RequestAction } from "./request-answer";
import form from "./form.module.css";
import styles from "./requests/requests.module.css";

/** One request, drawn by the screen, with the buttons that fit its state. */
export type Card = {
  id: string;
  body: ReactNode;
  actions: RequestAction[];
  /** The other side of an accepted booking (AC4.16). */
  call?: { phone: string; name: string };
  /** The date and hours, for the windows of an answer. */
  when?: string;
  /** What accepting shares, for its window. */
  shares?: string;
  /** The parent can send a new request after cancelling, so the cancel windows say so. */
  resend?: boolean;
  /** The other side cancelled this booking, and the list shows it for the first time (AC4.11). */
  isNew?: boolean;
};

/** The copies of the lists that were already on the screen since the page was loaded. */
const shownCopies = new Set<string>();

type Act = (
  previous: ActionState,
  details: { action: RequestAction; id: string },
) => Promise<ActionState>;

const buttons: Record<RequestAction, { label: string; style: string }> = {
  accept: { label: "אישור", style: "accept" },
  decline: { label: "דחייה", style: "quiet" },
  cancel: { label: "ביטול הבקשה", style: "cancel" },
  cancelBooking: { label: "ביטול ההזמנה", style: "cancel" },
  delete: { label: "מחיקה מהרשימה", style: "quiet" },
};

const resend = (card: Card) => (card.resend ? "\nאפשר לשלוח בקשה חדשה." : "");

type ListProps = {
  cards: Card[];
  act: Act;
  message?: string;
  path: string;
  empty: ReactNode;
};

/** Every button asks first, because none of them can be undone (AC4.3, AC4.9, AC4.14, AC4.15). */
const windows: Record<
  RequestAction,
  { title: string; text: (card: Card) => string; yes: string; working: string }
> = {
  accept: {
    title: "לאשר את הבקשה?",
    text: (card) => [card.when, card.shares].filter(Boolean).join("\n"),
    yes: "כן, לאשר",
    working: "שולחים את התשובה...",
  },
  decline: {
    title: "לדחות את הבקשה?",
    text: (card) =>
      [card.when, "אי אפשר לשנות את התשובה אחרי הדחייה."]
        .filter(Boolean)
        .join("\n"),
    yes: "כן, לדחות",
    working: "שולחים את התשובה...",
  },
  cancel: {
    title: "לבטל את הבקשה?",
    text: (card) => [card.when, "אי אפשר לשחזר בקשה שבוטלה." + resend(card)].filter(Boolean).join("\n"),
    yes: "כן, לבטל",
    working: "מבטלים...",
  },
  cancelBooking: {
    title: "לבטל את ההזמנה?",
    text: (card) => [card.when, "אי אפשר לשחזר הזמנה שבוטלה." + resend(card)].filter(Boolean).join("\n"),
    yes: "כן, לבטל",
    working: "מבטלים...",
  },
  delete: {
    title: "למחוק את הבקשה מהרשימה?",
    text: () => "הבקשה תימחק רק מהרשימה שלך.\nאי אפשר להחזיר אותה.",
    yes: "כן, למחוק",
    working: "מוחקים...",
  },
};

/**
 * The list, only while it is what the server just sent. Back shows the copy that the browser kept, which
 * can still have a phone after the booking was cancelled (AC4.11, AC4.12). That copy is not shown: the
 * screen asks the server again.
 */
export function RequestCards(props: ListProps & { copy: string }) {
  const { copy, ...list } = props;
  const router = useRouter();
  const [old, setOld] = useState(() => (shownCopies.has(copy) ? copy : null));

  useEffect(() => {
    shownCopies.add(copy);
  }, [copy]);

  useEffect(() => {
    if (old === copy) router.refresh();
  }, [old, copy, router]);

  // The browser can also keep the whole page, as it was, and show it again. So the list is hidden when the
  // page is left, and asked for again if the page returns.
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const left = () => {
      if (listRef.current) listRef.current.hidden = true;
    };
    const shown = (event: PageTransitionEvent) => {
      if (event.persisted) setOld(copy);
    };
    window.addEventListener("pagehide", left);
    window.addEventListener("pageshow", shown);
    return () => {
      window.removeEventListener("pagehide", left);
      window.removeEventListener("pageshow", shown);
    };
  }, [copy]);

  if (old === copy) return <p role="status">טוענים...</p>;
  return (
    <div ref={listRef}>
      <CardList {...list} />
    </div>
  );
}

/** A list of requests whose buttons ask in a window, and then tell what happened. */
function CardList(props: ListProps) {
  const [state, action, pending] = useActionState(
    async (
      previous: ActionState,
      details: { action: RequestAction; id: string },
    ) => {
      try {
        return await props.act(previous, details);
      } catch (error) {
        unstable_rethrow(error); // a move to another screen, such as sign-in
        return { problem: failed[details.action] }; // no answer at all, for example without a connection
      }
    },
    { done: props.message },
  );
  const [asked, setAsked] = useState<{
    action: RequestAction;
    card: Card;
  } | null>(null);
  const [working, setWorking] = useState("");
  const windowRef = useRef<HTMLDialogElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);

  // So that reloading the screen does not show the first message again.
  useEffect(() => {
    if (props.message) window.history.replaceState(null, "", props.path);
  }, [props.message, props.path]);

  // The button that was pressed may be gone, so the keyboard continues from the message.
  const first = useRef(state);
  useEffect(() => {
    if (state !== first.current) messageRef.current?.focus();
  }, [state]);

  const open = (action: RequestAction, card: Card) => {
    if (pending) return;
    setAsked({ action, card });
    windowRef.current?.showModal();
    backRef.current?.focus(); // so that pressing Enter twice does nothing
  };
  const shown = asked && windows[asked.action];

  return (
    <>
      <div ref={messageRef} tabIndex={-1} className={styles.message}>
        {state.problem && !pending && (
          <p role="alert" className={form.problem}>
            {state.problem}
          </p>
        )}
        <p role="status" className={styles.done}>
          {pending ? working : state.done}
        </p>
      </div>
      {props.cards.length === 0 ? (
        props.empty
      ) : (
        <ul className={styles.requests}>
          {props.cards.map((card) => (
            <li key={card.id} className={card.isNew ? styles.new : undefined}>
              {card.isNew && <p className={styles.newTag}>חדש</p>}
              {card.body}
              {(card.call || card.actions.length > 0) && (
                <div className={styles.buttons}>
                  {card.call && (
                    <a href={`tel:${card.call.phone}`} className={styles.call}>
                      חיוג ל{card.call.name}
                    </a>
                  )}
                  {card.actions.map((action) => (
                    <button
                      key={action}
                      type="button"
                      className={styles[buttons[action].style]}
                      onClick={() => open(action, card)}
                    >
                      {buttons[action].label}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <dialog
        ref={windowRef}
        className={form.window}
        aria-labelledby="window-title"
        aria-describedby="window-text"
      >
        <h2 id="window-title">{shown?.title}</h2>
        <p id="window-text" className={styles.lines}>
          {asked && shown?.text(asked.card)}
        </p>
        <button
          type="button"
          className={form.primary}
          onClick={() => {
            windowRef.current?.close();
            if (!asked) return;
            setWorking(windows[asked.action].working);
            startTransition(() =>
              action({ action: asked.action, id: asked.card.id }),
            );
          }}
        >
          {shown?.yes}
        </button>
        <button
          ref={backRef}
          type="button"
          className={form.secondary}
          onClick={() => windowRef.current?.close()}
        >
          חזרה
        </button>
      </dialog>
    </>
  );
}
