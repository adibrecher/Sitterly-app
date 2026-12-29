import type { Metadata } from "next";
import Link from "next/link";
import { cityName } from "@/lib/cities";
import { requireUser } from "@/lib/current-user";
import {
  canCancel,
  canCancelBooking,
  canDelete,
  type Contact,
  explain,
  fullName,
  type MyRequest,
  phoneText,
  stateNames,
} from "@/lib/requests";
import { rangeParts, rangeText } from "@/lib/times";
import { NameBadge } from "../name-badge";
import type { RequestAction } from "../request-answer";
import { type Card, RequestCards } from "../request-cards";
import { newCopy } from "../new-copy";
import { actOnRequest } from "./actions";
import { seeCancellations } from "../see-cancellations";
import screen from "../screen.module.css";
import search from "../search/search.module.css";
import styles from "./requests.module.css";

export const metadata: Metadata = { title: "הבקשות שלי | Sitterly" };

/** S6: the requests that the parent sent, newest first (AC4.8). */
export default async function RequestsPage({
  searchParams,
}: PageProps<"/requests">) {
  const { supabase } = await requireUser("parent");
  const { data, error } = await supabase.rpc("my_requests");
  if (error) throw error; // the error screen says so in words
  const requests = data as MyRequest[];
  // The rule on contacts shows a babysitter's details only through an accepted booking (AC4.4).
  const booked = requests
    .filter(({ state }) => state === "accepted")
    .map(({ sitter_id }) => sitter_id);
  const contacts = new Map<string, Contact>();
  if (booked.length > 0) {
    const found = await supabase
      .from("contacts")
      .select("user_id, phone, last_name")
      .in("user_id", booked);
    if (found.error) throw found.error;
    for (const { user_id, ...contact } of found.data)
      contacts.set(user_id, contact);
  }
  const { sent } = await searchParams;
  await seeCancellations(supabase, requests);

  const cards: Card[] = requests.map((request) => {
    const { day, hours } = rangeParts(request.starts_at, request.ends_at);
    const explanation = explain(request);
    const contact =
      request.state === "accepted"
        ? contacts.get(request.sitter_id)
        : undefined;
    const actions: RequestAction[] = [];
    if (canCancel(request)) actions.push("cancel");
    if (canCancelBooking(request)) actions.push("cancelBooking");
    if (canDelete(request)) actions.push("delete");
    return {
      id: request.id,
      actions,
      call: contact && { phone: contact.phone, name: request.first_name },
      when: rangeText(request.starts_at, request.ends_at),
      resend: true,
      isNew: request.cancelled_new,
      body: (
        <>
          <div className={styles.top}>
            <h2>
              <NameBadge
                name={request.first_name}
                shape={request.badge_shape}
                color={request.badge_color}
              />
            </h2>
            <div>
              <p className={`${styles.state} ${styles[request.state] ?? ""}`}>
                {stateNames[request.state]}
              </p>
              <p className={styles.when}>{day}</p>
              <p className={styles.when}>{hours}</p>
              <p className={styles.soft}>{cityName(request.area)}</p>
            </div>
          </div>
          {request.note && (
            <p className={styles.lines}>ההערה שלך: {request.note}</p>
          )}
          {contact && (
            <p className={`${styles.lines} ${styles.contact}`}>
              {fullName(request.first_name, contact)}
              {"\n"}טלפון: <span dir="ltr">{phoneText(contact.phone)}</span>
            </p>
          )}
          {explanation && (
            <p
              className={`${styles.lines} ${request.state === "pending" ? styles.soft : ""}`}
            >
              {explanation}
            </p>
          )}
        </>
      ),
    };
  });

  return (
    <>
      <header className={screen.header}>
        <h1>הבקשות שלי</h1>
      </header>
      <main className={screen.main}>
        <RequestCards
          copy={newCopy()}
          cards={cards}
          act={actOnRequest}
          path="/requests"
          message={sent === "1" ? "הבקשה נשלחה.\nהתשובה תופיע כאן." : undefined}
          empty={
            <>
              <p>עוד לא שלחת בקשות.</p>
              <Link href="/search" className={search.button}>
                לחיפוש
              </Link>
            </>
          }
        />
      </main>
    </>
  );
}
