# Product requirements: Sitterly

**Status:** APPROVED by the owner on 2026-12-22. Framing is in [PROJECT_BRIEF.md](PROJECT_BRIEF.md); exact behavior is in [SPEC.md](SPEC.md).

## Core scenario (the demo)
A parent needs someone tomorrow evening from 20:00 to 23:00. They search, see who is free, open a profile and send a request. The babysitter accepts. Both now see each other's phone number and continue by phone.

## Capabilities
Only these four are built. Anything else needs the owner's approval.

| ID | Capability | Includes |
|---|---|---|
| C1 | Sign-up | Email and password, choosing parent or babysitter, first name, phone, 18+ declaration; a babysitter also gives her last name and date of birth |
| C2 | Babysitter profile | One or more cities, optional neighborhoods, years of experience, short description, hourly rate, name badge, free hours |
| C3 | Search | By area, date and hours, with an optional neighborhood that affects only the order of results; last, also by a free Hebrew sentence using AI |
| C4 | Booking request | One date and hours; accept or decline; phones shown to both after acceptance; either side can cancel an accepted booking, and the other side sees a notice inside the app (addition approved in D6) |

Quality requirements: Hebrew and right to left, works on a phone and a computer, clear loading, empty and error messages, labels on all fields, no paid services.

## Decisions for the owner
Each has a suggested answer so the work can start quickly. A decision is final only when the last column is filled in.

| # | Question | Suggested answer | Why | Owner's decision |
|---|---|---|---|---|
| D1 | Are the four capabilities above the full scope? | Yes | A small scope that can be built and tested well | **Yes** (2026-12-22). Only these four; AI search is a required part of C3; no ratings. Cancellation was added to C4 later, in D6 |
| D2 | How does a babysitter enter free hours? | Date plus start and end time, one at a time | A weekly timetable takes longer to build and test | **Yes** (2026-12-22). Specific date with start and end time, added one at a time |
| D3 | What is an "area"? | One city from a fixed list of ten | Easy to search and for AI to match; no addresses stored | **Yes** (2026-12-22). The ten cities listed in [ARCHITECTURE.md](ARCHITECTURE.md). Extended the same day: a babysitter chooses one or more cities; optional neighborhoods were added |
| D4 | Is the free time required to cover the whole request? | Yes, full cover only | Clear results, no partial matches to explain | **Yes** (2026-12-22). Full cover only |
| D5 | What happens to other requests for the same hours after one is accepted? | They stay visible but can no longer be accepted; the parent sees "no longer available" | Prevents double booking without silent changes | **Yes** (2026-12-22). They stay visible but locked; the parent sees "no longer available" |
| D6 | Can an accepted booking be cancelled in the app? | Not in this version; the sides call each other | Keeps scope small. Known limitation: the hours stay closed | **Yes, unlike the suggestion** (2026-12-22). Either side can cancel at once, without the other's approval; the other side sees a notice inside the app |
| D7 | Is the stack in ARCHITECTURE.md accepted? | Yes | Free, and few parts to maintain | **Yes** (2026-12-22). Hosting depends on D8. The owner is going over each part again before coding. Screens and server: Next.js confirmed the same day. Database and sign-in: Supabase, free plan, confirmed the same day |
| D8 | Should the app be deployed online? | Yes, after everything else is finished; the demo can also run locally | Course material does not state it is required | **Yes** (2026-12-22). Last, on Vercel's free plan, with invented data only; the first thing to drop if time is short |

## Work plan
Mark an item only when it is really finished.

**Stage 1: documents, design, setup**
- [x] Owner answers D1 to D8 and approves the documents
- [x] Sketches of the screens are reviewed
- [ ] Project created; lint, type check, tests and CI run on an empty app

**Stage 2: the working product**
- [ ] Sign-up and roles
- [ ] Profile and free hours
- [ ] Regular search
- [ ] Request, accept, decline, phones after acceptance
- [ ] Cancellation and its in-app notice

**Stage 3: AI, checks, demo**
- [ ] AI search with fallback, and its evaluation
- [ ] Full check against SPEC.md, including one deliberate break per critical rule
- [ ] Deployment to Vercel with invented data only (D8)
- [ ] README, evidence, demo rehearsal, final merge

If time is short, drop deployment first, then visual polish. Do not drop access rules, tests or AI search.

## Success measures
- All acceptance criteria in SPEC.md have evidence.
- A parent gets from the search screen to a sent request in at most four screens.
- No case in tests where a booked or unavailable babysitter appears in results.
- AI search meets the target in SPEC.md.
- Total cost is zero.

## Risks
| Risk | Effect | Prevention |
|---|---|---|
| The main product takes longer than planned | Little time for AI and checks before submission | Finish one path end to end first; cut in the order above |
| AI misreads a date or city | Wrong results | The parent sees and can fix what was understood before searching |
| Free AI quota runs out | No smart search in the demo | Regular search always works; check on the morning of the demo |
| A phone number leaks | Real harm to a user | Enforce access in the database, test it, use invented data only |

## To check with the lecturer
How the repository link is submitted, and whether a detailed rubric exists.
