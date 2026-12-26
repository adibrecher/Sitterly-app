import type { Metadata } from "next";
import { requireUser } from "@/lib/current-user";
import { signOut } from "../sign-in/actions";
import styles from "../form.module.css";

export const metadata: Metadata = { title: "Sitterly" };

/** Where everyone lands after signing in. A babysitter goes on to her profile; a parent stays until search (S3) exists. */
export default async function HomePage() {
  const { firstName } = await requireUser("parent");

  return (
    <main className={styles.main}>
      <h1>שלום {firstName}</h1>
      <p>נרשמת כהורה.</p>
      <form action={signOut}>
        <button type="submit" className={styles.secondary}>
          יציאה
        </button>
      </form>
    </main>
  );
}
