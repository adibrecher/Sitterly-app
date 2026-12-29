"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { checkSignUp, longestName } from "@/lib/sign-up";
import { signUp, type SignUpState } from "./actions";
import styles from "../form.module.css";
import screen from "../screen.module.css";

const months = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];

const Required = () => <span className={screen.required}> *</span>;

/** Text fields keep what the user typed after a failed attempt, except the password. */
function Field(props: {
  name: string;
  label: string;
  type?: string;
  state: SignUpState;
  autoComplete?: string;
  help?: string;
  maxLength?: number;
  optional?: boolean;
}) {
  const error = props.state.errors[props.name as keyof SignUpState["errors"]];
  const describedBy = [props.help && `${props.name}-help`, error && `${props.name}-error`].filter(Boolean).join(" ");
  return (
    <div className={styles.field}>
      <label htmlFor={props.name}>
        {props.label}
        {!props.optional && <Required />}
      </label>
      {props.help && (
        <p id={`${props.name}-help`} className={screen.note}>
          {props.help}
        </p>
      )}
      <input
        id={props.name}
        name={props.name}
        type={props.type ?? "text"}
        autoComplete={props.autoComplete}
        maxLength={props.maxLength}
        defaultValue={props.type === "password" ? undefined : props.state.values[props.name]}
        aria-required={!props.optional}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
      />
      {error && (
        <p id={`${props.name}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

export function SignUpForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(signUp, { errors: {}, values: {} });
  const [role, setRole] = useState(state.values.role ?? "");
  const [withLastName, setWithLastName] = useState(false);
  const years = Array.from({ length: 70 }, (_, i) => Number(today.slice(0, 4)) - 14 - i);
  const windowRef = useRef<HTMLDialogElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const birthError = state.errors.birth_date;

  return (
    // The key resets the fields to the values the server sent back after each attempt.
    <form
      key={JSON.stringify(state)}
      action={action}
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        const { submitter } = event.nativeEvent as SubmitEvent;
        if ((submitter as HTMLButtonElement | null)?.name === "confirmed") {
          windowRef.current?.close();
          return;
        }
        // Asks only when the details are valid. Otherwise the server names what to fix.
        const details = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, String(value)]));
        const check = checkSignUp(details, today);
        if (check.ok) {
          event.preventDefault();
          setWithLastName(Boolean(check.data.last_name));
          windowRef.current?.showModal();
          backRef.current?.focus(); // so that pressing Enter twice does not confirm
        }
      }}
    >
      <fieldset
        className={styles.choice}
        aria-describedby={state.errors.role ? "role-error" : undefined}
      >
        <legend>
          נרשמים בתור
          <Required />
        </legend>
        <label>
          <input
            type="radio"
            name="role"
            value="parent"
            onChange={() => setRole("parent")}
            defaultChecked={state.values.role === "parent"} />
          הורה
        </label>
        <label>
          <input
            type="radio"
            name="role"
            value="babysitter"
            onChange={() => setRole("babysitter")}
            defaultChecked={state.values.role === "babysitter"} />
          בייביסיטר
        </label>
        {state.errors.role && (
          <p id="role-error" className={styles.error}>
            {state.errors.role}
          </p>
        )}
      </fieldset>

      <Field name="first_name" label="שם פרטי" state={state} autoComplete="given-name" maxLength={longestName} />

      {/* Only a babysitter must give a last name (AC1.4). */}
      <Field
        name="last_name"
        label="שם משפחה"
        state={state}
        autoComplete="family-name"
        maxLength={longestName}
        help={role === "parent" ? "לא חובה" : undefined}
        optional={role !== "babysitter"}
      />

      {role === "babysitter" && (
        <>
          <fieldset className={styles.date} aria-describedby={birthError ? "birth_date-error" : undefined}>
            <legend>
              תאריך לידה
              <Required />
            </legend>
            <label>
              <span>יום</span>
              <select name="birth_day" defaultValue={state.values.birth_day ?? ""} aria-label="יום" aria-required="true">
                <option value="">יום</option>
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>חודש</span>
              <select name="birth_month" defaultValue={state.values.birth_month ?? ""} aria-label="חודש" aria-required="true">
                <option value="">חודש</option>
                {months.map((month, i) => (
                  <option key={month} value={i + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>שנה</span>
              <select name="birth_year" defaultValue={state.values.birth_year ?? ""} aria-label="שנה" aria-required="true">
                <option value="">שנה</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
            {birthError && (
              <p id="birth_date-error" className={styles.error}>
                {birthError}
              </p>
            )}
          </fieldset>
        </>
      )}

      <Field
        name="phone"
        label="טלפון נייד"
        type="tel"
        state={state}
        autoComplete="tel"
        help={
          role === "parent"
            ? "מספר הטלפון יוצג לבייביסיטר רק אחרי אישור הבקשה"
            : role === "babysitter"
              ? "מספר הטלפון יוצג להורה רק אחרי אישור הבקשה"
              : undefined
        }
      />
      <Field name="email" label="מייל" type="email" state={state} autoComplete="email" />
      <Field name="password" label="סיסמה" type="password" state={state} autoComplete="new-password" />

      <div className={styles.check}>
        <label>
          <input
            type="checkbox"
            name="adult"
            aria-required="true"
            defaultChecked={state.values.adult === "on"}
            aria-describedby={state.errors.adult ? "adult-error" : undefined}
          />
          <span>
            מלאו לי 18
            <Required />
          </span>
        </label>
        {state.errors.adult && (
          <p id="adult-error" className={styles.error}>
            {state.errors.adult}
          </p>
        )}
      </div>

      {state.problem && (
        <p role="alert" className={styles.problem}>
          {state.problem}
        </p>
      )}

      <button type="submit" className={styles.primary} disabled={pending}>
        {pending ? "יוצרים חשבון..." : "יצירת חשבון"}
      </button>
      <p className={styles.other}>
        כבר יש לך חשבון? <Link href="/sign-in">להתחברות</Link>
      </p>

      <dialog ref={windowRef} className={styles.window} aria-labelledby="confirm-title" aria-describedby="confirm-text">
        <h2 id="confirm-title">הפרטים נכונים?</h2>
        <p id="confirm-text">
          {role === "babysitter"
            ? "אחרי יצירת החשבון אי אפשר לשנות את השם, שם המשפחה ותאריך הלידה."
            : withLastName
              ? "אחרי יצירת החשבון אי אפשר לשנות את השם ושם המשפחה."
              : "אחרי יצירת החשבון אי אפשר לשנות את השם."}
        </p>
        <button type="submit" name="confirmed" value="yes" className={styles.primary}>
          כן, ליצור חשבון
        </button>
        <button ref={backRef} type="button" className={styles.secondary} onClick={() => windowRef.current?.close()}>
          חזרה לתיקון
        </button>
      </dialog>
    </form>
  );
}
