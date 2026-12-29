import type { Metadata } from "next";
import Link from "next/link";
import styles from "./form.module.css";

export const metadata: Metadata = { title: "המסך לא נמצא | Sitterly" };

/** Shown for an address that does not exist. The first screen sends a signed-in user to their own. */
export default function NotFound() {
  return (
    <main className={styles.main}>
      <h1>המסך לא נמצא</h1>
      <p>הכתובת הזאת לא קיימת באתר.</p>
      <p className={styles.other}>
        <Link href="/">לדף הראשון</Link>
      </p>
    </main>
  );
}
