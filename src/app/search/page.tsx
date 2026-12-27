import type { Metadata } from "next";
import { requireUser } from "@/lib/current-user";
import { israelToday } from "@/lib/sign-up";
import { signOut } from "../sign-in/actions";
import { SearchForm } from "./search-form";
import form from "../form.module.css";
import screen from "../screen.module.css";

export const metadata: Metadata = { title: "חיפוש בייביסיטר | Sitterly" };

/** S3, the parent's first screen (AC1.1). */
export default async function SearchPage() {
  await requireUser("parent");

  return (
    <>
      <header className={screen.header}>
        <h1>חיפוש בייביסיטר</h1>
        <p>שדות עם * הם חובה.</p>
      </header>
      <main className={screen.main}>
        <SearchForm today={israelToday()} />
        <form action={signOut} className={screen.signOut}>
          <button type="submit" className={form.secondary}>
            יציאה
          </button>
        </form>
      </main>
    </>
  );
}
