import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { fetchWithLimit } from "@/lib/supabase/fetch";

/** Screens for people who are not signed in. */
const entryScreens = ["/", "/sign-in", "/sign-up"];

/**
 * Refreshes the user's session before a page reads it, so a signed-in user stays signed in.
 * Opening an entry screen while signed in leads to the user's own first screen (AC2.8).
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { fetch: fetchWithLimit },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  if (request.method === "GET" && entryScreens.includes(request.nextUrl.pathname)) {
    // Asks Supabase itself, so a session of a deleted user does not send the browser in circles.
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      const redirect = NextResponse.redirect(new URL("/search", request.url));
      response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
      return redirect;
    }
    return response;
  }
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|webp)$).*)"],
};
