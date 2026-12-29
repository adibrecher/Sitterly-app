import Link from "next/link";
import type { ReactNode } from "react";
import { BarDot } from "./bar-dot";
import styles from "./parent-screens.module.css";

/** Screens of one side, with a bar at the bottom that moves between them. */
export function ScreensBar(props: {
  screens: Record<string, string>;
  current: string;
  children: ReactNode;
  hidden?: boolean;
  /** The list of requests, which gets a dot when the other side cancelled a booking (AC4.11). */
  list: string;
  /** Whether that dot shows when the bar is drawn. */
  dot: boolean;
}) {
  return (
    <div className={styles.screens}>
      {props.children}
      {!props.hidden && (
        <nav aria-label="ניווט ראשי" className={styles.bar}>
          <ul>
            {Object.entries(props.screens).map(([path, name]) => (
              <li key={path}>
                <Link
                  href={path}
                  aria-current={path === props.current ? "page" : undefined}
                >
                  {name}
                  {path === props.list && path !== props.current && <BarDot initial={props.dot} />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
