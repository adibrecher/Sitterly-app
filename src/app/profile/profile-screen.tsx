"use client";

import { startTransition, useActionState, useEffect, useState, type ReactNode } from "react";
import type { SitterProfile } from "@/lib/sitter-profile";
import { saveProfile, type ProfileState } from "./actions";
import { ProfileForm } from "./profile-form";
import { ProfileText } from "./profile-text";
import { orTell } from "../or-tell";
import screen from "../screen.module.css";
import styles from "./profile.module.css";

const save = orTell<ProfileState>(saveProfile, {
  errors: {},
  problem: "לא הצלחנו לשמור את הפרופיל.\nאפשר לנסות שוב.",
});
const noAnswer: ProfileState = { errors: {} };

/** S7: her details as text, or as fields until the first save and after pressing edit (AC2.10). */
export function ProfileScreen(props: {
  firstName: string;
  lastName: string;
  age: number;
  profile: SitterProfile | null;
  children: ReactNode;
}) {
  const { firstName, lastName, age, profile } = props;
  const [state, action, pending] = useActionState(save, noAnswer);
  const [editing, setEditing] = useState(!profile);
  // The fields were closed: the button that did it is gone, so the keyboard continues from edit.
  const [closed, setClosed] = useState(false);
  // Something changed after the last save was sent.
  const [changed, setChanged] = useState(false);
  // Pressing edit or cancel puts the last answer away, so that it does not come back with the fields.
  const [old, setOld] = useState(state);
  const answer = state === old ? noAnswer : state;

  // A save closes the fields, unless she went on typing while it was on its way.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state.saved && !changed) {
      setEditing(false);
      setClosed(true);
    }
  }

  // The message that it was saved goes away by itself.
  useEffect(() => {
    if (!state.saved) return;
    const timer = setTimeout(() => setOld(state), 5000);
    return () => clearTimeout(timer);
  }, [state]);

  function open(fields: boolean) {
    setOld(state);
    setChanged(false);
    setEditing(fields);
    setClosed(!fields);
  }

  return (
    <>
      <header className={screen.header}>
        <h1>הפרופיל שלי</h1>
        {editing && <p>שדות עם * הם חובה.</p>}
        {!profile && <p>אחרי שהם יישמרו, אפשר יהיה להמשיך לשאר המסכים.</p>}
      </header>
      <main className={`${screen.main} ${screen.two}`}>
        <div className={`${screen.panel} ${styles.about}`}>
          {editing || !profile ? (
            <>
              <section className={styles.card}>
                <p className={styles.name}>
                  {firstName} {lastName}, גיל {age}
                </p>
              </section>
              <ProfileForm
                firstName={firstName}
                profile={profile}
                answer={answer}
                pending={pending}
                action={action}
                onChange={() => setChanged(true)}
                onSave={(details) => {
                  setChanged(false);
                  startTransition(() => action(details));
                }}
                onCancel={() => open(false)}
              />
            </>
          ) : (
            <ProfileText
              firstName={firstName}
              lastName={lastName}
              age={age}
              profile={profile}
              saved={answer.saved === true}
              focus={closed}
              onEdit={() => open(true)}
            />
          )}
        </div>
        {props.children}
      </main>
    </>
  );
}
