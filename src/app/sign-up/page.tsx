import type { Metadata } from "next";
import { israelToday } from "@/lib/sign-up";
import { SignUpForm } from "./sign-up-form";
import styles from "../form.module.css";

export const metadata: Metadata = { title: "הרשמה | Sitterly" };

export default function SignUpPage() {
  return (
    <main className={styles.main}>
      <h1>הרשמה מהירה</h1>
      <SignUpForm thisYear={Number(israelToday().slice(0, 4))} />
    </main>
  );
}
