import Image from "next/image";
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
      <Image
        className={styles.drawing}
        src="/welcome.svg"
        alt="בחורה צעירה מרימה ילד"
        width={390}
        height={420}
        priority
      />
      <p className={styles.name}>Sitterly</p>
    </main>
  );
}
