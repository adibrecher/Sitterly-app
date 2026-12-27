"use client";

import styles from "./form.module.css";

/** Shown instead of a screen that could not load, for example when the database does not answer. */
export default function ErrorScreen() {
  return (
    <main className={styles.main}>
      <h1>משהו השתבש</h1>
      <p role="alert">לא הצלחנו לטעון את המסך.</p>
      <button type="button" className={styles.primary} onClick={() => window.location.reload()}>
        לנסות שוב
      </button>
    </main>
  );
}
