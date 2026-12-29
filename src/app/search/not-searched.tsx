import Link from "next/link";
import screen from "../screen.module.css";
import styles from "./search.module.css";

/** Shown for an address whose search cannot run, for example an old one whose hours have passed. */
export function NotSearched({ query, problem }: { query: string; problem: string }) {
  return (
    <>
      <header className={screen.header}>
        <h1>החיפוש לא הושלם</h1>
      </header>
      <main className={screen.main}>
        <p className={screen.lines}>{problem}</p>
        <Link href={`/search?${query}`} className={styles.button}>
          לשינוי החיפוש
        </Link>
      </main>
    </>
  );
}
