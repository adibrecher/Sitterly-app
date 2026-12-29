import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { israelToday } from "@/lib/sign-up";
import { SignUpForm } from "./sign-up-form";
import styles from "../form.module.css";

export const metadata: Metadata = { title: "הרשמה | Sitterly" };

export default async function SignUpPage() {
  // Built on each visit, so the form follows today's date.
  await connection();
  return (
    <div className={styles.beside}>
      <main className={styles.main}>
        <h1>הרשמה מהירה</h1>
        <p className={styles.explain}>שדות עם * הם חובה.</p>
        <SignUpForm today={israelToday()} />
      </main>
      <div className={styles.drawing}>
        <Image src="/welcome.svg" alt="" width={390} height={420} />
      </div>
    </div>
  );
}
