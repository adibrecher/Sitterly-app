import styles from "./form.module.css";

/** Shown until the server has the details of the screen. */
export default function LoadingScreen() {
  return (
    <main className={styles.main}>
      <p role="status">טוענים...</p>
    </main>
  );
}
