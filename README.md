# Sitterly

A web app that helps parents find and book available babysitters.

> **Status, 29 December 2026:** the documents and the screen sketches are ready, and the project is set up with automatic checks. The app has a welcome screen, sign-up, sign-in, the babysitter's profile with her free hours, the parent's regular search, sending a request, and the babysitter's screen of requests received, where she accepts or declines. Either side can cancel an accepted booking, and the other side sees it marked as new in its list, with a dot in the menu. The screens fit a phone and a computer. It is online at https://sitterly-app.vercel.app, for invented data only. This page describes the planned product and is updated as the work moves forward.

Sitterly is a personal project for the Vibe Coding course. Submission date: 18 January 2027.

**On this page:** [Problem](#the-problem) · [How it works](#how-it-works) · [Features](#features) · [Screens](#screens) · [AI search](#ai-search) · [Technology](#technology) · [Privacy and safety](#privacy-and-safety) · [Testing](#testing) · [How the project is built](#how-the-project-is-built) · [Documents](#documents) · [Running the project](#running-the-project)

## The problem

Parents look for a babysitter through groups and personal connections. It is hard to know who is free at the hours they need, and what experience that person has. Babysitters have no simple place to show when they are free.

Sitterly puts both sides in one place: a parent finds someone who is really free, sends a request and gets an answer.

## How it works

1. A babysitter signs up, fills in her profile and adds her free hours.
2. A parent searches by city, date and hours, for example Holon, tomorrow, 20:00 to 23:00.
3. The parent sees only babysitters who are free for all of those hours, opens a profile and sends a request.
4. The babysitter accepts or declines.
5. After she accepts, both sides see each other's phone number and settle the details by phone. Those hours no longer appear in search.
6. The parent can cancel a request that was not answered yet, and each side can delete a request that can no longer happen from its own list. After acceptance, either side can cancel until the booking starts: the hours become free again, and the other side sees the booking marked as new in its list.

## Features

| Feature | What it includes |
|---|---|
| Sign-up | Separate parent and babysitter accounts, for ages 18 and over |
| Babysitter profile | Cities, experience, description, hourly rate, free hours, and a name badge whose shape and color she picks |
| Search | By city, date and hours, or by writing a free sentence in Hebrew |
| Booking request | Send, accept, decline and cancel, with phone numbers shown only after acceptance |

The scope is small on purpose. Payments, chat, ratings, maps, photos and recurring bookings are left out. The full list is in the [project brief](docs/PROJECT_BRIEF.md#out-of-scope).

## Screens

These are design sketches with invented data. Their text is in English for the course. The app itself will be in Hebrew, right to left.

| Search | Results | Babysitter profile |
|---|---|---|
| <img src="docs/sketches/S3-search.png" width="240" alt="Search form with city, neighborhood, month, day and hours, and a box for a free sentence"> | <img src="docs/sketches/S4-results.png" width="240" alt="Three available babysitters with age, experience, cities and hourly rate"> | <img src="docs/sketches/S5-profile.png" width="240" alt="A babysitter's profile with a form for sending a request"> |

| Choosing a day | My profile (babysitter) | Requests received (babysitter) |
|---|---|---|
| <img src="docs/sketches/S3-choose-day.png" width="240" alt="The day list, open below its field"> | <img src="docs/sketches/S7-my-profile.png" width="240" alt="Profile form with a choice of badge shape and color"> | <img src="docs/sketches/S8-requests.png" width="240" alt="Requests that are waiting, accepted and expired"> |

All the screens and the flow between them are in the [design document](docs/DESIGN.md).

## AI search

A parent can write one sentence instead of filling in the form, for example "Need a babysitter in Holon tomorrow 20:00-23:00", in Hebrew.

- **The AI only fills in the form.** The parent checks the details, can change them, and presses search. The AI never searches or sends anything by itself.
- **It does not guess.** A detail that is missing from the sentence stays empty, and the parent is asked to fill it in.
- **The app works without it.** If the AI fails or takes more than 10 seconds, the regular search is still there.
- **It is measured.** A set of 13 example sentences checks its accuracy. The target is at least 9 fully correct.

## Technology

| Part | Choice |
|---|---|
| Screens and server | Next.js with TypeScript |
| Database and sign-in | Supabase (PostgreSQL) |
| AI | Gemini API, a Flash-Lite model |
| Checks | ESLint, TypeScript, Vitest, Playwright, GitHub Actions |
| Hosting | Vercel, at https://sitterly-app.vercel.app; every merge to `main` updates it |

```mermaid
flowchart LR
  U["Browser"] --> S["Next.js server"]
  S --> D[("Supabase database")]
  S --> A["Gemini AI"]
```

Everything uses free plans. The reasons for each choice, the alternatives and the data model are in the [architecture document](docs/ARCHITECTURE.md).

## Privacy and safety

- Phone numbers and last names are hidden until the babysitter accepts a request. The database enforces this, not only the screen.
- Parents see a babysitter's age, never her date of birth.
- The database prevents two accepted bookings for the same babysitter at the same time.
- The app stores no separate information about children, and asks parents not to write names or phone numbers in the AI search.
- All data in this repository is invented. Passwords and keys are never saved here.

**Known limits:** the app does not verify identity, age or that an email belongs to the person who signs up with it, and notices appear only inside the app.

## Testing

Every feature has numbered acceptance criteria in the [specification](docs/SPEC.md), and the tests are written from them. So far there are tests for the welcome screen, sign-up, the babysitter's profile and free hours, search, phone privacy, sending and answering requests, and double booking; the rest of this list is the plan:

- Unit tests for time rules, form checks and AI answers.
- Tests against a real test database for access rules, phone privacy and double booking.
- Browser tests for the full scenario, with a fake AI.
- For the most critical rules, the rule is broken on purpose once, to prove that a test catches it.
- Each test is written before the code, and a table in the specification shows which test covers each criterion.

## How the project is built

The project is developed with Claude Code, an AI coding agent. The owner makes the product decisions and approves every merge.

The work is iterative. The architecture, the components and the decisions can change as the project moves forward and teaches us more. Every change is decided by the owner and recorded in the audit trail with its reason.

- The documents come before the code, and the owner approved them.
- [CLAUDE.md](CLAUDE.md) holds the rules the agent follows.
- A [screen builder agent](.claude/agents/screen-builder.md) makes the changes to the screens. It works by the project's rules, writes the test before the code, and returns a summary with screenshots. It may not invent texts, touch the database or merge.
- Before every pull request, a [skill](.claude/skills/merge-pack/SKILL.md) gathers the evidence that the change is ready, and a [reviewer agent](.claude/agents/reviewer.md) that did not write the change checks it.
- At the end of each stage and before submission, a [breaker agent](.claude/agents/breaker.md) that did not write the app tries at least three ways to break each rule in a running local copy. It fixes nothing, and reports how to repeat what it found.
- The [audit trail](docs/AUDIT_TRAIL.md) records what was asked, what was done, how it was checked and what the owner decided, including ideas that were rejected.

| Stage | State |
|---|---|
| Documents and screen sketches | Ready |
| Project setup and automated checks | Ready |
| Sign-up, profile, search and requests | Started: sign-up and sign-in screens, the babysitter's profile and free hours, the regular search, sending a request, both lists of requests with accepting, declining and deleting, the database rules for sign-up, hidden phones and double booking, and an online database that GitHub keeps up to date |
| Deployment | Online on Vercel, before the AI search |
| AI search and full check | Not started |

## Documents

| Document | What it answers |
|---|---|
| [Project brief](docs/PROJECT_BRIEF.md) | Why the project exists, and for whom |
| [Product requirements](docs/PRD.md) | What is built, the decisions and the work plan |
| [Specification](docs/SPEC.md) | How everything behaves, exactly |
| [Design](docs/DESIGN.md) | Screens, flow and sketches |
| [Architecture](docs/ARCHITECTURE.md) | Technology, data model, security and the AI |
| [Neighborhoods](docs/NEIGHBORHOODS.md) | The neighborhood list and its sources |
| [Audit trail](docs/AUDIT_TRAIL.md) | A log of the work, written as it happens |

## Running the project

You need [Node.js](https://nodejs.org) 22 or newer. No account or key is needed yet.

```
npm ci
npm run dev
```

Then open http://localhost:3000. The welcome screen works right away. Sign-up and the screens after it also need the local database below, and its address and public key in `.env.local`, as in `.env.example`.

To run the checks:

```
npm run lint
npm run typecheck
npm run test:unit
```

The database and browser tests also need [Docker](https://www.docker.com). The first start downloads the local database and takes a few minutes.

```
npm run db:start
npm run test:db
npx playwright install chromium
npm run test:e2e
```

The Playwright line downloads the test browser and is needed only once. GitHub runs the same checks on every pull request.
