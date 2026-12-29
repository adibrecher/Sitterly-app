import type { BadgeColor, BadgeShape } from "@/lib/sitter-profile";
import styles from "./name-badge.module.css";

/**
 * A babysitter's first name inside the shape and color she chose (AC2.9).
 * The last name is only for her own profile (AC2.6): parents see it only after a request is accepted.
 */
export function NameBadge(props: {
  name: string;
  lastName?: string;
  shape: BadgeShape;
  color: BadgeColor;
  large?: boolean;
}) {
  const longest = Math.max(props.name.length, props.lastName?.length ?? 0);
  return (
    <span className={`${styles.badge} ${styles[props.shape]} ${styles[props.color]} ${props.large ? styles.large : ""}`}>
      <svg aria-hidden="true" viewBox="0 0 108 96">
        {props.shape === "star" && <polygon points="54,7 70,28 96,37 81,60 80,87 54,79 28,87 27,60 12,37 38,28" />}
        {props.shape === "cloud" && (
          <path transform="translate(0 6)" d="M28 75C12 75 3 65 3 53C3 42 11 34 22 33C25 18 38 9 53 9C66 9 77 16 82 27C96 27 105 37 105 51C105 65 96 75 82 75Z" />
        )}
        {props.shape === "heart" && (
          <path d="M54 92C20 68 5 50 5 30C5 14 17 4 31 4C41 4 50 10 54 19C58 10 67 4 77 4C91 4 103 14 103 30C103 50 88 68 54 92Z" />
        )}
      </svg>
      {props.lastName ? (
        <span className={`${styles.both} ${longest > 10 ? styles.smallest : longest > 6 ? styles.smaller : ""}`}>
          <span>{props.name}</span> <span>{props.lastName}</span>
        </span>
      ) : (
        <span className={longest > 6 ? styles.long : styles.name}>{props.name}</span>
      )}
    </span>
  );
}
