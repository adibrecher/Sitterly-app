import Image from "next/image";
import Link from "next/link";
import styles from "./page.module.css";

export default function WelcomePage() {
  return (
    <main className={styles.main}>
      <div className={styles.sentences}>
        <h1>
          מוצאים בייביסיטר בלי לשאול <span className={styles.together}>את כל השכונה.</span>
        </h1>
        <p>מחפשים, שולחים בקשה, ויוצאים.</p>
      </div>
      <nav className={styles.actions}>
        <Link href="/sign-up" className={styles.primary}>
          להרשמה מהירה
        </Link>
        <Link href="/sign-in" className={styles.secondary}>
          להתחברות
        </Link>
      </nav>
      <Image
        className={styles.drawing}
        src="/welcome.svg"
        alt="בחורה צעירה מרימה ילד"
        width={390}
        height={420}
        preload
      />
      <p className={styles.name}>Sitterly</p>
    </main>
  );
}
