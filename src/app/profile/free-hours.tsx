"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { dayOptions, hourOptions, monthOptions, type TimeField } from "@/lib/times";
import { PickList } from "../pick-list";
import { addHours, deleteHours, type HoursState } from "./hours-actions";
import { orTell } from "./or-tell";
import form from "../form.module.css";
import styles from "./profile.module.css";

const problem = "לא הצלחנו לשמור את השינוי.\nאפשר לנסות שוב.";
const change = orTell<HoursState>(
  (previous, details) => (details.has("id") ? deleteHours(previous, details) : addHours(previous, details)),
  { errors: {}, problem },
);
const nothing = { month: "", day: "", start: "", end: "" };

/** Her coming free hours, with adding and deleting (AC2.2 to AC2.4). `today` is the date in Israel. */
export function FreeHours({ hours, today }: { hours: { id: string; text: string }[]; today: string }) {
  const [state, action, pending] = useActionState(change, { errors: {} });
  const [adding, setAdding] = useState(false);
  // The form was closed without adding: the keyboard continues from the button that opens it,
  // and old messages do not come back with the form.
  const [closed, setClosed] = useState(false);
  const [chosen, setChosen] = useState<Record<TimeField, string>>(nothing);
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);

  // After a change is saved, close the form.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state.added) {
      setAdding(false);
      setChosen(nothing);
    }
  }
  // The button that was pressed is gone, so the keyboard continues from here,
  // or from the title if the form is open.
  useEffect(() => {
    if (state.done) (openRef.current ?? titleRef.current)?.focus();
    // After a refused addition, move to the first field to fix.
    else formRef.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [state]);

  const send = (details: FormData) => {
    if (pending) return;
    setClosed(false);
    startTransition(() => action(details));
  };
  const pick = (field: TimeField, label: string) => ({
    name: field,
    label,
    value: chosen[field],
    error: closed ? undefined : state.errors[field],
    onChange: (value: string) =>
      // The days belong to a month, so another month clears the day.
      setChosen({ ...chosen, ...(field === "month" && value !== chosen.month && { day: "" }), [field]: value }),
  });

  return (
    <section className={styles.card} aria-labelledby="hours-title">
      <h2 id="hours-title" ref={titleRef} tabIndex={-1}>השעות הפנויות שלי</h2>
      {hours.length === 0 && <p>עוד לא הוספת שעות פנויות.</p>}
      <ul className={styles.hours}>
        {hours.map(({ id, text }) => (
          <li key={id}>
            <span>{text}</span>
            <button
              type="button"
              aria-label={`מחיקת ${text}`}
              onClick={() => {
                const details = new FormData();
                details.set("id", id);
                send(details);
              }}
            >
              מחיקה
            </button>
          </li>
        ))}
      </ul>
      {state.problem && !pending && !closed && (
        <p role="alert" className={form.problem}>
          {state.problem}
        </p>
      )}
      <p role="status" className={styles.saved}>
        {pending ? "שומרים..." : state.done}
      </p>
      {adding ? (
        <form
          ref={formRef}
          noValidate
          className={form.form}
          onSubmit={(event) => {
            event.preventDefault();
            send(new FormData(event.currentTarget));
          }}
        >
          <div className={styles.numbers}>
            <PickList {...pick("month", "חודש")} options={monthOptions(today)} autoFocus />
            <PickList
              {...pick("day", "יום")}
              options={chosen.month ? dayOptions(chosen.month, today) : []}
              empty="יש לבחור חודש קודם."
            />
            <PickList {...pick("start", "משעה")} options={hourOptions} />
            <PickList {...pick("end", "עד שעה")} options={hourOptions} />
          </div>
          <p className={styles.note}>שעת סיום מוקדמת משעת ההתחלה היא ביום למחרת.</p>
          <button type="submit" className={form.primary} aria-disabled={pending}>
            הוספה
          </button>
          <button
            type="button"
            className={form.secondary}
            onClick={() => {
              setChosen(nothing);
              setAdding(false);
              setClosed(true);
            }}
          >
            ביטול
          </button>
        </form>
      ) : (
        <button ref={openRef} type="button" className={form.secondary} autoFocus={closed} onClick={() => setAdding(true)}>
          הוספת שעות
        </button>
      )}
    </section>
  );
}
