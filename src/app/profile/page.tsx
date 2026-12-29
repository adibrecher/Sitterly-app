import type { Metadata } from "next";
import { requireUser } from "@/lib/current-user";
import { israelToday } from "@/lib/sign-up";
import { ageOn, type SitterProfile } from "@/lib/sitter-profile";
import { rangeText } from "@/lib/times";
import { signOut } from "../sign-in/actions";
import { SitterScreens } from "../sitter-screens";
import { FreeHours } from "./free-hours";
import { ProfileForm } from "./profile-form";
import form from "../form.module.css";
import screen from "../screen.module.css";
import styles from "./profile.module.css";

export const metadata: Metadata = { title: "הפרופיל שלי | Sitterly" };

export default async function ProfilePage() {
  const { supabase, id, firstName } = await requireUser("babysitter");
  const [contact, birth, details, cities, neighborhoods, hours] = await Promise.all([
    supabase.from("contacts").select("last_name").eq("user_id", id).single(),
    supabase.from("birth_dates").select("birth_date").eq("user_id", id).single(),
    supabase
      .from("sitter_profiles")
      .select("experience_years, hourly_rate, description, badge_shape, badge_color")
      .eq("user_id", id)
      .maybeSingle(),
    supabase.from("sitter_cities").select("city").eq("sitter_id", id).order("city"),
    supabase.from("sitter_neighborhoods").select("city, name").eq("sitter_id", id).order("name"),
    supabase.from("availability").select("id, starts_at, ends_at").eq("sitter_id", id).gt("ends_at", "now").order("starts_at"),
  ]);
  // The error screen says so in words.
  for (const { error } of [contact, birth, details, cities, neighborhoods, hours]) if (error) throw error;

  const saved = details.data && {
    ...details.data,
    cities: cities.data!.map((row) => row.city),
    neighborhoods: neighborhoods.data!,
  };

  const page = (
    <>
      <header className={screen.header}>
        <h1>הפרופיל שלי</h1>
        <p>שדות עם * הם חובה.</p>
        {!saved && <p>אחרי שהם יישמרו, אפשר יהיה להמשיך לשאר המסכים.</p>}
      </header>
      <main className={screen.main}>
        <section className={styles.card}>
          <p className={styles.name}>
            {firstName} {contact.data!.last_name}, גיל {ageOn(birth.data!.birth_date, israelToday())}
          </p>
        </section>
        <ProfileForm firstName={firstName} profile={saved as SitterProfile | null} />
        <FreeHours
          today={israelToday()}
          hours={hours.data!.map(({ id, starts_at, ends_at }) => ({ id, text: rangeText(starts_at, ends_at) }))}
        />
        <form action={signOut} className={screen.signOut}>
          <button type="submit" className={form.secondary}>
            יציאה
          </button>
        </form>
      </main>
    </>
  );
  // Until the profile is complete, it is the only screen she can use (AC2.8), so there is no bar.
  return (
    <SitterScreens current="/profile" hidden={!saved}>
      {page}
    </SitterScreens>
  );
}
