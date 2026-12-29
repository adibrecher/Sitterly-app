import type { Metadata } from "next";
import Image from "next/image";
import { SignInForm } from "./sign-in-form";
import styles from "../form.module.css";

export const metadata: Metadata = { title: "התחברות | Sitterly" };

export default function SignInPage() {
  return (
    <div className={styles.beside}>
      <main className={styles.main}>
        <h1>התחברות</h1>
        <SignInForm />
      </main>
      <div className={styles.drawing}>
        <Image src="/welcome.svg" alt="" width={390} height={420} />
      </div>
    </div>
  );
}
