# Architecture

**Status:** APPROVED by the owner on 2026-12-22, last changed on 2026-12-29 (stack and hosting: decisions D7 and D8 in [PRD.md](PRD.md); a parent's optional last name in `contacts`). Free-tier details were checked on 2026-12-22 and can change; check again before creating accounts.

This is the current plan, not a final one. The architecture and its components can change as the work moves forward. The owner decides on each change, and the reason is recorded in [AUDIT_TRAIL.md](AUDIT_TRAIL.md).

## Stack
| Part | Proposal | Why | Free-tier limits to know |
|---|---|---|---|
| Screens and server | Next.js with TypeScript | One project for both; types catch mistakes early | Open source |
| Database and sign-in | Supabase (PostgreSQL) | Relational data, built-in sign-in, access rules inside the database | 500 MB, 2 active projects; [pauses after a week without activity](https://supabase.com/pricing.md) and is resumed by hand |
| Hosting | Vercel Hobby, server in Frankfurt (`vercel.json`), next to the database | Simple with Next.js | [Free with monthly limits](https://vercel.com/docs/plans/hobby); meant for personal projects |
| AI | Gemini API, a Flash-Lite model | Small task that needs low cost and a quick answer | [Free tier available](https://aistudio.google.com/docs/pricing); the quota is shown in the account |
| Checks | ESLint, TypeScript, Vitest, Playwright, GitHub Actions | Cover rules, database and full flow | Free for public repositories |

**Alternatives considered:** a separate frontend and backend (more to build and deploy); SQLite (simple locally, but Vercel does not keep local files); a language model on our own server (no free, reliable hosting).

## Request cycle
```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Next.js server
  participant D as Database
  participant A as AI model
  B->>S: Free sentence
  S->>S: Check sign-in, length, daily limit
  S->>A: Sentence, today's date, cities and neighborhoods
  A-->>S: Structured answer
  S->>S: Validate answer
  S-->>B: Filled form, or "unavailable"
  B->>S: Search (after the parent confirms)
  S->>D: Query as the signed-in user
  D-->>S: Rows that user may see
  S-->>B: Results without phone numbers or last names
```

## Data model
| Table | Main fields | Who can read |
|---|---|---|
| `profiles` | user id, role, first name | The user; for the other side, only through search and requests |
| `contacts` | user id, phone, last name (required for babysitters, optional for parents) | The user; the other side only when an accepted request connects them |
| `birth_dates` | user id, date of birth (babysitters only) | The babysitter; parents get only the calculated age, never the date |
| `sitter_profiles` | user id, experience, description, hourly rate, badge shape, badge color | The babysitter; parents only through search |
| `sitter_cities` | sitter id, city | The babysitter; parents only through search |
| `sitter_neighborhoods` | sitter id, city, neighborhood | The babysitter; parents never, search uses it only for ordering |
| `availability` | id, sitter id, start, end | The babysitter; parents only through search |
| `requests` | id, parent id, sitter id, area, start, end, note, status, created at, cancelled by, cancelled before an answer, hidden by the parent, hidden by the babysitter, cancellation seen | The two sides of the request |
| `ai_usage` | user id, day, count | Server only |

`status` is `pending`, `accepted`, `declined` or `cancelled`. *Expired* (from the start time) and *no longer available* (from an overlapping accepted booking or deleted free hours) are calculated, not stored, so a cancellation releases locked requests without extra steps.

**Built so far:** `profiles`, `contacts`, `birth_dates`, `sitter_profiles`, `sitter_cities`, `sitter_neighborhoods`, `availability` and `requests`. Only the babysitter reads the tables of her own profile, cities, neighborhoods and free hours. At sign-up the app sends the details with the new user to Supabase Auth. A trigger in the database checks them and creates the profile, contact details and date of birth in the same step, so a wrong detail leaves no account. Blank and invisible characters around a name are removed (`trimmed`), and what is left needs at least one letter (`has_letter`) and at most 20 characters. Email confirmation is off and the shortest password is 8; these two are settings of the online project, made by the owner, and of `supabase/config.jsonc` for the local copy. The tables and rules are SQL files in `supabase/migrations/`, applied in order. They are written once and then never edited; a change is a new file.

**Signing in:** the screens run on the Next.js server and use `@supabase/ssr` (approved by the owner on 2026-12-24), which keeps the session in cookies, so the server knows who is signed in. A proxy (`src/proxy.ts`) refreshes the session before each page. The sign-up screen checks every detail first (`src/lib/sign-up.ts`) and names the field to fix, because the database says only that it refused. A signed-in user who opens the welcome, sign-up or sign-in screen is sent to their own first screen.

**The babysitter's profile:** a database function, `save_sitter_profile`, saves the details, cities and neighborhoods together. If one detail is wrong, nothing is saved, so a row in `sitter_profiles` always means a complete profile. The app checks the form first (`src/lib/sitter-profile.ts`) to name the field to fix. The cities and neighborhoods are in `src/lib/cities.ts`, and a test compares them with [NEIGHBORHOODS.md](NEIGHBORHOODS.md).

**Free hours:** `add_free_hours` gets a date and two hours in Israel time and stores the moments in UTC. A database constraint refuses hours that overlap or touch. `delete_free_hours` refuses hours with an accepted booking. An hour that is skipped when summer time starts is refused, and one that happens twice when it ends means the second one. The lists of months, days and hours (`src/app/pick-list.tsx`, `src/lib/times.ts`) are shared, so that search can use them too.

**Search:** a database function, `search_sitters`, gets a city, a date, two hours in Israel time and an optional neighborhood. Only a parent can call it. It returns the babysitters who are free for all of the hours, already in the order of the results, with only the details a parent may see. This is the only way a parent reaches those details (decided by the owner on 2026-12-27; before that, the plan let every signed-in user read the profile tables). `chosen_hours` turns the date and hours into moments for free hours and for search, so both follow the same rules. The search is written in the address of the results and profile screens, so they can be reloaded, and each of them runs it again: a profile opens only while she is free for the hours. A parent who cannot see a neighborhood can still learn from a changed order that somebody marked it; that is part of AC3.9.

**Requests:** `send_request` runs the search again for the chosen hours, so a request can be sent only to a babysitter whom the search would find at that moment. A unique index refuses a second pending request for the same hours. `my_requests` returns the parent's requests with the state already calculated, and with only the first name and badge of the babysitter. `cancel_request` cancels only a pending request (for the babysitter, only one that is booked or no longer available) and is apart from `cancel_booking`: if the babysitter accepts a moment earlier, the parent is told and nothing is cancelled. `requests_received` is the same for the babysitter, with waiting requests first; it tells "hours already booked" from "no longer available", and works only once her profile is complete (AC2.8). Accepting checks again that her free hours still cover the request, and declining is refused while the request is locked (AC4.13). `hide_request` hides a request from one side's list only, and only once it can no longer happen (AC4.15); both lists leave hidden requests out. `cancel_booking` cancels an accepted booking before it starts (AC4.9). Both lists say which cancelled bookings the other side cancelled and the caller has not seen yet; `unseen_cancellations` counts them for the dot in the bar, and `see_cancellations` marks the ones that a list has just shown (AC4.11). A booking the caller deleted from the list is not counted. After Back, a browser shows the copy of a list that it kept, so each drawing of a list has its own name, and a copy that was already shown is replaced by a new answer from the server instead of being shown again (AC4.12). The list is also hidden when the page is left, for a browser that keeps the whole page. Phones and last names are read from `contacts`, whose rule already shows them only through an accepted booking.

**Database tests** run against the real Supabase software in Docker, on the developer's computer and on GitHub, never against the online project. They sign in as different users and call the database address directly, as an attacker could.

## Updating the online database
After every merge into `main` that adds a file to `supabase/migrations/`, a GitHub Actions job (`.github/workflows/database.yml`) applies the new files to the online project. A merge is possible only when the checks pass, so the online database gets only migrations that passed the database tests. Started by hand, it also runs only on `main`. It prints what it applies, but does not wait for anyone to read it.

The job reads three GitHub secrets that the owner adds: an access token, the database password and the project ID. They never appear in the repository or in the conversation with the agent. The access token is limited to this project and to reading its settings, keys and connection pooling (GitHub's computers reach the database only through the pooler), as Supabase [recommends for CI](https://supabase.com/docs/guides/platform/personal-access-tokens). It is still given only to the step that applies the migrations. The database password is made of letters and digits only, so that a log cannot show it in another form.

## Keeping the database awake
Supabase pauses a free project that does not have [enough database activity in a week](https://supabase.com/docs/guides/platform/free-project-pausing). A scheduled GitHub Actions job (`.github/workflows/keep-awake.yml`) runs every day and calls `keep_alive`, a database function that reads no table and returns only `true`. It uses only the public key, stored as a GitHub secret. If the call fails, the job fails, so GitHub shows it in red.

**Limits:** Supabase says that a few requests a day are usually enough, but does not promise it, so the project is still checked before the demo. GitHub [stops scheduled jobs](https://docs.github.com/actions/managing-workflow-runs/disabling-and-enabling-a-workflow) in a public repository after 60 days without activity. A paused project keeps its data and is resumed by hand.

## Security and integrity
- Row-level security is on for every table. The phone and last name are in their own table, and the date of birth in another, so that a profile query cannot return them.
- Sending, accepting, declining and cancelling go through database functions that check who is calling, the status and the time. Direct status changes are blocked.
- A database constraint prevents two accepted requests for the same babysitter from overlapping, so two simultaneous clicks cannot double book. Cancelled bookings are not counted.
- The cancellation mark and dot are read from the database when a page loads. No push, email or SMS service is used.
- Keys with elevated rights stay on the server and are never sent to the browser or committed. In GitHub they are secrets, given only to the step that needs them.
- The sign-up details live only in the tables above. The copy that Supabase Auth keeps with the user is removed, so the app never reads details from the user's own session.
- A request always goes from a parent to a babysitter; a trigger checks this on every write.
- `keep_alive` can be called without signing in. It reads no table and returns only `true`.

## AI contract
- **Input:** the sentence, the current date and time in Israel, and the lists of cities and neighborhoods.
- **Output:** JSON with `is_search`, `area`, `neighborhood`, `date`, `start_time`, `end_time`. Unknown values are `null`.
- **Checks:** exact structure, area in the list, real date and times. Otherwise the answer is discarded. A neighborhood that is not on the list is kept as typed text, under "other".
- **Limits:** at most one retry, 10 seconds in total, and the limits in AC3.8.
- **Testing:** the model sits behind one function. Automated tests replace it with a fake that returns valid, invalid, empty and late answers.
- **Prompt:** kept in the repository as a versioned file.
- **Logs:** outcome, time and token use only. Never the sentence.

**Privacy:** on the free tier, Google may use the text to improve its products and people may review it, and its [terms](https://ai.google.dev/gemini-api/terms) say not to submit personal information. So the screen asks parents not to write names or phone numbers, the server removes phone numbers and email addresses before sending, and the demo uses invented text only. A real launch would need a paid tier or another solution. The terms also require users to be 18 or older.

## Cities (D3)
Tel Aviv, Ramat Gan, Givatayim, Holon, Bat Yam, Rishon LeZion, Petah Tikva, Jerusalem, Haifa, Be'er Sheva.

## Accounts the owner will need
GitHub, Supabase, Vercel (it deploys `main` after every merge, with the two public values in `.env.example`) and Google AI Studio. Choose free plans and do not add a payment method.
