import type { Metadata } from "next";
import { connection } from "next/server";
import { israelToday } from "@/lib/sign-up";
import { SignUpForm } from "./sign-up-form";
import styles from "../form.module.css";

export const metadata: Metadata = { title: "הרשמה | Sitterly" };

export default async function SignUpPage() {
  // Built on each visit, so the form follows today's date.
  await connection();
  return (
    <main className={styles.main}>
      <h1>הרשמה מהירה</h1>
      <SignUpForm today={israelToday()} />
    </main>
  );
}
