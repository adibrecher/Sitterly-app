"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/current-user";
import { checkSearch, fromQuery, toQuery, type SearchErrors } from "@/lib/search";

export type SearchState = { errors: SearchErrors; problem?: string };

/** Checks the form by the server's clock, then opens the results. */
export async function search(_previous: SearchState, query: string): Promise<SearchState> {
  await requireUser("parent");
  const check = checkSearch(fromQuery(new URLSearchParams(String(query))), new Date());
  if (!check.ok) return { errors: check.errors, problem: "החיפוש לא בוצע.\nיש לתקן את השדות המסומנים." };
  redirect(`/search/results?${toQuery(check.search)}`);
}
