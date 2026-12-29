"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { hasUnseenCancellations } from "./unseen-cancellations";
import styles from "./parent-screens.module.css";

/**
 * The dot next to the list in the bar (AC4.11). It asks the database again each time a screen opens,
 * also when the bar itself is not drawn again, such as between screens of one layout or after Back.
 */
export function BarDot(props: { initial: boolean }) {
  const pathname = usePathname();
  const [shown, setShown] = useState(props.initial);
  useEffect(() => {
    let current = true;
    hasUnseenCancellations().then(
      (answer) => current && setShown(answer),
      () => {}, // without an answer the dot stays as it was
    );
    return () => {
      current = false;
    };
  }, [pathname]);
  if (!shown) return null;
  return (
    <span className={styles.dot}>
      <span className={styles.unseen}>, יש ביטול חדש</span>
    </span>
  );
}
