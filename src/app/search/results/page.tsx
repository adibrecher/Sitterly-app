import type { Metadata } from "next";
import Link from "next/link";
import { cityName } from "@/lib/cities";
import { findSitters } from "@/lib/find-sitters";
import { experienceText, resultsTitle } from "@/lib/search";
import { NameBadge } from "../../name-badge";
import { NotSearched } from "../not-searched";
import screen from "../../screen.module.css";
import styles from "../search.module.css";

export const metadata: Metadata = { title: "תוצאות החיפוש | Sitterly" };

/** S4: who is free, in the order the database gives (AC3.1 to AC3.3, AC3.9). */
export default async function ResultsPage({ searchParams }: PageProps<"/search/results">) {
  const found = await findSitters(await searchParams);
  if (!found.ok) return <NotSearched query={found.query} problem={found.problem} />;
  const { query, summary, sitters } = found;

  return (
    <>
      <header className={screen.header}>
        <Link href={`/search?${query}`} className={styles.back}>
          חזרה לחיפוש
        </Link>
        <h1>{resultsTitle(sitters.length)}</h1>
        <p>{summary}</p>
      </header>
      <main className={screen.main}>
        {sitters.length === 0 && (
          <>
            <p>אפשר לנסות שעות אחרות או עיר אחרת.</p>
            <Link href={`/search?${query}`} className={styles.button}>
              לשינוי החיפוש
            </Link>
          </>
        )}
        <ul className={styles.results}>
          {sitters.map((sitter) => (
            <li key={sitter.sitter_id}>
              <div className={styles.sitter}>
                <h2>
                  <NameBadge name={sitter.first_name} shape={sitter.badge_shape} color={sitter.badge_color} />
                </h2>
                <div>
                  <p className={styles.rate}>{sitter.hourly_rate} ₪ לשעה</p>
                  <p>
                    בת {sitter.age}, {experienceText(sitter.experience_years)}
                  </p>
                  <p>מגיעה ל: {sitter.cities.map(cityName).join(", ")}</p>
                </div>
              </div>
              <Link href={`/search/${sitter.sitter_id}?${query}`} className={styles.button}>
                לפרופיל של {sitter.first_name}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
