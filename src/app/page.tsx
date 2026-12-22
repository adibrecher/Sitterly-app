import styles from "./page.module.css";

export default function WelcomePage() {
  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <h1 className={styles.name}>Sitterly</h1>
        <div className={styles.sentences}>
          <p>מוצאים בייביסיטר בלי לשאול את כל השכונה.</p>
          <p>מחפשים, שולחים בקשה, ויוצאים.</p>
        </div>
      </div>
    </main>
  );
}
