import Link from "next/link";
import type { ReactNode } from "react";
import { BarDot } from "./bar-dot";
import { signOut } from "./sign-in/actions";
import styles from "./parent-screens.module.css";

/**
 * Screens of one side, with a bar that moves between them. It is at the bottom on a phone,
 * and at the top, with the name and the sign-out button, on a computer (AC5.3).
 */
export function ScreensBar(props: {
  screens: Record<string, string>;
  current: string;
  children: ReactNode;
  /** No moving between screens yet. */
  hidden?: boolean;
  /** The list of requests, which gets a dot when the other side cancelled a booking (AC4.11). */
  list: string;
  /** Whether that dot shows when the bar is drawn. */
  dot: boolean;
}) {
  return (
    <div className={styles.screens}>
      <div className={`${styles.bar} ${props.hidden ? styles.withoutMenu : ""}`}>
        <div className={styles.inner}>
          <span className={styles.logo}>Sitterly</span>
          {!props.hidden && (
            <nav aria-label="ניווט ראשי">
              <ul>
                {Object.entries(props.screens).map(([path, name]) => (
                  <li key={path}>
                    <Link href={path} aria-current={path === props.current ? "page" : undefined}>
                      {name}
                      {path === props.list && path !== props.current && <BarDot initial={props.dot} />}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <form action={signOut} className={styles.signOut}>
            <button type="submit">יציאה</button>
          </form>
        </div>
      </div>
      {props.children}
    </div>
  );
}
