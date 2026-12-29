# Product requirements: Sitterly

**Status:** APPROVED by the owner on 2026-12-22, last changed on 2026-12-29. Framing is in [PROJECT_BRIEF.md](PROJECT_BRIEF.md); exact behavior is in [SPEC.md](SPEC.md).

## Core scenario (the demo)
A parent needs someone tomorrow evening from 20:00 to 23:00. They search, see who is free, open a profile and send a request. The babysitter accepts. Both now see each other's phone number and continue by phone.

## Capabilities
Only these four are built. Anything else needs the owner's approval.

| ID | Capability | Includes |
|---|---|---|
| C1 | Sign-up | Email and password, choosing parent or babysitter, first name, phone, 18+ declaration, an optional last name for a parent; a babysitter also gives her last name and date of birth |
| C2 | Babysitter profile | One or more cities, optional neighborhoods, years of experience, short description, hourly rate, name badge, free hours |
| C3 | Search | By area, date and hours, with an optional neighborhood that affects only the order of results; last, also by a free Hebrew sentence using AI |
| C4 | Booking request | One date and hours; accept or decline; phones shown to both after acceptance; either side can cancel an accepted booking, and the other side sees a notice inside the app; the parent can cancel a request that is still waiting (both added in D6), and the babysitter one that she can no longer answer; each side can delete a request that can no longer happen from its own list (added by the owner on 2026-12-29) |

Quality requirements: Hebrew and right to left, works on a phone and a computer, clear loading, empty and error messages, labels on all fields, no paid services.

## Decisions
The last column is filled in only where the owner changed the draft. Decisions can change again as the work moves forward.

| # | Question | Answer in the draft | Why | What the owner changed |
|---|---|---|---|---|
| D1 | Are the four capabilities above the full scope? | Yes | A small scope that can be built and tested well | Cancellation was added to C4, in D6 |
| D2 | How does a babysitter enter free hours? | Date plus start and end time, one at a time | A weekly timetable takes longer to build and test | |
| D3 | What is an "area"? | One city from the fixed list of ten in [ARCHITECTURE.md](ARCHITECTURE.md) | Easy to search and for AI to match; no addresses stored | A babysitter chooses one or more cities, and optional neighborhoods were added (2026-12-22) |
| D4 | Is the free time required to cover the whole request? | Yes, full cover only | Clear results, no partial matches to explain | |
| D5 | What happens to other requests for the same hours after one is accepted? | They stay visible but can no longer be accepted; the parent sees "no longer available" | Prevents double booking without silent changes | |
| D6 | Can an accepted booking be cancelled in the app? | Not in this version; the sides call each other | Keeps scope small. Known limitation: the hours stay closed | Changed (2026-12-22). Either side can cancel at once, without the other's approval; the other side sees a notice inside the app. Added (2026-12-27): the parent can also cancel a request that was not answered yet, so that the babysitter does not answer one that is no longer needed. Added (2026-12-29): the babysitter can cancel a request whose hours are booked or no longer free, so that neither side waits for it |
| D7 | Is the stack in ARCHITECTURE.md accepted? | Yes | Free, and few parts to maintain | |
| D8 | Should the app be deployed online? | Yes, after everything else is finished; the demo can also run locally | Course material does not state it is required | Changed (2026-12-29): deployed now, before the AI search, so that the owner can see the app live |

## Work plan
Mark an item only when it is really finished.

**Stage 1: documents, design, setup**
- [x] Decisions D1 to D8 are settled and the documents are ready
- [x] Sketches of the screens are reviewed
- [x] Project created; lint, type check, tests and CI run on an empty app
- [x] Branch protection on `main`, turned on by the owner in GitHub: merging only through a pull request, and only when the checks pass

**Stage 2: the working product**
- [x] Right after the Supabase account is opened: a scheduled GitHub Actions job that keeps the free database awake (see [ARCHITECTURE.md](ARCHITECTURE.md))
- [ ] Sign-up and roles, and the two buttons on the welcome screen that lead to sign-up and sign-in
- [x] Profile and free hours
- [x] Regular search
- [x] Request, accept, decline, phones after acceptance
- [x] Cancellation and its in-app notice

**Stage 3: AI, checks, demo**
- [ ] AI search with fallback, and its evaluation
- [ ] Full check against SPEC.md, including one deliberate break per critical rule
- [ ] Deployment to Vercel with invented data only (D8)
- [ ] README, evidence, demo rehearsal, final merge

If time is short, drop deployment first, then visual polish. Do not drop access rules, tests or AI search.

## Future requirements
Not part of this version. For a future project that continues this one (added by the owner on 2026-12-29).
- Email confirmation at sign-up, so that nobody can take an email that belongs to somebody else.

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
| The free database pauses after a week without use | The app does not work when the lecturer opens it | A daily scheduled job; check on the morning of the demo |
| A phone number leaks | Real harm to a user | Enforce access in the database, test it, use invented data only |

## To check with the lecturer
How the repository link is submitted, and whether a detailed rubric exists.
