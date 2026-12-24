"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "./actions";
import styles from "../form.module.css";

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <form key={JSON.stringify(state)} action={action} className={styles.form}>
      <div className={styles.field}>
        <label htmlFor="email">מייל</label>
        <input id="email" name="email" type="email" autoComplete="email" defaultValue={state.email} />
      </div>
      <div className={styles.field}>
        <label htmlFor="password">סיסמה</label>
        <input id="password" name="password" type="password" autoComplete="current-password" />
      </div>
      {state.problem && (
        <p role="alert" className={styles.problem}>
          {state.problem}
        </p>
      )}
      <button type="submit" className={styles.primary} disabled={pending}>
        להתחברות
      </button>
      <p className={styles.other}>
        אין לך חשבון? <Link href="/sign-up">להרשמה מהירה</Link>
      </p>
    </form>
  );
}
