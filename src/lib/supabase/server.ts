import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { fetchWithLimit } from "./fetch";

/** A Supabase client for the server that signs in as the user whose session is in the cookies. */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { fetch: fetchWithLimit },
      db: { retry: false }, // otherwise the limit would apply to each of four attempts
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // A page cannot set cookies. The proxy refreshes the session instead.
          }
        },
      },
    },
  );
}
