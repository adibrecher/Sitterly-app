import { cityName } from "@/lib/cities";
import { yearsText, type SitterProfile } from "@/lib/sitter-profile";
import { NameBadge } from "../name-badge";
import screen from "../screen.module.css";
import styles from "./profile.module.css";

/** A saved profile as text, with a small button that opens the fields (AC2.10). */
export function ProfileText(props: {
  firstName: string;
  lastName: string;
  age: number;
  profile: SitterProfile;
  saved: boolean;
  /** The keyboard continues from the edit button. */
  focus: boolean;
  onEdit: () => void;
}) {
  const { profile } = props;
  return (
    <section aria-labelledby="details-title" className={styles.details}>
      <div className={styles.row}>
        <h2 id="details-title">הפרטים שלי</h2>
        <button
          type="button"
          autoFocus={props.focus}
          className={styles.small}
          aria-describedby={props.saved ? "saved" : undefined}
          onClick={props.onEdit}
        >
          עריכה
        </button>
      </div>
      <p id="saved" role="status" className={styles.saved}>
        {props.saved && "הפרופיל נשמר."}
      </p>
      <div className={screen.badge}>
        <NameBadge
          name={props.firstName}
          lastName={props.lastName}
          shape={profile.badge_shape}
          color={profile.badge_color}
          large
        />
      </div>
      <dl className={screen.facts}>
        <div>
          <dt>ערים</dt>
          <dd>{profile.cities.map(cityName).join(", ")}</dd>
        </div>
        <div>
          <dt>גיל</dt>
          <dd>{props.age}</dd>
        </div>
        <div>
          <dt>ניסיון</dt>
          <dd>{yearsText(profile.experience_years)}</dd>
        </div>
        <div>
          <dt>לשעה</dt>
          <dd>{profile.hourly_rate} ₪</dd>
        </div>
      </dl>
      <p className={screen.lines}>{profile.description}</p>
      {profile.cities.map((id) => {
        const names = profile.neighborhoods.filter(({ city }) => city === id).map(({ name }) => name);
        return (
          names.length > 0 && (
            <p key={id} className={`${screen.note} ${screen.lines}`}>
              שכונות ב{cityName(id)}: {names.join(", ")}
            </p>
          )
        );
      })}
    </section>
  );
}
