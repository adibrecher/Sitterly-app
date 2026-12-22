import styles from "./page.module.css";

export default function WelcomePage() {
  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <h1 className={styles.name}>Sitterly</h1>
        <p className={styles.sentence}>מוצאים שמרטפית פנויה, שולחים בקשה ומקבלים תשובה.</p>
      </div>
    </main>
  );
}
