import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./parent-screens.module.css";

/** Screens of one side, with a bar at the bottom that moves between them. */
export function ScreensBar(props: {
  screens: Record<string, string>;
  current: string;
  children: ReactNode;
  hidden?: boolean;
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
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
