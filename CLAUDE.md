# Project instructions for AI agents

## Purpose and current stage
Sitterly is a web app that helps parents find an available babysitter, and helps babysitters find work. It is a personal project for a course on LLM-augmented software development, so the engineering process counts as well as the product.

**Current stage: booking requests, approved by the owner on 2026-12-27. The stages of the database and sign-up, of the babysitter's profile and free hours, and of the parent's regular search, are finished. The next stage starts after the owner approves it.**

## Source of truth
- Why and for whom: `docs/PROJECT_BRIEF.md`
- Scope, open decisions, work plan: `docs/PRD.md`
- Exact behavior and acceptance criteria: `docs/SPEC.md`
- Screens and flows: `docs/DESIGN.md`
- Stack, data model, security: `docs/ARCHITECTURE.md`
- What was done and why: `docs/AUDIT_TRAIL.md`

Point to these files instead of copying them here. If they conflict with each other or with a request, stop and ask.

The work is iterative: the architecture, the components and the decisions can change. When building shows that something should change, say so and suggest it. Change it only after the owner decides, then update the documents and the audit trail.

## Working with the owner
- Talk to the owner in Hebrew, briefly and simply. The owner is new to Git: explain each Git step in one plain sentence.
- Code, comments, commits and documentation are in English. Text on the app's screens is in Hebrew, right to left. Write "בייביסיטר", and put each sentence on its own line (see `docs/DESIGN.md`).
- Product decisions, starting to code, and merging need the owner's explicit approval.

## Workflow for every task
1. Commit the current state before the agent run. If nothing changed, note the existing commit SHA instead.
2. Read the relevant acceptance criteria. Propose a short plan and list assumptions. Wait for approval if the change is not trivial.
3. Work on a branch. Keep `main` stable.
4. Make one logical change per commit. The message says honestly what changed and why. Test first: write the test from the criterion in `docs/SPEC.md`, see it fail and commit it. Then write the code until it passes, and commit that. Put the criterion number in the test name, for example `AC2.3`.
   When a screen has to change, call the `screen-builder` agent (`.claude/agents/screen-builder.md`) without waiting to be asked, except for one word or one color in one place. Before the call: get the owner's approval of the change and its texts, and of a sketch when the screen is new or its layout changes; write the criterion and its row in the test table of `docs/SPEC.md`; do the database part; commit; and make an empty directory for its screenshots, outside the repository. After it: read the full list of changed files (`git diff --stat`) and its screenshots yourself, and update the documents and the audit trail. Show the owner a screenshot before the merge.
5. Run the checks and report the exact commands and their real output.
6. Add an entry to `docs/AUDIT_TRAIL.md` while the work is happening. Never backfill or invent entries. Log changes, additions and new remarks in full. If the owner re-checks something and it stays as written, log one short line only, for example: "Re-checked the technology choices in a new conversation; no changes." Never write "approved" for content the owner wrote earlier and just went over again.
7. Before every pull request, run the `merge-pack` skill (`.claude/skills/merge-pack/SKILL.md`). It runs the checks and the `reviewer` agent (`.claude/agents/reviewer.md`) and writes the evidence into the pull request. At the end of a stage and before submission it also runs the `breaker` agent (`.claude/agents/breaker.md`), which tries to break the rules of `docs/SPEC.md` in a running local copy. The owner decides on the merge.

When the owner changes a document, update the date in the status line at its top.

After two failed attempts at the same fix: stop, write down what was learned, and ask.

## Commands
Node.js 22 or newer.

| What | Command |
|---|---|
| Install | `npm ci`, and once `npx playwright install chromium` |
| Run | `npm run dev`, then open http://localhost:3000 |
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Unit tests | `npm run test:unit` |
| Browser tests | `npm run test:e2e`, after the local database is on (builds the app and starts it by itself) |
| Local database | `npm run db:start` (needs Docker; the first time downloads a lot), `npm run db:stop` |
| Database tests | `npm run test:db`, after the local database is on (empties it and applies the migrations again) |
| AI evaluation | does not exist yet |

GitHub runs lint, type check, unit tests, database tests and browser tests on every pull request (`.github/workflows/checks.yml`).

Before using a Next.js feature, read about it in `node_modules/next/dist/docs/`. It matches the installed version, which may be newer than what you remember.

## Definition of done for a change
- Every acceptance criterion it touches has a test or recorded evidence.
- Lint, type check and tests pass, locally and in CI.
- Screens were checked at phone width, with a screenshot.
- Documents and the audit trail match the new behavior.
- Never claim an untested thing works. Never weaken a test or a criterion to make a check pass.

## Scope
Build only the four capabilities in `docs/PRD.md`. No extra features, libraries or services without approval. Free services only.

## Stop and ask when
- A requirement is unclear or conflicts with another.
- A step cannot be undone: deleting data, deploying, merging, publishing.
- A secret, an account or a paid service is needed.

## Secrets and privacy
- The repository is public. Never commit keys, passwords, tokens or real personal data.
- Secrets live in `.env.local` (ignored by Git). `.env.example` holds placeholder names only.
- All demo and test data is invented, including names and phone numbers.
- If a secret is ever committed, replace it at the provider immediately. Deleting it in a later commit is not enough.
