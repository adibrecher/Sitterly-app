"use client";

import { useEffect, useRef, useState } from "react";
import { cities, cityName, type CityId } from "@/lib/cities";
import { badgeColors, badgeShapes, type ProfileField, type SitterProfile } from "@/lib/sitter-profile";
import { NameBadge } from "../name-badge";
import type { ProfileState } from "./actions";
import form from "../form.module.css";
import screen from "../screen.module.css";
import styles from "./profile.module.css";

const Required = () => <span className={screen.required}> *</span>;

/** The fields. The first time they have a large save button; after that, a small one in the row of the title (AC2.10). */
export function ProfileForm(props: {
  firstName: string;
  profile: SitterProfile | null;
  answer: ProfileState;
  pending: boolean;
  /** Used only when save is pressed before the page is ready. After that, `onSave` is. */
  action: (details: FormData) => void;
  onChange: () => void;
  onSave: (details: FormData) => void;
  onCancel: () => void;
}) {
  const { firstName, profile, answer: state, pending } = props;
  const [chosen, setChosen] = useState<CityId[]>(profile?.cities ?? []);
  const [listOpen, setListOpen] = useState(false);
  const [shape, setShape] = useState(profile?.badge_shape ?? "star");
  const [color, setColor] = useState(profile?.badge_color ?? "pink");
  // Cities that were removed: added again, they start without their saved neighborhoods.
  const [removed, setRemoved] = useState<CityId[]>([]);
  // Cities that were removed since the last save: its messages about their neighborhoods no longer apply.
  const [answered, setAnswered] = useState<CityId[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The edit button that opened the fields is gone, so the keyboard continues from their title.
  useEffect(() => titleRef.current?.focus(), []);

  // After a refused save, move to the first field to fix. It may be inside a closed list.
  useEffect(() => {
    const fields = formRef.current?.querySelectorAll<HTMLElement>("[data-invalid]") ?? [];
    for (const field of fields) field.closest("details")?.setAttribute("open", "");
    fields[0]?.focus();
  }, [state]);

  // Choosing a city answers this message at once.
  const citiesMissing = state.errors.cities !== undefined && chosen.length === 0;

  function changeCities(next: CityId[]) {
    setChosen(cities.map((city) => city.id).filter((id) => next.includes(id)));
    const gone = chosen.filter((id) => !next.includes(id));
    setRemoved([...removed, ...gone]);
    setAnswered([...answered, ...gone]);
    setListOpen(false);
    props.onChange();
    // The button that was pressed is gone, so the keyboard continues from here.
    addRef.current?.focus();
  }

  const error = (field: ProfileField) =>
    state.errors[field] && (
      <p id={`${field}-error`} className={form.error}>
        {state.errors[field]}
      </p>
    );
  const invalid = (field: ProfileField) =>
    state.errors[field]
      ? { "aria-invalid": true, "aria-describedby": `${field}-error`, "data-invalid": true }
      : undefined;

  const problem = state.problem && !pending && (
    <p role="alert" className={form.problem}>
      {state.problem}
    </p>
  );

  return (
    <form
      ref={formRef}
      className={form.form}
      noValidate
      action={props.action}
      // React empties a form after its action. What was typed stays.
      onReset={(event) => event.preventDefault()}
      // Sent by hand, because React empties a form after its action and she would lose what she typed.
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        setAnswered([]);
        props.onSave(new FormData(event.currentTarget));
      }}
      onChange={props.onChange}
    >
      {profile && (
        <div className={`${styles.row} ${styles.editing}`}>
          <h2 ref={titleRef} tabIndex={-1}>
            הפרטים שלי
          </h2>
          <button type="button" className={styles.cancel} aria-disabled={pending} onClick={() => !pending && props.onCancel()}>
            ביטול
          </button>
          <button
            type="submit"
            className={`${styles.small} ${styles.full}`}
            aria-disabled={pending}
            // The second press of a double click on edit, which was in this place.
            onClick={(event) => event.detail > 1 && event.preventDefault()}
          >
            {pending ? "שומרים..." : "שמירה"}
          </button>
          {problem}
        </div>
      )}
      <p className={styles.explain}>השם הפרטי שלך יופיע להורים בתוך הסמל שייבחר.</p>
      <fieldset className={styles.group}>
        <legend>הצורה שלי</legend>
        <div className={styles.shapes}>
          {badgeShapes.map(({ id, name }) => (
            <label key={id}>
              <span aria-hidden="true">
                <NameBadge name={firstName} shape={id} color={color} />
              </span>
              <span className={styles.shapeName}>
                <input
                  type="radio"
                  name="badge_shape"
                  value={id}
                  checked={shape === id}
                  onChange={() => setShape(id)}
                />
                {name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend>הצבע שלי</legend>
        <div className={styles.colors}>
          {badgeColors.map(({ id, name }) => (
            <label key={id}>
              <input
                type="radio"
                name="badge_color"
                value={id}
                checked={color === id}
                onChange={() => setColor(id)}
                className={styles[id]}
              />
              {name}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset
        className={styles.group}
        aria-labelledby="cities-label"
        aria-describedby={citiesMissing ? "cities-note cities-error" : "cities-note"}
      >
        <legend id="cities-label">
          עיר לעבודה
          <Required />
        </legend>
        <p id="cities-note" className={`${screen.note} ${styles.citiesNote}`}>
          ניתן לבחור יותר מאחת
        </p>
        <div className={styles.cities}>
          {chosen.map((id) => (
            <span key={id} className={styles.city}>
              <input type="hidden" name="cities" value={id} />
              {cityName(id)}
              <button
                type="button"
                aria-label={`הסרת ${cityName(id)}`}
                onClick={() => changeCities(chosen.filter((other) => other !== id))}
              >
                ×
              </button>
            </span>
          ))}
          <button
            ref={addRef}
            type="button"
            className={styles.add}
            aria-expanded={listOpen}
            data-invalid={citiesMissing ? true : undefined}
            onClick={() => setListOpen(!listOpen)}
          >
            הוספת עיר
          </button>
        </div>
        {listOpen && (
          <div className={styles.cityList}>
            {chosen.length === cities.length && "כל הערים כבר נבחרו."}
            {cities
              .filter(({ id }) => !chosen.includes(id))
              .map(({ id, name }) => (
                <button key={id} type="button" onClick={() => changeCities([...chosen, id])}>
                  {name}
                </button>
              ))}
          </div>
        )}
        {citiesMissing && error("cities")}
      </fieldset>

      <div className={screen.numbers}>
        <div className={form.field}>
          <label htmlFor="experience_years">
            שנות ניסיון
            <Required />
          </label>
          <input
            id="experience_years"
            name="experience_years"
            inputMode="numeric"
            aria-required="true"
            defaultValue={profile?.experience_years}
            {...invalid("experience_years")}
          />
          {error("experience_years")}
        </div>
        <div className={form.field}>
          <label htmlFor="hourly_rate">
            ₪ לשעה
            <Required />
          </label>
          <input
            id="hourly_rate"
            name="hourly_rate"
            inputMode="numeric"
            aria-required="true"
            defaultValue={profile?.hourly_rate}
            {...invalid("hourly_rate")}
          />
          {error("hourly_rate")}
        </div>
      </div>

      <div className={form.field}>
        <label htmlFor="description">
          תיאור קצר
          <Required />
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          aria-required="true"
          className={styles.description}
          defaultValue={profile?.description}
          {...invalid("description")}
        />
        {error("description")}
      </div>

      {cities
        .filter(({ id }) => chosen.includes(id))
        .map(({ id, name, neighborhoods }) => {
          const listed: readonly string[] = neighborhoods;
          const marked = removed.includes(id)
            ? []
            : (profile?.neighborhoods.filter((one) => one.city === id).map((one) => one.name) ?? []);
          return (
            <details key={id} className={styles.neighborhoods}>
              <summary>
                שכונות ב{name} <span className={screen.note}>(לא חובה)</span>
              </summary>
              <div className={styles.names}>
                {listed.map((one) => (
                  <label key={one}>
                    <input
                      type="checkbox"
                      name={`neighborhoods.${id}`}
                      value={one}
                      defaultChecked={marked.includes(one)}
                    />
                    {one}
                  </label>
                ))}
              </div>
              <div className={form.field}>
                <label htmlFor={`other.${id}`}>שכונה אחרת ב{name}</label>
                <input
                  id={`other.${id}`}
                  name={`other.${id}`}
                  defaultValue={marked.filter((one) => !listed.includes(one)).join(", ")}
                  {...(answered.includes(id) ? undefined : invalid(`other.${id}`))}
                />
                <p className={screen.note}>בין שתי שכונות שמים פסיק.</p>
                {!answered.includes(id) && error(`other.${id}`)}
              </div>
            </details>
          );
        })}

      {!profile && (
        <>
          {problem}
          <button type="submit" className={form.primary} aria-disabled={pending}>
            {pending ? "שומרים..." : "שמירה"}
          </button>
        </>
      )}
    </form>
  );
}
