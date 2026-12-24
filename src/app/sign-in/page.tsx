import type { Metadata } from "next";
import { SignInForm } from "./sign-in-form";
import styles from "../form.module.css";

export const metadata: Metadata = { title: "התחברות | Sitterly" };

export default function SignInPage() {
  return (
    <main className={styles.main}>
      <h1>התחברות</h1>
      <SignInForm />
    </main>
  );
}
