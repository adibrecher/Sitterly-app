import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cityName } from "@/lib/cities";
import { requireUser } from "@/lib/current-user";
import {
  canAnswer,
  canCancelBooking,
  canCancelReceived,
  canDelete,
  type Contact,
  explainReceived,
  fullName,
  phoneText,
  type ReceivedRequest,
  stateNames,
} from "@/lib/requests";
import { rangeText } from "@/lib/times";
import type { RequestAction } from "../request-answer";
import { type Card, RequestCards } from "../request-cards";
import { newCopy } from "../new-copy";
import { SitterScreens } from "../sitter-screens";
import { actOnReceived } from "./actions";
import { seeCancellations } from "../see-cancellations";
import screen from "../screen.module.css";
import styles from "../requests/requests.module.css";

export const metadata: Metadata = { title: "בקשות שקיבלתי | Sitterly" };

/** S8: the requests that the babysitter received, waiting ones first. */
export default async function ReceivedPage() {
  const { supabase } = await requireUser("babysitter");
  const { data, error } = await supabase.rpc("requests_received");
  if (error?.message === "profile_incomplete") redirect("/profile"); // AC2.8
  if (error) throw error; // the error screen says so in words
  const requests = data as ReceivedRequest[];
  // The rule on contacts shows a parent's details only through an accepted booking (AC4.4).
  const booked = requests
    .filter(({ state }) => state === "accepted")
    .map(({ parent_id }) => parent_id);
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

  await seeCancellations(supabase, requests);

  const cards: Card[] = requests.map((request) => {
    const when = rangeText(request.starts_at, request.ends_at);
    const explanation = explainReceived(request);
    const contact =
      request.state === "accepted"
        ? contacts.get(request.parent_id)
        : undefined;
    const actions: RequestAction[] = [];
    if (canAnswer(request)) actions.push("accept", "decline");
    if (canCancelReceived(request)) actions.push("cancel");
    if (canCancelBooking(request)) actions.push("cancelBooking");
    if (canDelete(request)) actions.push("delete");
    return {
      id: request.id,
      actions,
      call: contact && { phone: contact.phone, name: request.first_name },
      when,
      isNew: request.cancelled_new,
      shares: `שם המשפחה שלך יוצג ל${request.first_name}, ומספרי הטלפון יוצגו לשניכם.`,
      body: (
        <>
          <div>
            <p className={`${styles.state} ${styles[request.state] ?? ""}`}>
              {stateNames[request.state]}
            </p>
            <h2 className={styles.when}>{when}</h2>
            <p className={styles.soft}>
              {request.first_name}, {cityName(request.area)}
            </p>
          </div>
          {request.note && <p className={styles.lines}>הערה: {request.note}</p>}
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
    <SitterScreens current="/received">
      <header className={screen.header}>
        <h1>בקשות שקיבלתי</h1>
      </header>
      <main className={screen.main}>
        <RequestCards
          copy={newCopy()}
          cards={cards}
          act={actOnReceived}
          path="/received"
          empty={
            <p className={styles.lines}>
              {"עוד לא קיבלת בקשות.\nבקשות של הורים יופיעו כאן."}
            </p>
          }
        />
      </main>
    </SitterScreens>
  );
}
