import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../sign-in/actions";
import styles from "../form.module.css";

export const metadata: Metadata = { title: "Sitterly" };

/** A temporary screen after signing in, until search (S3) and the babysitter's profile (S7) exist. */
export default async function HomePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, first_name")
    .eq("user_id", data.user.id)
    .single();
  if (!profile) redirect("/sign-in");

  return (
    <main className={styles.main}>
      <h1>שלום {profile.first_name}</h1>
      <p>{profile.role === "parent" ? "נרשמת כהורה." : "נרשמת כבייביסיטר."}</p>
      <form action={signOut}>
        <button type="submit" className={styles.secondary}>
          יציאה
        </button>
      </form>
    </main>
  );
}
