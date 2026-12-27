import type { Metadata } from "next";
import Link from "next/link";
import { cityName } from "@/lib/cities";
import { findSitters } from "@/lib/find-sitters";
import { NameBadge } from "../../name-badge";
import { NotSearched } from "../not-searched";
import screen from "../../screen.module.css";
import styles from "../search.module.css";

export const metadata: Metadata = { title: "פרופיל | Sitterly" };

const yearsText = (years: number) => (years === 0 ? "אין" : years === 1 ? "שנה" : `${years} שנים`);

/** S5: one of the results. The search runs again, so it opens only while she is free for the hours. */
export default async function SitterPage({ params, searchParams }: PageProps<"/search/[id]">) {
  const { id } = await params;
  const found = await findSitters(await searchParams);
  if (!found.ok) return <NotSearched query={found.query} problem={found.problem} />;
  const sitter = found.sitters.find(({ sitter_id }) => sitter_id === id);

  return (
    <>
      <header className={screen.header}>
        <Link href={`/search/results?${found.query}`} className={styles.back}>
          חזרה לתוצאות
        </Link>
        <h1>{sitter ? `הפרופיל של ${sitter.first_name}` : "הפרופיל לא זמין"}</h1>
      </header>
      <main className={screen.main}>
        {sitter ? (
          <>
            <div className={styles.badge}>
              <NameBadge name={sitter.first_name} shape={sitter.badge_shape} color={sitter.badge_color} large />
            </div>
            <dl className={styles.facts}>
              <div>
                <dt>מגיעה ל</dt>
                <dd>{sitter.cities.map(cityName).join(", ")}</dd>
              </div>
              <div>
                <dt>גיל</dt>
                <dd>{sitter.age}</dd>
              </div>
              <div>
                <dt>ניסיון</dt>
                <dd>{yearsText(sitter.experience_years)}</dd>
              </div>
              <div>
                <dt>לשעה</dt>
                <dd>{sitter.hourly_rate} ₪</dd>
              </div>
            </dl>
            <p className={styles.lines}>{sitter.description}</p>
            <section className={styles.hours} aria-labelledby="hours-title">
              <h2 id="hours-title">השעות שחיפשת</h2>
              <p>{found.summary}</p>
            </section>
          </>
        ) : (
          <p>הבייביסיטר כבר לא מופיעה בתוצאות של החיפוש הזה.</p>
        )}
      </main>
    </>
  );
}
