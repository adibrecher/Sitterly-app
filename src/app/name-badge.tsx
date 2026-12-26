import type { BadgeColor, BadgeShape } from "@/lib/sitter-profile";
import styles from "./name-badge.module.css";

/** A babysitter's first name inside the shape and color she chose (AC2.9). */
export function NameBadge(props: { name: string; shape: BadgeShape; color: BadgeColor }) {
  return (
    <span className={`${styles.badge} ${styles[props.shape]} ${styles[props.color]}`}>
      <svg aria-hidden="true" viewBox="0 0 108 84">
        {props.shape === "circle" && <circle cx="54" cy="42" r="42" />}
        {props.shape === "rectangle" && <rect x="2" y="12" width="104" height="60" rx="16" />}
        {props.shape === "cloud" && (
          <path d="M28 75C12 75 3 65 3 53C3 42 11 34 22 33C25 18 38 9 53 9C66 9 77 16 82 27C96 27 105 37 105 51C105 65 96 75 82 75Z" />
        )}
      </svg>
      <span className={props.name.length > 6 ? styles.long : styles.name}>{props.name}</span>
    </span>
  );
}
