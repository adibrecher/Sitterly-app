import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/current-user";
import type { MyRequest } from "@/lib/requests";
import { RequestList } from "./request-list";
import screen from "../screen.module.css";
import search from "../search/search.module.css";

export const metadata: Metadata = { title: "הבקשות שלי | Sitterly" };

/** S6: the requests that the parent sent, newest first (AC4.8). */
export default async function RequestsPage({ searchParams }: PageProps<"/requests">) {
  const { supabase } = await requireUser("parent");
  const { data, error } = await supabase.rpc("my_requests");
  if (error) throw error; // the error screen says so in words
  const requests = data as MyRequest[];
  const { sent } = await searchParams;

  return (
    <>
      <header className={screen.header}>
        <h1>הבקשות שלי</h1>
      </header>
      <main className={screen.main}>
        {requests.length === 0 ? (
          <>
            <p>עוד לא שלחת בקשות.</p>
            <Link href="/search" className={search.button}>
              לחיפוש
            </Link>
          </>
        ) : (
          <RequestList requests={requests} justSent={sent === "1"} />
        )}
      </main>
    </>
  );
}
