import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./parent-screens.module.css";

const screens = { "/search": "חיפוש", "/requests": "הבקשות שלי" };

/** The parent's screens, with a bar at the bottom that moves between them. */
export function ParentScreens(props: { current: keyof typeof screens; children: ReactNode }) {
  return (
    <div className={styles.screens}>
      {props.children}
      <nav aria-label="ניווט ראשי" className={styles.bar}>
        <ul>
          {Object.entries(screens).map(([path, name]) => (
            <li key={path}>
              <Link href={path} aria-current={path === props.current ? "page" : undefined}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
