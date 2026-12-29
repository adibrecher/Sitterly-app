# Audit trail

An honest log of the work, written while it happens. Newest entry last. Do not backfill, and do not include secrets or personal data.

Copy the template below for each agent run. Entries follow it.

## Template
```
## YYYY-MM-DD: task name
- Intent and why:
- Specification / acceptance criteria:
- Context and constraints given to the agent:
- Commit before the run (SHA and message):
- Plan, and who approved it:
- Actions, changed files, branch:
- Decisions, alternatives and reasons:
- Verification (commands, real output, screenshots):
- Failures, limitations and open risks:
- Owner review: accepted / rejected / pending
- Next step:
```

## 2026-12-22: background, before the repository had any files
Recorded afterwards from the owner's own account, because there was no repository to log in at the time.
- Before opening the repository, the owner analyzed the idea together with Claude, to understand it in depth.
- Later, in a separate conversation and before any file entered the repository, the owner prepared the starter drafts with Claude.

## 2026-12-22: save the starter drafts
- Intent and why: keep the drafts unchanged as a starting point, so every later change is visible.
- Specification / acceptance criteria: the owner's request: drafts saved as they are, on a new branch, in one commit; `CLAUDE.md` in the root and the rest in `docs/`.
- Context and constraints given to the agent: the drafts are not approved; no application code and no merge without the owner's approval.
- Commit before the run (SHA and message): none, the repository was empty.
- Plan, and who approved it: the owner gave the steps in the request.
- Actions, changed files, branch: added `CLAUDE.md` and six files in `docs/` in commit `40022fa`, on branch `claude/project-thread-vuf879`. This entry is a separate commit, so the drafts commit stays untouched.
- Decisions, alternatives and reasons: no product decision was made.
- Verification (commands, real output, screenshots): `diff -r` between the received files and the working copy, before the commit, reported no differences.
- Failures, limitations and open risks: decisions D1 to D8 in `PRD.md` are open.
- Owner review: pending
- Next step: go through D1 to D8 with the owner, one question at a time, and update the documents.

## 2026-12-22: owner decisions D1 to D8
- Intent and why: the owner went over decisions D1 to D8 again in a new conversation, to make sure that what was written earlier with Claude is correct, before design and code.
- Specification / acceptance criteria: the decisions table in `PRD.md`.
- Context and constraints given to the agent: one question at a time; update the documents according to the answers; no code.
- Commit before the run (SHA and message): `78f127e` "Log the project background and the saving of the drafts".
- Plan, and who approved it: the owner asked for this walk-through.
- Decisions, alternatives and reasons:
  - D6: changed from the suggested answer. The owner asked for a cancel button with a notice inside the app, as an approved addition to the scope in D1. Rejected: no cancellation (the hours would stay closed), and cancellation that waits for the other side's approval. Push, email and SMS stay out because they need another service. The agent wrote three details into the documents before asking: cancelling only until the start time, a confirmation step, and hiding the phone numbers afterwards (AC4.9, AC4.12). The owner approved all three the same day. From now on, such details go to the owner before they are written.
- Actions, changed files, branch: one commit per decision on `claude/project-thread-vuf879`, updating `PRD.md` and, where affected, `PROJECT_BRIEF.md`, `SPEC.md`, `DESIGN.md` and `ARCHITECTURE.md`.
- Failures, limitations and open risks: the documents contain smaller details that the owner has not gone over again yet.
- Owner review: checked again by the owner; D6 changed
- Next step: the owner reviews the documents. No application code before that.

## 2026-12-22: owner review of the documents
- Intent and why: the owner went over the documents written earlier with Claude again, in a new conversation, to make sure they are correct.
- Specification / acceptance criteria: every detail in `PRD.md`, `SPEC.md` and `DESIGN.md` that D1 to D8 did not cover is explained, and changed where needed.
- Context and constraints given to the agent: one short part at a time, in simple Hebrew; no code.
- Commit before the run (SHA and message): `58f333f` "Close the log entry for decisions D1 to D8".
- Plan, and who approved it: product summary, sign-up, profile, search, requests and cancellation, screens. The owner asked for the walk-through; the order is the agent's.
- Decisions, alternatives and reasons:
  - Re-checked the rest of the documents in a new conversation; no changes.
  - Hourly rate (AC2.1), changed by the owner: 1 to 300 shekels instead of 1 to 500, because 500 is not a realistic rate.
  - AI search time limit (AC3.7), changed by the owner: 10 seconds instead of 8.
  - Where the phone appears (AC4.12), decided by the owner: only inside an accepted booking, so cancelling one booking hides it there, and another accepted booking still shows it. The draft did not cover two bookings between the same people.
  - Added after the owner's approval: AC4.13, a pending request is locked when its free hours are deleted. The draft did not cover this case.
  - First name on the babysitter's own profile screen (AC2.6, S7), added after the owner asked for it. The owner decided that it cannot be edited after the account is created.
  - The owner asked for an optional neighborhood next to the city in search. The owner decided: it only puts matching babysitters first and never hides others (rejected: showing only that neighborhood); it is chosen from a fixed list (rejected: free text only); both sides can also type a name under "other", knowing that spelling differences will not match (rejected: "other" for babysitters only, or the list only); it is optional for babysitters (rejected: required). Written as AC2.7 and AC3.9. The agent first wrote a list of 43 names from general knowledge; the owner asked for a proper check of all ten cities. The result is in the next line.
  - Neighborhoods are an approved addition to the scope in D1.
  - Neighborhood list checked against sources and moved to `NEIGHBORHOODS.md`. Two names from the first list were not in the municipal lists and were removed: "כורזין" (Givatayim) and "נרקיסים" (Rishon LeZion). Municipal sources were read for Tel Aviv, Givatayim, Bat Yam (partly), Rishon LeZion, Haifa and Be'er Sheva (through a third-party page). For Ramat Gan, Holon, Petah Tikva and Jerusalem the municipal pages could not be opened, so real-estate, news and research sites were used.
  - Cities, changed by the owner: a babysitter must choose at least one city she can travel to and may choose several (this replaces the single city of D3); the neighborhood stays optional. Its details are being settled before `SPEC.md` and the other documents change.
  - Several cities, details decided by the owner: any number of neighborhoods (rejected: one per city, one in total). Results show all the cities a babysitter chose and never her neighborhoods, which only affect the order. The agent applied the same to the full profile.
  - AI search also fills in the neighborhood when the sentence names one (AC3.5), approved by the owner.
  - City in search, decided by the owner: required, and the search does not run without it (AC3.4). AI may fill in the city from a neighborhood, and the parent is responsible for confirming it (AC3.6).
  - AI evaluation, decided by the owner before any AI code exists: one sentence with a neighborhood added (13 in total), and the target lowered from 10 of 12 to 9 of 13. The agent recommended 10 of 13. The owner's reason: parents usually write the city, and they check the form before searching.
  - Flow diagram in `DESIGN.md` redrawn at the owner's request so the parts are named: screen numbers, main screen per role, and results separated from screens. No behavior changed. Rendered locally with Mermaid to check it.
  - New babysitter, decided by the owner: she lands on her profile (S7) and cannot use other screens until every field marked with an asterisk is filled in (AC2.8). The required fields are the ones already needed for a complete profile; neighborhoods and free hours are not required.
  - The same free hours apply to all of a babysitter's cities (AC2.2), decided by the owner.
- Verification (commands, real output, screenshots): documents only, no automated checks exist yet.
- Failures, limitations and open risks: neighborhood lists for four cities rely on non-municipal sources (see `NEIGHBORHOODS.md`).
- Owner review: checked again by the owner; what changed is listed above.
- Next step: create `main` from the checked documents, then sketch S3, S4, S5 and S8. Starting to code needs a separate approval.

## 2026-12-22: main branch and first screen sketches
- Intent and why: give the project a stable main branch, and check the design with the owner before any code.
- Specification / acceptance criteria: `DESIGN.md` S3, S4, S5, S8; AC3.2, AC3.4 to AC3.8, AC4.1, AC4.12, AC5.1.
- Context and constraints given to the agent: sketches only, no application code; invented data.
- Commit before the run (SHA and message): `8ae30b3` "Mark the project documents as approved".
- Plan, and who approved it: the owner finished going over the documents again and agreed to these next steps.
- Actions, changed files, branch: created `main` from `8ae30b3`; added four images in `docs/sketches/` and linked them in `DESIGN.md`, on `claude/project-thread-vuf879`.
- Decisions, alternatives and reasons: colors, font and bottom navigation are the agent's proposals.
- Verification (commands, real output, screenshots): rendered in Chromium at 390 pixels wide; page width measured 390, so there is no sideways scrolling. The 360-pixel width in AC5.1 was not checked, because the sketches have a fixed width.
- Failures, limitations and open risks: loading, empty and error states, and the confirmation questions, are not drawn yet.
- Owner review: pending
- Next step: the owner reviews the sketches.

## 2026-12-22: required profile fields, last name and age
- Intent and why: the owner decided which babysitter fields are required.
- Specification / acceptance criteria: AC1.1, AC2.1, AC2.6, AC2.8, and the parts of AC3.2 and AC4.4 that say what parents see.
- Context and constraints given to the agent: open details go to the owner, one at a time, before the documents change.
- Commit before the run (SHA and message): `b052f10` "Add first sketches of the four main screens".
- Plan, and who approved it: the owner's answer started this change.
- Decisions, alternatives and reasons:
  - Required: city, years of experience, age, hourly rate, short description, first name and last name. Age and last name are new; the draft did not have them.
  - Last name: parents see it only after the babysitter accepts the request, together with her phone number, because a full name makes it easy to find a person online. The owner accepted this suggestion.
  - Age: parents see it in the results and on the babysitter's profile. The owner chose this from three options.
  - The babysitter enters her date of birth, not a number, so the age stays correct by itself. Parents see only the age, never the date. The owner accepted this suggestion.
  - Last name and date of birth are entered at sign-up and cannot be changed later; under 18 cannot sign up. The month list offers three months. The agent asked for a yes or a correction on these two, and the owner answered "awesome". The agent read this as a yes and told the owner so.
- Actions, changed files, branch: `SPEC.md` (new AC1.4; AC2.6, AC3.2, AC3.10, AC4.4, AC4.12), `PRD.md`, `PROJECT_BRIEF.md`, `ARCHITECTURE.md`, `DESIGN.md` and the S5, S7 and S8 images, on `claude/project-thread-vuf879` (commit before this run: `751c182`).
- Decisions by the agent, reported to the owner: the last name is hidden again after a cancellation, like the phone. The date of birth is stored in its own table.
- Owner review: pending

## 2026-12-22: sketches in rainbow colors
- Intent and why: the owner asked to see the sketches in rainbow colors.
- Specification / acceptance criteria: `DESIGN.md` S3, S4, S5, S8. Status stays written in words, never shown by color alone.
- Context and constraints given to the agent: colors change, plus the profile facts became three colored boxes; no other content or flow changes; no application code.
- Commit before the run (SHA and message): `ea054d9` "Log the owner's list of required profile fields".
- Actions, changed files, branch: replaced the four images in `docs/sketches/` on `claude/project-thread-vuf879`. Version 1 (teal) stays in commit `b052f10`.
- Decisions, alternatives and reasons: the agent chose where each color goes. Red is not used on form field borders, because it looks like an error. Yellow appears only in the top stripe, because white text on it is hard to read.
- Verification (commands, real output, screenshots): rendered in Chromium, page width 390 on all four screens. Computed contrast of colored text and of white text on buttons: lowest value 4.73 to 1.
- Failures, limitations and open risks: age and last name are not in the sketches yet, because their details are still open.
- Owner review: rejected. The owner said the colors were too much and asked to start with pastel colors.

## 2026-12-22: pastel color options
- Intent and why: the owner asked for several options in pastel green, brown, light blue and pink.
- Specification / acceptance criteria: `DESIGN.md` S3 and S4.
- Commit before the run (SHA and message): `7d09f96` "Show the screen sketches in rainbow colors".
- Actions, changed files, branch: added `docs/sketches/pastel-options.png` and linked it in `DESIGN.md`, on `claude/project-thread-vuf879`.
- Decisions, alternatives and reasons: four options, each with a different leading color and the other colors as small accents. Only search and results are drawn; the other screens follow after the owner chooses. Text is dark brown, except white text on the main button of the brown option.
- Verification (commands, real output, screenshots): rendered in Chromium, page width 390 on all eight screens. Lowest contrast among the text and background pairs that were computed: 5.79 to 1.
- Owner feedback: asked for one more example, pink leading on a light brown background. Added as option 5 in `docs/sketches/pastel-option-5.png` (commit before this run: `5481268`). Rendered in Chromium, page width 390 on both screens; lowest contrast of text on the new background: 5.36 to 1.
- Owner review: liked the light background of the brown option (`#FAF5EF`) and asked to combine it with the next sketches. The leading color is still open.

## 2026-12-22: three design styles
- Intent and why: the owner asked for other kinds of designs, not only other colors.
- Specification / acceptance criteria: `DESIGN.md` S3 and S4.
- Commit before the run (SHA and message): `3c6ef92` "Add a fifth color option: pink on light brown".
- Actions, changed files, branch: added `docs/sketches/style-options.png` and linked it in `DESIGN.md`, on `claude/project-thread-vuf879`.
- Decisions, alternatives and reasons: style 1 is soft and round, style 2 is a clean magazine look, style 3 turns the form into one sentence. All use the background the owner liked. In style 3 the AI box comes after the form instead of before it.
- Verification (commands, real output, screenshots): rendered in Chromium, page width 390 on all six screens, and looked at the images. Contrast was not computed again for this run.
- Owner review: chose style 1, soft and round.

## 2026-12-22: chosen style and a personal badge
- Intent and why: the owner chose style 1 and asked that the babysitter's name, not only its first letter, appear inside a badge. When she builds her profile, she chooses the badge's shape (circle, rectangle or cloud) and color.
- Specification / acceptance criteria: `DESIGN.md` S3, S4, S5, S7, S8. The badge is a new detail and is not in `SPEC.md` yet.
- Context and constraints given to the agent: sketches only; the specification changes after the owner settles the open details.
- Commit before the run (SHA and message): `82f93f4` "Add three design styles for search and results".
- Actions, changed files, branch: replaced the screen images in `docs/sketches/`, added `S7-my-profile.png`, updated `DESIGN.md`, on `claude/project-thread-vuf879`. The rainbow images stay in commit `7d09f96`.
- Decisions, alternatives and reasons: the owner gave three shapes. The three colors (pink, light blue, green) are the agent's proposal, from the pastel colors the owner named. S7 was added because the choice is made there.
- Verification (commands, real output, screenshots): rendered in Chromium, page width 390 on all five screens. An eight-letter name fits inside all three shapes.
- Failures, limitations and open risks: names longer than eight letters were not tried. The sketches are pictures, so choosing a shape does not change them.
- Owner feedback: on S7, asked for three small color dots instead of the color boxes. Changed in `S7-my-profile.png` (commit before this run: `2c704d7`); rendered in Chromium, page width 390. The dots have no visible names, so each one needs a name for screen readers when it is built (AC5.2).
- Owner review: accepted. This includes the proposed badge details: three colors, a pink circle for someone who does not choose, and changing it at any time. Written as AC2.9 in `SPEC.md`, with matching fields in `ARCHITECTURE.md`.

## 2026-12-22: sketches in English
- Intent and why: the owner asked that the repository hold only the final sketches, in English, because the course is in English. The Hebrew ones are kept outside Git.
- Specification / acceptance criteria: `DESIGN.md` S3, S4, S5, S7, S8. AC5.1 is unchanged: the app's own screens are in Hebrew.
- Commit before the run (SHA and message): `12e601b` "Replace the color boxes with three dots on the profile sketch".
- Actions, changed files, branch: replaced the five screen images in `docs/sketches/`, removed the three images of earlier options, updated `DESIGN.md`, on `claude/project-thread-vuf879`. The removed images stay in commit `12e601b`.
- Decisions, alternatives and reasons: the agent drew the English version left to right, because English in a right-to-left layout is hard to read.
- Verification (commands, real output, screenshots): rendered in Chromium, page width 390 on all five screens; a search for Hebrew letters in the sketch files found none.
- Owner review: pending

## 2026-12-22: picking the date and hours
- Intent and why: the owner asked whether the parent picks the day and hours from something that opens. The specification did not say.
- Specification / acceptance criteria: new AC3.10; AC2.2 and AC3.6 extended.
- Commit before the run (SHA and message): `59b8b8a` "Log that age comes from a date of birth".
- Plan, and who approved it: the agent proposed a calendar with past days blocked, half-hour steps, the same picker for babysitters, and an empty field when the AI finds an hour that is not in the list. The owner approved all of it.
- Actions, changed files, branch: `SPEC.md`, `DESIGN.md`, two new images and three updated ones in `docs/sketches/`, on `claude/project-thread-vuf879`. The babysitter's age was added to the S4 and S5 images, as decided above.
- Decisions, alternatives and reasons: the agent added that the server also rejects other hours, so the rule cannot be bypassed.
- Verification (commands, real output, screenshots): rendered in Chromium, page width 390 on all seven images. December 2026 in the calendar starts on a Tuesday, as it should.
- Owner feedback: did not want the hours to open over the whole page, and asked for a list that opens downward and scrolls. Changed in AC3.10 and `S3-choose-time.png` (commit before this run: `3d50a31`). Rendered in Chromium, page width 390; the list opened scrolled to 20:00. Opening at the chosen hour is the agent's addition.
- Owner feedback: asked for the same with the date: a month field and a day field, each opening a list downward. This replaces the calendar in AC3.10 and the images (commit before this run: `e1f7934`). Rendered in Chromium, page width 390 on all eight images. How many months the list offers is not decided; the image shows twelve.
- Owner feedback: no year in the month list, and perhaps no number in the day list. The year is removed (commit before this run: `19d8d7a`). The number stays until the owner answers, because a weekday alone does not say which week. The image now shows three months, as the agent suggested; the owner has not answered that yet.
- Owner feedback: suggested showing the date next to the weekday, as in 23.12. Changed in AC3.10 and the images (commit before this run: `e78f6b0`). This also settles the question about the number.
- Owner review: pending for the images

## 2026-12-22: README
- Intent and why: the owner asked for a README for the lecturer that explains the system properly and includes what such a file should.
- Specification / acceptance criteria: the approved documents; every statement in the README comes from them.
- Commit before the run (SHA and message): `bf1d0c4` "Specify the babysitter's last name and date of birth".
- Plan, and who approved it: the agent described the sections first, and the owner approved creating the file.
- Actions, changed files, branch: added `README.md`; added the name badge to C2 in `PRD.md`, where it was missing. On `claude/project-thread-vuf879`, in pull request 1.
- Decisions, alternatives and reasons: written in the future tense where nothing is built, so it does not claim more than exists. No personal details of the owner.
- Verification (commands, real output, screenshots): a script checked that every local link, section link and image exists.
- Failures, limitations and open risks: run instructions are missing until there is code. The status must be updated as the work moves forward.
- Owner review: accepted by approving the merge

## 2026-12-22: merge the README, sketches and final documents into main
- Intent and why: `main` should hold the approved version before any code is written.
- Commit before the run (SHA and message): `c50aa93` "Add a README that explains the project".
- Plan, and who approved it: the owner approved merging pull request 1 after a summary of its contents.
- Actions, changed files, branch: merged pull request 1 into `main` as `bc9969d`; marked the sketch review as done in `PRD.md`.
- Verification (commands, real output, screenshots): `git diff origin/main c50aa93` showed no differences after the merge.
- Failures, limitations and open risks: the owner asked why `main` had been created without their approval. The agent had announced it as the step after document approval, but did not ask separately. From now on, every write to `main` needs the owner's explicit yes.
- Owner review: accepted
- Next step: the owner decides whether to start writing code.

## 2026-12-22: English translations for the Hebrew examples
- Intent and why: the owner noticed that all the examples in the AI evaluation table are in Hebrew, which the lecturer may not be able to follow.
- Specification / acceptance criteria: the evaluation set in `SPEC.md`; the Hebrew inputs and expected answers must not change.
- Commit before the run (SHA and message): `dd42061` "Log the merge into main and the sketch review".
- Plan, and who approved it: keep the Hebrew sentences as the real input, and add a translation column and a line that explains why. The owner approved.
- Actions, changed files, branch: `SPEC.md` (evaluation table, AC3.10) and `DESIGN.md` (cancellation notice), on `claude/project-thread-vuf879`.
- Decisions, alternatives and reasons: translating the inputs themselves was rejected, because it would not test what parents really write. `NEIGHBORHOODS.md` stays in Hebrew, because it is the list shown on screen; it already says so in English.
- Verification (commands, real output, screenshots): a script confirmed that all 13 Hebrew sentences are identical to the ones before the change.
- Owner review: accepted; the owner approved merging pull request 2 into `main` (`a31ccfd`)

## 2026-12-22: technology re-check
- Re-checked the technology choices, the data model and the access rules in a new conversation; no changes.

## 2026-12-22: stronger checks before a merge
- Intent and why: the owner asked whether the planned checks are good and sufficient for what the course describes. A comparison with the project guide and lesson 8 found five gaps.
- Specification / acceptance criteria: the validation approach in `SPEC.md`; no acceptance criterion changed.
- Context and constraints given to the agent: documents and agent instructions only, no application code, no merge.
- Commit before the run (SHA and message): `2e8e438` "Log the re-check of the checks and hosting".
- Plan, and who approved it: the agent listed the five gaps and where each one would go, and the owner approved. The owner decided that the evidence for a merge is written through a skill. The plan had a separate pull request template.
- Actions, changed files, branch: test-first rule and the step before a pull request in `CLAUDE.md`; new `.claude/agents/reviewer.md` and `.claude/skills/merge-pack/SKILL.md`; a table with a test for each criterion in `SPEC.md`; branch protection as a task in `PRD.md`; `README.md`. On `claude/project-thread-vuf879`.
- Decisions, alternatives and reasons: the reviewer can only read files, so it cannot change what it reviews. The kind of test for each criterion is the agent's proposal.
- Verification (commands, real output, screenshots): a script compared the criteria in `SPEC.md` with the new table: 38 criteria, 38 in the table, none missing or repeated. No other checks exist yet. The `reviewer` agent read the change and found that five criteria (AC1.3, AC3.2, AC4.7, AC4.9, AC4.13) also need a browser test, that the documents were checked after the review instead of before it, and that the reviewer had no instructions for a change without criteria. All three were fixed. A second reading found that fixes were not committed before the next review, and that AC3.6 and AC4.4 also need a browser test. These were fixed too.
- Failures, limitations and open risks: branch protection is not on yet. It waits until the automatic checks exist. The skill and the reviewer were used for the first time on this change, which has no code.
- Owner review: accepted; the owner approved merging pull request 3 into `main` (`ac2138a`)

## 2026-12-22: keep the free database awake
- Intent and why: the owner asked for something that notices when the app has not been used for a week and wakes it, so that Supabase does not pause.
- Commit before the run (SHA and message): `58e621f` "Log the merge of pull request 3".
- Plan, and who approved it: the owner first thought of an agent. The agent suggested a scheduled job, because the action is always the same and needs no judgment. The owner agreed.
- Actions, changed files, branch: a task and a risk in `PRD.md`, and a section in `ARCHITECTURE.md`, on `claude/project-thread-vuf879`. The job itself is written after the Supabase account is opened.
- Decisions, alternatives and reasons: the first plan was twice a week. The Supabase documentation speaks of a few requests a day, so the agent changed it to every day and told the owner.
- Failures, limitations and open risks: Supabase does not promise that automatic requests are enough. This can be checked only after more than a week without other use.
- Owner review: accepted, including the daily run

## 2026-12-22: the plan can change
- Intent and why: the owner asked to state that the work is dynamic, and that the architecture, the components and the decisions can change.
- Commit before the run (SHA and message): `207a077` "Log that the owner accepted the daily job".
- Actions, changed files, branch: a short statement in `README.md`, `ARCHITECTURE.md`, `PRD.md` and `CLAUDE.md`, on `claude/project-thread-vuf879`.
- Owner review: accepted

## 2026-12-22: first code, an empty app with checks
- Intent and why: have a small app that runs, with checks that work, before building any feature.
- Specification / acceptance criteria: stage 1 in `PRD.md`; screen S1 in `DESIGN.md`; AC5.1 for this screen only.
- Context and constraints given to the agent: no sign-up, search, database or account in this step.
- Commit before the run (SHA and message): `43a3a4f` "Log that the owner accepted the wording".
- Plan, and who approved it: an empty Next.js app, one Hebrew welcome page and automatic checks. The owner approved starting to code.
- Actions, changed files, branch: project setup, tests, welcome screen and `.github/workflows/checks.yml`, in separate commits, on `claude/project-thread-vuf879`.
- Decisions, alternatives and reasons: the sentence on the screen is the agent's proposal. The sign-up button and the sign-in link of S1 are left out until sign-up exists, so that nothing leads to a missing page. Next.js can write its own instruction file for agents; this is turned off, so that `CLAUDE.md` stays the only one.
- Verification (commands, real output, screenshots): before the code, `npm run test:e2e` gave 4 failed and 2 passed. After it: `npm run lint` and `npm run typecheck` without errors, `npm run test:unit` 3 passed, `npm run test:e2e` 6 passed. Broken on purpose: a card 500 pixels wide failed the sideways scroll test (expected at most 360, received 524), and a criterion removed from the table in `SPEC.md` failed the unit test. Both were restored. Looked at screenshots at 360 and 1280 pixels.
- Review: the `reviewer` agent found that the saved screenshot had no colors or layout, and that no test would notice it. The cause was an old copy of the app still running when the picture was taken, not the app itself. The picture was replaced, and a test that the style loads was added. With the style removed on purpose it failed on both sizes; now `npm run test:e2e` gives 8 passed. The agent also found that `PRD.md` marked the setup as finished before the checks had run on GitHub, and that the planned daily job was described as if it exists. Both were corrected, and the item in `PRD.md` was marked as done only after the [first run on GitHub](https://github.com/adibrecher/Sitterly-app/actions/runs/51098224876) passed.
- Failures, limitations and open risks: on a wide screen one word was left alone on a second line; fixed. The colors and the font were checked by eye only.
- Owner feedback: replaced the sentence on the welcome screen, after going over several versions. In English it means "Find a babysitter without asking the whole neighborhood. Search, send a request, and go out." The test was changed first and failed, and after the change `npm run test:e2e` gave 8 passed.
- Owner feedback: two rules for Hebrew text on the screens. The word for a babysitter is "בייביסיטר" instead of "שמרטפית", after a search found that Israeli services and news sites use it. Each sentence starts on a new line. Both are in `DESIGN.md` and `CLAUDE.md`, and the welcome screen follows them. The test for separate lines was written first and failed. The Hebrew sentences in the AI evaluation set stay, because parents may write either word.
- Owner review: accepted; the owner approved merging pull request 4 into `main` (`d254027`)

## 2026-12-24: the welcome screen gets the owner's design
- Intent and why: the owner asked for a welcome screen with the sentence in large letters, a quick-start button, and at the bottom the name with a picture of a young woman lifting a child. It replaces the pink card of the first version.
- Specification / acceptance criteria: screen S1 in `DESIGN.md`; AC5.1 for this screen only.
- Commit before the run (SHA and message): `952ee64` "Write babysitter as the owner chose, with one sentence per line".
- Plan, and who approved it: the agent made a sketch, and the owner changed the button labels to "להרשמה מהירה" (quick sign-up) and "להתחברות" (sign in). The owner accepted the sketch, and the screen is built from it.
- Actions, changed files, branch: the welcome page and its style, `public/welcome.svg`, its tests, a new screenshot, S1 in `DESIGN.md` and the status in `README.md`, on `claude/project-thread-vuf879`.
- Decisions, alternatives and reasons: the picture is a drawing that Claude made, not a photo, so there is no question of image rights. The two buttons are left out until sign-up and sign-in exist, so that nothing leads to a missing page.
- Verification (commands, real output, screenshots): the tests were changed first; `npm run test:e2e` gave 6 failed and 6 passed. After the code: `npm run lint` and `npm run typecheck` without errors, `npm run test:unit` 3 passed, `npm run test:e2e` 12 passed. Broken on purpose: with the drawing file removed, its test failed on both sizes; restored. Looked at screenshots at 360 and 1280 pixels.
- Review: the `reviewer` agent found nothing that must be fixed, and made five suggestions. All were done: the missing buttons are now part of the sign-up item in `PRD.md`; the browser tests no longer run against an old copy of the app that is still open; the tests check the order on the screen and that the hill does not cover the drawing; a deprecated image property was replaced; the testing section in `README.md` was updated. Afterwards `npm run test:e2e` gave 12 passed, and a hill that covers the woman, made on purpose, failed on both sizes. These fixes were not reviewed again.
- Failures, limitations and open risks: until the buttons exist there is an empty space in their place.
- Owner review: accepted; the owner approved merging pull request 4 into `main` (`d254027`)

## 2026-12-24: branch protection on `main`
- Intent and why: nothing enters `main` without a pull request and passing checks.
- Commit before the run (SHA and message): `e6acbd8` "Log the merge of pull request 4".
- Actions, changed files, branch: the owner turned it on in the GitHub settings, with steps from the agent. The item in `PRD.md` is marked as done, on `claude/project-thread-vuf879`.
- Verification (commands, real output, screenshots): read the settings with `gh api repos/adibrecher/sitterly-app/rulesets/30427841`: active on the default branch; a pull request is required, with 0 approvals; the check named `checks` is required; deleting `main` and force pushes are blocked; nobody can bypass the rules.
- Decisions, alternatives and reasons: 0 approvals, because the owner works alone and GitHub does not let people approve their own pull requests.
- Failures, limitations and open risks: only the settings were read. No forbidden push was tried.

## 2026-12-24: the first two rules in the database
- Intent and why: the owner approved starting the database and sign-up stage. It starts with the two most critical rules, because the rest of the database depends on them: phone numbers stay hidden until a request is accepted, and a babysitter cannot be booked twice for the same time.
- Specification / acceptance criteria: AC4.3, AC4.4, AC4.6 to AC4.10 and AC4.12, the database part only.
- Context and constraints given to the agent: no online account yet, no screens in this step, invented data only.
- Commit before the run (SHA and message): `9da6db8` "Show the project setup as ready".
- Plan, and who approved it: tests first, then the tables and rules, on a local copy of Supabase. The owner approved starting with these two rules.
- Actions, changed files, branch: `supabase/` (local settings and the first migration), `tests/database/`, database tests in `.github/workflows/checks.yml`, and the documents, on `claude/project-thread-vuf879`.
- Decisions, alternatives and reasons: the tests use the real Supabase software in Docker and not a plain PostgreSQL, so that they go through the same address and sign-in as an attacker would. This adds the official Supabase library and command line tool, which belong to the chosen technology. A database constraint decides about double booking, and answers for one babysitter also wait for each other; the reason is under "Verification".
- Verification (commands, real output, screenshots): before the tables, `npm run test:db` failed ("Could not find the table 'public.profiles'"). After: 20 passed. Broken on purpose, one at a time, and restored:
  - Phones also visible while a request is pending: 2 failed. Expected only `0500000001` (an invented number), received the other side's number too.
  - No constraint against double booking: 3 failed. Two requests accepted at the same moment gave "accepted, accepted".
  - The constraint alone, without waiting: 1 failed. One request was accepted, but the other got "deadlock detected" after a second, instead of "hours already booked".
- Review: the `reviewer` agent found nothing that must be fixed and made eight suggestions.
  - It worked out that cancelling a booking and accepting an overlapping request at the same moment could end in "deadlock detected". A new test showed that this really happens; one word in the lock fixed it.
  - Tests were added for reading other profiles, for direct changes and deletions, and for the last name. With all profiles made readable on purpose, the new test failed; restored.
  - The shortest password is now 8, as in AC1.1, and the stage in `CLAUDE.md` was updated.
  - Left for the sign-up and send-request steps: the database does not refuse yet a last name for a parent, or a request sent to a parent. Users cannot write such rows now.
  - Left for the owner to decide: whether a request that has expired can still be declined.
- Owner feedback: a request whose time has passed without an answer should not stay open. The agent showed three ways (*expired* as in the specification, *cancelled*, or deleted) and recommended *expired*, because *cancelled* sends the other side a cancellation notice. The owner chose *expired* ("פג תוקף"). AC4.7 now also forbids declining. The test was changed first and failed (1 failed, 22 passed); after the change `npm run test:db` gave 23 passed.
  - Afterwards `npm run test:db` gave 23 passed. These fixes were not reviewed again.
- Failures, limitations and open risks: accepting does not check yet that the free hours still exist (AC4.13), because free hours are not in the database yet. Sending a request, sign-up and the screens do not exist yet. The rules are not on any online database.
- Owner review: accepted; the owner approved merging pull request 5 into `main` (`e2d8dfd`), after the checks on GitHub passed

## 2026-12-24: the online database
- Intent and why: the owner opened a free Supabase project. The tables have to get there, and the project must not pause.
- Commit before the run (SHA and message): `d8edcb9` "Log the merge of pull request 5".
- Plan, and who approved it: the agent offered two ways to put the tables online: GitHub does it after every merge, or the owner pastes the SQL by hand. The owner chose GitHub. The daily keep-awake job was agreed earlier, to be built once the account exists.
- Actions, changed files, branch: `.github/workflows/database.yml`, `.github/workflows/keep-awake.yml`, the `keep_alive` function in a new migration with its test, `ARCHITECTURE.md` and `README.md`, on `claude/project-thread-vuf879`.
- Decisions, alternatives and reasons: the agent never sees the database password or the token; the owner stores them as GitHub secrets. The keep-awake job calls a function that reads no table, instead of reading a real table, so it needs no access to any data.
- Verification (commands, real output, screenshots): the keep-alive test was written first and failed (1 failed, 23 passed); after the function, `npm run test:db` gave 24 passed. On the local database, the same call that the daily job makes answered `true`, and the public key alone got "permission denied for table contacts". Both workflow files were parsed as valid YAML. After the review, the keep-awake step itself was run against the local database: with the public key it printed `Answer: true` and ended with 0; with the secret key it refused to call; with a function that does not exist it printed the error and ended with 1, so GitHub would show red.
- Review: the `reviewer` agent found two things that must be fixed. The database job could be started by hand on any branch, so a migration that never passed the checks could reach the online database; it now runs only on `main`. The access token and the password were given to every step, including the installation of packages; now only the step that applies migrations gets them. Also done from its suggestions: the keep-awake job refuses any key but the public one and shows the error when the call fails; `ARCHITECTURE.md` no longer suggests that the printout stops a bad migration, and its security section names the secrets and `keep_alive`. Left as known risks: two pull requests that each pass alone can still clash after both are merged; whether a call to a function counts as activity for Supabase. These fixes were not reviewed again.
- Failures, limitations and open risks: neither workflow has run against the online project yet, because it needs the owner's secrets. The owner adds the secrets before the merge, otherwise the first run fails. The item in `PRD.md` is marked as done only after the first successful run.
- Owner review: accepted; the owner added the four secrets and approved merging pull request 6 into `main` (`efbdfe4`), after the checks on GitHub passed.
- First real run: the database job [failed](https://github.com/adibrecher/Sitterly-app/actions/runs/51617303077/attempts/1) with "IPv6 is not supported on your current network". GitHub's computers can reach Supabase only through its connection pooler, and the token was not allowed to read the pooler settings. The agent had asked for too few permissions. Nothing was applied, so the online database did not change. The owner created a new token with "Connection pooling, Read only" added. The agent checked in the Supabase command line tool which calls each command makes: with the database password set, these four read permissions are all it needs. The [second run](https://github.com/adibrecher/Sitterly-app/actions/runs/51617303077/attempts/2) applied both migrations ("Applying migration 20261224140000_requests_and_contacts.sql", "Applying migration 20261224160000_keep_alive.sql"). The agent then started the keep-awake job by hand; it printed `Answer: true` and passed.

## 2026-12-24: sign-up, the database part
- Intent and why: the next step of the stage the owner approved. People sign up as a parent or a babysitter, and every rule of AC1.1 to AC1.4 holds even for a direct call.
- Specification / acceptance criteria: AC1.1 to AC1.4, the database part. The screens come in a second pull request.
- Commit before the run (SHA and message): `beb6e15` "Record the first successful runs against the online database".
- Plan, and who approved it: the agent proposed a sign-up in the database with a separate table for the date of birth, then the sign-up and sign-in screens with the two welcome buttons, and a temporary screen after sign-up until search and profile exist. The owner approved the plan, and chose sign-up without email confirmation. The owner turned off email confirmation and set the shortest password to 8 in the online project.
- Actions, changed files, branch: a new migration, `tests/database/sign-up.test.ts`, the test helper, `SPEC.md`, `ARCHITECTURE.md` and `README.md`, on `claude/project-thread-vuf879`.
- Decisions, alternatives and reasons: the details travel with the new user, and a trigger checks them in the same step. A separate call after the sign-up could leave an account without a profile, which AC1.2 forbids. The age is counted by the date in Israel. A parent who sends a last name or a date of birth is refused, as the reviewer of the previous step suggested.
- Verification (commands, real output, screenshots): the tests were written first: `npm run test:db` gave 44 failed and 3 passed, because the test helper now signs people up the same way and there was no profile yet. After the trigger: 47 passed. Broken on purpose and restored: without the age check, "younger than 18 by one day" failed; without the parent check, the two parent tests failed.
- Review: the `reviewer` agent found one thing that must be fixed. The AC1.3 test did not show that a parent can never be asked: nothing in the database stopped a request from naming a parent as the babysitter. A test was written first and failed; now a trigger refuses any request that does not go from a parent to a babysitter, whoever writes it. With the trigger removed on purpose, that test failed again; restored. From its suggestions:
  - Two test helpers could hide a failed call; now they fail loudly. The last name is also checked after the user tries to change it.
  - Supabase Auth kept a copy of the sign-up details with the user, which the user could change later. The copy is now removed on every write, and a test checks it.
  - A first or last name that is not text is refused.
  - A wrong link in the audit trail was fixed, and the test helper for dates now treats 29 February like the database does.
  - Left as a known limit: the tests cannot tell the date in Israel from the date in UTC, except between midnight and 02:00 or 03:00.
  - Afterwards `npm run test:db` gave 50 passed. These fixes were not reviewed again.
- Failures, limitations and open risks: when the database refuses, Supabase answers only "Database error saving new user", without the field. So the screens will check the details first and name the field.
- Owner review: accepted; the owner approved merging pull request 7 into `main` (`c7aaa0e`), after the checks on GitHub passed.
- Online database: the database job [applied](https://github.com/adibrecher/Sitterly-app/actions/runs/51625913252) `20261224170000_sign_up.sql`.

## 2026-12-24: sign-up, the screens
- Intent and why: the second part of the sign-up plan the owner approved. People sign up and sign in on screens in Hebrew, and the welcome screen gets its two buttons.
- Specification / acceptance criteria: AC1.1, AC1.2 and AC1.4 on the screen; AC5.1 at phone width.
- Commit before the run (SHA and message): `ed2e673` "Document the review of the sign-up database part".
- Plan, and who approved it: as in the previous entry; the owner approved it with "כן, להתחיל". The owner approved adding the library `@supabase/ssr` ("כן, להוסיף את @supabase/ssr").
- Actions, changed files, branch: `src/app/sign-up/`, `src/app/sign-in/`, a temporary `src/app/home/`, `src/lib/sign-up.ts`, `src/lib/supabase/server.ts`, `src/proxy.ts`, the welcome screen, `.env.example`, unit and browser tests, `playwright.config.ts`, `vitest.config.mts`, documents and screenshots.
- Decisions, alternatives and reasons: the screen checks the details itself and names each wrong field, because Supabase answers only "Database error saving new user". The date of birth is three lists (day, month, year), as in the plan. The browser tests get the local database's address from the Supabase CLI, so no key is written anywhere.
- Verification (commands, real output, screenshots): the tests were written first; `npm run test:unit` could not find `src/lib/sign-up.ts`, and the browser tests could not build. After the code: `npm run test:unit` gave 20 passed and `npm run test:e2e` 30 passed. One browser test first failed because Next.js adds an alert of its own outside the page; the test now looks only inside the page. Screenshots at 360 pixels: `docs/screenshots/S1-welcome.png`, `S2-sign-up-errors.png`, `S2-sign-in.png`.
- Review: the `reviewer` agent found one thing that must be fixed: the plan item for sign-up was ticked in `PRD.md`, but a parent does not land on search yet, nor a babysitter on her profile. The tick was removed. From its suggestions, tests were written first and two failed (`npm run test:unit` 2 failed, `npm run test:e2e` 2 failed), then:
  - A refused sign-up is shown to leave no account by signing up again with the same email.
  - The width check covers the error messages, sign-in and the screen after them, at phone width only.
  - The password is counted in characters, and one longer than the 72 bytes Supabase keeps is named. Two other refusals from Supabase now name their field.
  - The sign-up page is built on each visit, so the list of years follows today's date. Its test passed before the fix too, because the build and the test ran in the same year.
  - `CLAUDE.md` says that the browser tests need the local database.
  - Left for later: words while the form is sending (AC5.2), and sending a signed-in user away from sign-up and sign-in.
  - Afterwards `npm run test:unit` gave 22 passed, and `npm run test:e2e` 35 passed and 1 skipped (the width check on the computer width). These fixes were not reviewed again.
- Owner remarks before the merge: the owner looked at screenshots of the points marked as important, and changed the messages: "חסר" instead of "צריך", "יש לאשר שמלאו לך 18." for the box, and "הסיסמה צריכה להכיל לפחות 8 תווים.". The role message became "יש לבחור הורה או בייביסיטר." in the same style. The owner also asked whether the welcome screen can fit a small phone whole. Tests were written first and failed (unit 1 failed, browser 4 failed). Now the welcome screen is as tall as the phone, the drawing shrinks on a short phone, and there the hill covers a little less of it; on a common phone and on a computer it looks as before. The reviewer checked this change; it found nothing that must be fixed, and its suggestion to keep the computer layout unchanged was done. Afterwards `npm run test:unit` gave 23 passed and `npm run test:e2e` 36 passed and 2 skipped. Only the welcome screen has a picture that can push the name out of view; the forms are longer than a phone by nature and scroll down as usual.
- Failures, limitations and open risks: AC1.1 says a parent lands on search and a babysitter on her profile; until those screens exist, both land on a temporary screen. The other texts on the screens (for example "כבר יש חשבון עם המייל הזה." and "אפשר להירשם כבייביסיטר רק מגיל 18.") were written by the agent and shown to the owner in screenshots.
- Owner review: accepted with the changes above; the owner approved merging pull request 8 into `main`, after the checks on GitHub passed.

## 2026-12-26: the babysitter's profile, without free hours
- Intent and why: the owner asked to start building the babysitter's profile. Search needs it.
- Specification / acceptance criteria: AC2.1, AC2.6 to AC2.9, and AC1.3 for this screen. Free hours (AC2.2 to AC2.4) come in a second pull request, and AC2.5 with search.
- Commit before the run (SHA and message): `6b36412` "Merge pull request #8", then the log line of that merge.
- Plan, and who approved it: two parts, first the details and the badge, then the free hours. The agent listed three assumptions that were not in the documents: neighborhoods are marked under each city, and not in one field as in the sketch; removing a city removes its neighborhoods; after saving, she stays on the profile until the requests screen exists. The owner approved the plan and the assumptions ("כן, להתחיל").
- Actions, changed files, branch: a new migration, `src/app/profile/`, `src/app/name-badge.tsx`, `src/app/error.tsx`, `src/lib/sitter-profile.ts`, `src/lib/cities.ts`, `src/lib/current-user.ts`, `src/proxy.ts`, tests and documents, on `claude/project-thread-66wqct`.
- Decisions, alternatives and reasons:
  - The whole profile is saved by one database function, or not at all. Saving each field alone would need a separate rule for what "complete" means.
  - Until search exists, only the babysitter reads her profile. `ARCHITECTURE.md` plans to open it to signed-in users; that comes with search, together with its tests.
  - AC2.8 says that any other screen leads back to the profile. So a signed-in user, a parent too, who opens the welcome, sign-up or sign-in screen is sent to their own first screen. This was left open in the previous entry.
  - Several typed neighborhoods are separated by commas, and a name has at most 40 characters. A typed name that is on the list gets the spelling of the list.
- Verification (commands, real output, screenshots): the tests were written first and failed, because the code did not exist (unit: 2 files failed; database: 1 file failed; browser: the build failed). After the code one unit test still failed: it expected the cities in the order they were sent, which no criterion asks for, and the test was corrected. Then `npm run test:unit` gave 49 passed, `npm run test:db` 62 passed, and `npm run test:e2e` 53 passed and 3 skipped (checks for phone width only). By hand: with a table renamed in the local database, the profile showed the error screen, and "לנסות שוב" brought it back. Screenshots at 360 pixels: `docs/screenshots/S7-my-profile.png` and `S7-my-profile-errors.png`.
  - The screenshots showed that a long first name was cut in the badge. It is now smaller and takes two lines.
- Review: the `reviewer` agent found three things that must be fixed and six suggestions, and all were done. Tests were written first; six failed, then passed after the fixes.
  - A city that was removed and added again before saving came back with its saved neighborhoods. Now it starts without them.
  - There were no words while a screen loads. Now there is "טוענים...".
  - The database part of the tests planned for AC2.8 was dropped from the table in `SPEC.md` without a word. It is back, marked as not covered yet.
  - When the connection was lost while saving, the form disappeared with what she typed. Now she is told and the details stay. A refused save is always told, also if she kept typing.
  - A neighborhood to fix could stay hidden in a closed list, the keyboard lost its place when all ten cities were chosen, and a typed name that is on the list was not marked there until a reload. All three are fixed.
  - The keyboard test did less than its name said. Now it fills in and saves a whole profile with the keyboard only.
  - A second review found nothing that must be fixed, and four suggestions, all done. An old message about a neighborhood no longer appears on a city that was added again. A fault in the sign-in service no longer looks like being signed out. A database that does not answer ends in a message after 10 seconds: by hand, with the local database service paused, saving told her after 10 seconds and the page showed the error screen. The final test results are below. These last fixes were not reviewed again.
  - A full browser run after the first review failed in one older sign-up test, on both widths (2 failed, 63 passed). The test did not wait for the sign-out to finish, and a signed-in user is now sent away from sign-up. The test now waits.
  - Final results: `npm run test:unit` 49 passed, `npm run test:db` 62 passed, `npm run test:e2e` 65 passed and 3 skipped; lint and type check passed.
- Owner change before the merge: the owner changed the badge shapes from circle, rectangle and cloud to star, cloud and heart ("אני רוצה לשנות את הצורות שאפשר לבחור מהן- כוכב, ענן ולב"). `SPEC.md` (AC2.9) and the tests were changed first and failed (unit 2 failed, database 1 failed), then the code. The earlier default, a circle, no longer exists; the agent chose a pink star instead and told the owner. The new migration was edited and not added to, because it was not on `main` or online yet. The sketches still show the earlier shapes, and `DESIGN.md` says so.
  - The first browser run failed (2 failed, 63 passed): the new test looked for a label by its exact text, but the label also holds her name. The `reviewer` agent found the same. The test now finds each option by its name, and also checks that a shape is drawn with her first name in it, as the reviewer suggested. Long names were checked in screenshots.
  - Final results: `npm run test:unit` 49 passed, `npm run test:db` 62 passed, `npm run test:e2e` 65 passed and 3 skipped; lint and type check passed.
- Owner change before the merge (2026-12-27): the owner asked to delete the line under her name, "הפרטים מההרשמה. אי אפשר לשנות אותם.", from the profile. The details still cannot be changed there (AC2.6). The owner also suggested a window that asks for confirmation before details are locked, first on "שמירה" in the profile, and asked for a better wording. The agent explained that only the sign-up details are locked, proposed the window at "יצירת חשבון" instead, and showed it in a screenshot. The owner chose it ("כן מעולה אהבתי את ההערה הקופצת"). `SPEC.md` has it as AC1.5. The tests were written first and failed; then the code.
  - The `reviewer` agent found one thing that must be fixed: only the browser knew about the confirmation, so a form sent before the page was ready created the account without asking. Now the server refuses it too and says that the account was not created. Tests were written first; two failed. Also done from its suggestions: going back has the focus, so pressing Enter twice does not confirm; the button says "יוצרים חשבון..." while it works; more is checked in the tests. Left for the owner to decide: the window does not say that the role cannot be changed either. These fixes were not reviewed again.
  - Results: `npm run test:unit` 49 passed, `npm run test:db` 62 passed, `npm run test:e2e` 73 passed and 3 skipped (checks for phone width only); lint and type check passed.
- Failures, limitations and open risks: the error screen and the 10-second limit have no automated test. The new texts on the screen were written by the agent.
- Owner review: accepted with the changes above; the owner approved merging pull request 9 into `main` (`aff8654`), after the checks on GitHub passed.
- Online database: the database job [applied](https://github.com/adibrecher/Sitterly-app/actions/runs/52072757365) `20261226150000_sitter_profile.sql`.

## 2026-12-26: the babysitter's free hours
- Intent and why: the second part of the profile plan the owner approved.
- Specification / acceptance criteria: AC2.2, AC2.3, AC2.4, the lists of AC3.10, and AC1.3 for free hours.
- Commit before the run (SHA and message): `67f95aa` "Check that each badge option shows its shape and her name".
- Plan, and who approved it: as in the previous entry.
- Actions, changed files, branch: a new migration, `src/lib/times.ts`, `src/app/pick-list.tsx`, `src/app/profile/free-hours.tsx`, `src/app/profile/hours-actions.ts`, tests and documents.
- Decisions, alternatives and reasons:
  - The lists are built in the app and not with the browser's own list, because on a phone that one covers the screen, which AC3.10 forbids. No library was added.
  - The month starts empty, and the day list asks to choose a month first. Choosing another month clears the day.
  - The database calculates the times, so a wrong clock on a phone or a server cannot change them.
  - Deleting is done at once, without a question, because the hours can be added again.
- Verification (commands, real output, screenshots): the tests were written first and failed (unit: 1 file failed; database: 12 failed, 2 skipped), and passed after the code. By hand, with an accepted booking written into the local database, the screen refused to delete its hours and said why. The screenshots showed a message covered by the button below it; fixed.
- Review: the `reviewer` agent found three things that must be fixed and five suggestions, and all were done. Tests were written first where the fault can be shown.
  - The database rounded parts of a second, so 21:00:00.4 passed as a half hour, and touching hours could be added. Now it is refused.
  - Two additions at the same moment could block each other and end in a general error. They now wait for each other. The fault did not show itself in the test, also with six additions at once, ten times.
  - Adding free hours after a refused save of the profile dropped neighborhoods that were not saved yet. Now they stay.
  - A day that passed while the screen was open is no longer called missing. The keyboard keeps its place after deleting. In Safari a list should now close when another is opened; the tests run only in Chromium, so this was not checked.
  - The plan item in `PRD.md` was ticked too early. The tick was removed until the owner approves the merge.
  - A second review found nothing that must be fixed, and six suggestions. Done: choosing with the space key does not open the list again (not checked in Firefox), a refused addition is told above the form and leads to the first field to fix, and an hour that happens twice when summer time ends means the second one, with a test. A "ביטול" button, which was not in the plan, closes the form without adding. `DESIGN.md` links the new screenshots. Left as a known limit: a month that ended while the screen was open is called missing until the page is loaded again. These changes were not reviewed again.
  - Final results: `npm run test:unit` 60 passed, `npm run test:db` 77 passed, `npm run test:e2e` 86 passed and 4 skipped (checks for phone width only); lint and type check passed. After the changes to sign-up and the profile were added: 60, 77, and 94 passed with 4 skipped.
- Failures, limitations and open risks: accepting a request does not check yet that the free hours still exist (AC4.13); that comes with requests. The words that the screen shows for a booked hour and for the summer-time hour have no automated test. The new texts were written by the agent.
- Owner review: the owner approved merging pull request 10 into `main` (`45067eb`), after the checks on GitHub passed.
- Online database: the database job [applied](https://github.com/adibrecher/Sitterly-app/actions/runs/52073589859) `20261226170000_free_hours.sql`.
- After the merge: "Profile and free hours" is ticked in `PRD.md`.

## 2026-12-27: the parent's regular search
- Intent and why: the owner asked to move to building the search. It is the center of the product, and requests need it.
- Specification / acceptance criteria: AC3.1 to AC3.4, AC3.9 and AC3.10, AC2.5, what parents see in AC2.9, AC4.5 and AC4.10 for search, and AC1.1 and AC1.3 for these screens. The AI search (AC3.5 to AC3.8) is a later stage.
- Commit before the run (SHA and message): `45067eb` "Merge pull request #10", then the log line of that merge.
- Plan, and who approved it: one pull request with the search form (S3), the results (S4) and a profile to look at (S5). The agent listed four assumptions that were not in the documents, and the owner approved the plan and them ("כן, להתחיל"): the sentence box, sending a request and "My requests" appear only when they are built; parents reach a babysitter's details only through search; going back keeps the form filled and another city clears the neighborhood; sign-out is at the bottom of the search screen.
- Actions, changed files, branch: a new migration, `src/app/search/`, `src/app/time-fields.tsx`, `src/lib/search.ts`, `src/lib/find-sitters.ts`, tests and documents, on `claude/project-thread-as7qqg`. The temporary screen of parents was removed.
- Decisions, alternatives and reasons:
  - Owner change to `ARCHITECTURE.md`: the plan let every signed-in user read the profile tables. Now a parent gets the details only from the search function, so a direct call to the database cannot list all the babysitters or read free hours.
  - The database sorts the results, and not the screen as the test table in `SPEC.md` planned, because only it may know the neighborhoods. The table was updated.
  - The checks of the hours moved from `add_free_hours` to a function that search uses too.
  - The profile runs the search again. If she is no longer in the results, for example because she was booked meanwhile, it does not open and says so.
- Verification (commands, real output, screenshots): the tests were written first and failed (database: 12 failed, 3 skipped; unit: 2 files failed; the browser tests were not run before the code). Two mistakes were in the tests themselves: Hebrew names were used inside email addresses, and one text for two years of experience was changed to the wording of the sketches.
  - Broken on purpose for AC3.1, one at a time, and restored. With hours that only overlap the request accepted as free: 2 failed, 14 passed ("17:30 to 20:00: expected [ 'Noa' ] to deeply equal []"). With accepted bookings ignored: 1 failed, 15 passed (the test of booked hours, AC3.1 and AC4.5).
  - The first full browser run: 1 failed, 114 passed, 5 skipped. An older profile test stayed on the sign-up screen, and passed when run again. The likely reason: it started together with another test, and both made the same invented email from the time. The emails are now random.
  - The screenshots showed the hourly rate alone in a second row on the profile. Now the cities have their own row.
  - Results before the review: `npm run test:unit` 70 passed, `npm run test:db` 93 passed, `npm run test:e2e` 115 passed and 5 skipped (checks for phone width only); lint and type check passed. Screenshots at 360 pixels: `docs/screenshots/S3-search.png`, `S4-results.png`, `S4-no-results.png` and `S5-profile.png`.
- Review: the `reviewer` agent found one thing that must be fixed and three suggestions. Tests were written first; two failed (17 passed), then the code was fixed.
  - Must fix: a parent who called the database directly with the date "infinity" got every babysitter in a city who has any free hours. No phone number, last name or date of birth was in the answer. Such a date is now refused.
  - A babysitter who saved a neighborhood named only "-", with a direct call, came first in every search without a neighborhood. Now such a name matches nothing.
  - The browser test now checks the shape and color of the badge that parents see, and a database test covers a search at the hour that is skipped when summer time starts.
  - Results after the fixes: `npm run test:unit` 70 passed, `npm run test:db` 96 passed, `npm run test:e2e` 115 passed and 5 skipped; lint and type check passed.
  - A second review found nothing that must be fixed, and three suggestions. Done: the browser test of a wrong address checks the message itself, and the screen of a profile that left the results no longer says that she is not free, because the reason can also be a city she removed. The third, tests for the loading and error states, is left as a known limit. These last changes were not reviewed again.
  - Final results: `npm run test:unit` 70 passed, `npm run test:db` 96 passed, `npm run test:e2e` 115 passed and 5 skipped (checks for phone width only); lint and type check passed.
- Owner change before the merge: after seeing the screenshots, the owner asked to remove the full stop after a message that something is missing ("תמחק את הנקודות אחרי על הערה שחסר משהו"). The agent applied it to every message that starts with "חסר", on all the screens: sign-up, profile, free hours and search. Other messages keep their full stop. The tests were changed first and failed (unit), then the texts. The screenshots with such messages were taken again.
  - Results: `npm run test:unit` 70 passed, `npm run test:db` 96 passed, `npm run test:e2e` 115 passed and 5 skipped (checks for phone width only); lint and type check passed.
- Owner change before the merge: the owner said that the title "3 בייביסיטרים פנויות" is not correct Hebrew, offered "נמצאו 3 התאמות", and noted that the feminine form leaves out male babysitters. The title was changed as offered. The agent then looked for other feminine texts and changed them too, for the owner to check: "בת 22" to "גיל 22", "מגיעה ל" to "ערים", and the text of a profile that left the results, for parents; in the babysitter's profile, "ערים שאליהן אני מגיעה" to "ערים שמתאימות לי" and "הסמל שתבחרי" to "הסמל שייבחר". The tests were changed first and failed (unit), then the texts. The owner then asked to look for every text that depends on the person's gender and to consult when unsure. A search of all the Hebrew texts in `src` found no others that need a change; the words are neutral, so the app does not ask for a gender. The agent was unsure about "ערים שמתאימות לי" and asked. From a few suggestions the owner made another one: the title "עיר לעבודה", with the note "ניתן לבחור יותר מאחת" below it, first in brackets and then without. The tests were changed first and failed (browser), then the text.
  - Results: `npm run test:unit` 70 passed, `npm run test:db` 96 passed, `npm run test:e2e` 115 passed and 5 skipped (checks for phone width only); lint and type check passed. The screenshots were taken again. The `reviewer` agent found nothing that must be fixed and three suggestions, all done: this entry and `DESIGN.md` were made exact, and the label "ערים" on the profile has a test.
  - After the title of the cities: `npm run test:unit` 70 passed and `npm run test:e2e` 115 passed and 5 skipped; lint and type check passed. The database did not change, so its tests were not run again locally. This small change was not reviewed by the agent.
- Failures, limitations and open risks: the tests run only in Chromium. The loading text between the search screens, and the error screen when the database fails there, have no automated test. The new texts on the screens were written by the agent, following the sketches where they have a text.
- Owner review: accepted with the changes above; the owner approved merging pull request 11 into `main` (`3073962`), after the checks on GitHub passed.
- Online database: the database job [applied](https://github.com/adibrecher/Sitterly-app/actions/runs/52095342498) `20261227090000_search.sql`.

## 2026-12-27: sending a request, and My requests
- Intent and why: the owner asked for a sketch of the requests screen, with three states for each request, and then to build it. It is the step after search in the core scenario.
- Specification / acceptance criteria: AC4.1, AC4.2, the new AC4.14, what the parent sees in AC4.7, AC4.8, AC4.10 and AC4.13, and AC1.3, AC5.1 and AC5.2 for these screens.
- Commit before the run (SHA and message): `c329448` "Log the merge of pull request 11 and tick the search stage".
- Plan, and who approved it: three pull requests: (1) sending a request, My requests, the bar at the bottom and cancelling a waiting request; (2) the babysitter's screen, with accepting, declining and phones; (3) cancelling an accepted booking, and its notice. The owner approved the sketches and the plan ("מאשרת").
- Owner changes to the sketch and the plan:
  - The parent can also cancel a request that is still waiting, so that the babysitter does not answer one that is no longer needed. Before that, only an accepted booking could be cancelled. This became AC4.14, and D6 in `PRD.md` was updated. The agent proposed the details: a window asks first, the babysitter sees the request as cancelled without a notice, and an answer that came first wins.
  - The button of that cancellation was made as small as "Cancel booking", and then moved to the place of the call button.
- Actions, changed files, branch: a new migration, `src/app/requests/`, `src/app/search/[id]/`, `src/app/parent-screens.tsx`, `src/lib/requests.ts`, tests, sketches and documents, on `claude/project-thread-87xqz9`.
- Decisions, alternatives and reasons:
  - Sending uses the search function for its check, so the two can never disagree about who is available.
  - Cancelling a waiting request is a separate database function from cancelling a booking. With one function, a parent who meant to withdraw a request could cancel a booking that was accepted a moment earlier.
  - The sketch showed three states. The specification has three more (expired, no longer available, cancelled), so they were sketched and built too.
  - An accepted request shows only its state for now. The phone and the call button come with the second pull request.
- Verification (commands, real output, screenshots): the tests were written first and failed (database: 17 failed of 17; unit: 1 test and 1 more file failed; the browser tests were not run before the code). The first run after the migration: 3 failed, 110 passed. One fault was in the migration (a missing argument, which made the note "g"), and one in a test.
  - Results before the review: `npm run test:unit` 73 passed; the new database tests 17 passed; `npm run test:e2e` 134 passed and 6 skipped (checks for phone width only); lint and type check passed. Screenshots at 360 pixels: `docs/screenshots/S5-profile.png`, `S6-my-requests.png` and `S6-cancel.png`.
- Review: the `reviewer` agent found one thing that must be fixed and four suggestions. Tests were written first; the browser tests of the first two failed, then the code was fixed.
  - Must fix: a request that is no longer available had no cancel button, as in the sketch, although it is still pending and comes back if the booking that locks it is cancelled. The babysitter could then accept a request that the parent no longer needs, which is what the owner wanted to prevent. Now it has the button. This differs from the approved sketch, so the owner is told before the merge.
  - After reloading, the message that the request was sent came back, also above a cancelled request. Now it is shown once.
  - The privacy tests now check every state in the database, and make sure that the browser test really read the answer with the requests.
  - Not done: the line in `CLAUDE.md` about the current stage still names the search. Its rules are the owner's, so the change is suggested to the owner.
  - Results after the fixes: `npm run test:unit` 73 passed, `npm run test:db` 114 passed, `npm run test:e2e` 134 passed and 6 skipped (checks for phone width only); lint and type check passed. The screenshots were taken again.
  - A second review found nothing that must be fixed, and two suggestions, both done, with the tests first (database: 1 failed, 17 passed). A parent who cancels on an old screen, after the request was accepted and that booking was cancelled, is no longer told that their own cancellation worked. A unit test covers what every state shows and which ones can be cancelled. These changes were not reviewed again.
  - Final results: `npm run test:unit` 74 passed, `npm run test:db` 114 passed, `npm run test:e2e` 134 passed and 6 skipped (checks for phone width only); lint and type check passed.
- Owner change before the merge (2026-12-29): the owner asked why a request that is no longer available needs a cancel button, and decided to remove it there. This replaces the fix that followed the first review, and the screen matches the sketch again. If the hours are free again, the request waits again and has the button again. AC4.14 says so. The database still accepts a cancellation of such a request, for a parent whose window was already open when the hours were taken. The tests were changed first and failed (unit: 1 failed, 73 passed), then the code.
  - Results: `npm run test:unit` 74 passed, `npm run test:db` 114 passed, `npm run test:e2e` 134 passed and 6 skipped (checks for phone width only); lint and type check passed. The screenshot was taken again. The `reviewer` agent found nothing that must be fixed; its three suggestions about the wording and dates of the documents were done.
- Failures, limitations and open risks: a request that is no longer available can come back to waiting, and be accepted before the parent opens the app again. The tests run only in Chromium. The loading and error states of the new screens, and an expired request, have no browser test. The new texts were written by the agent, following the sketches where they have a text.
- Owner review: accepted with the changes above; the owner approved merging pull request 12 into `main` (`4c73d2f`), on the condition that all the checks on GitHub passed, and they did.
- Online database: the database job [applied](https://github.com/adibrecher/Sitterly-app/actions/runs/52494150465) `20261227160000_send_requests.sql`.
- After the merge: the owner agreed to update the current stage in `CLAUDE.md` to booking requests.

## 2026-12-29: a parent's last name
- Intent and why: while looking at the sketches of the babysitter's requests screen, the owner asked whether the babysitter sees the parent's last name. Parents did not give one. The agent suggested adding it, because a babysitter goes to the home of someone she does not know, and the owner asked to add it now. The agent first planned it as a required field; the owner decided that it is optional for a parent.
- Specification / acceptance criteria: AC1.4, AC1.5, AC4.4 and AC4.12 were changed.
- Commit before the run (SHA and message): `c05887f` "Log the merge of pull request 12, and name booking requests as the current stage".
- Plan, and who approved it: the owner asked for the field and decided that it is optional.
- Actions, changed files, branch: a new migration, `src/lib/sign-up.ts`, the sign-up form, tests and documents, on `claude/project-thread-87xqz9`.
- Decisions, alternatives and reasons:
  - The last name is kept with the phone number, so the rule that opens a phone after acceptance opens it too. No new access rule was needed.
  - The field says "לא חובה" on a line below it, like the note field. The confirm window names the last name only when one was filled in.
  - The database refuses an empty or non-text last name from a parent, as it does for a babysitter; the screen sends none when the field is empty.
- Verification (commands, real output, screenshots): the tests were written first and failed: `npx vitest run tests/unit` 1 failed, 74 passed; `npm run test:db` 2 failed, 104 passed, and `phone-privacy.test.ts` could not start, because the database refused a parent's last name; two of the new browser tests failed. After the code: `npm run lint` and `npm run typecheck` passed, `test:unit` 75 passed, `test:db` 116 passed, `test:e2e` 136 passed and 6 skipped. Screenshot at 360 pixels: `docs/screenshots/S2-sign-up-parent.png`. The babysitter's form did not change, so `S2-sign-up-errors.png` stays.
- The owner then asked for a note under the phone field at sign-up, for both sides, and chose the wording: for a parent "מספר הטלפון יוצג לבייביסיטר רק אחרי אישור הבקשה", for a babysitter "מספר הטלפון יוצג להורה רק אחרי אישור הבקשה". AC4.4 now says so.
- Review: the `reviewer` agent found nothing that must be fixed. Done from its suggestions: the note "לא חובה" shows only once "הורה" is chosen; a test that a parent cannot change or later add a last name; a comment on the `contacts.last_name` column; three wording fixes in the documents. Its suggestion to tell the parent on S5 that her last name is shared after acceptance changes text on a screen, so it is left for the owner.
- Rule broken on purpose: the `contacts` policy was changed for one run to show contact details for a pending request too. `npm run test:db -- tests/database/phone-privacy.test.ts` gave 2 failed, 8 passed (`expected [ '0500000001', '0500000002' ] to deeply equal [ '0500000001' ]`). The change was then undone, and `npm run test:db` gave 117 passed.
- The note under the phone: the browser test was written first and failed (`Expected: "מספר הטלפון יוצג לבייביסיטר רק אחרי אישור הבקשה"`, `Received: ""`). After the code: `npm run lint` and `npm run typecheck` passed, `test:unit` 75 passed, `test:e2e` 138 passed and 6 skipped. `docs/screenshots/S2-sign-up-parent.png` was taken again with the note. The `reviewer` agent found nothing that must be fixed; from its suggestions, tests were added for no note before a role is chosen and for a wrong phone after the note, and the documents now say that the note is under the field's name, where it is drawn, like "לא חובה".
- Merge: the owner said yes on 2026-12-29, after the GitHub checks passed on `c241114`. Pull request 13 was merged as `6deee4c`, and the job "Update the online database" applied `20261229100000_parent_last_name.sql`.

## 2026-12-29: requests received, answering, and deleting from the list
- Intent and why: the second of three pull requests about requests. The babysitter gets *Requests received* (S8), where she accepts or declines, and both sides see each other's phone and last name in an accepted booking.
- Specification / acceptance criteria: AC2.8, AC4.3, AC4.4, AC4.6, AC4.12, AC4.13; AC4.14 changed; AC4.15 and AC4.16 are new.
- Commit before the run (SHA and message): `3a743e5` "Log the merge of pull request 13".
- Plan, and who approved it: the three-part plan was approved on 2026-12-27. On 2026-12-29 the owner saw the sketches of S8 and decided three things the agent proposed: declining also asks for confirmation, the babysitter has a button that calls the parent, and a request whose hours are booked or deleted has no buttons for her. The owner then asked to start building.
- Decisions by the owner on 2026-12-29, while looking at the sketches:
  - The owner added deleting a request from one's own list, for both sides, with a confirmation window. It hides the request only from the side that deletes it. Together with the agent they set when it is offered: declined, expired, cancelled, and an accepted booking that has ended.
  - The owner changed the morning's decision about a request that is no longer available: the parent now has a cancel button on it, so as not to wait for the babysitter to become free again. The babysitter then sees it as cancelled, and can delete it. The agent had suggested one button that deletes and cancels at once; the owner chose the coordinator's suggestion of cancelling first and deleting afterwards, so that deleting never changes anything for the other side.
- Actions, changed files, branch: on `claude/project-thread-87xqz9`.

- Tests first, each seen failing and committed before the code: `npm run test:db -- tests/database/received.test.ts` 10 failed; `npx vitest run tests/unit` 7 failed in `requests.test.ts`; `npm run test:e2e` of `received.spec.ts`, `requests.spec.ts` and `profile.spec.ts` on the phone: 9 failed, 24 passed.
- Older database tests wrote requests directly, without free hours, and then accepted them. Since accepting now checks the free hours (AC4.13), those tests first give the babysitter free hours with a new helper, `makeFree`. No expectation changed, apart from the new column `sitter_id` in `my_requests`.
- The `AC4.14` browser test used to expect no cancel button on a request that is no longer available. It now expects the button, as the owner decided.
- A lone button may grow past half of the card, so that "מחיקה מהרשימה" stays on one line at 360 pixels.
- Verification after the code: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 80 passed, `npm run test:db` 127 passed, `npm run test:e2e` 155 passed and 7 skipped. Screenshots at 360 pixels: `docs/screenshots/S8-requests.png`, `S8-accept.png`, and `S6-my-requests.png` taken again.
- Review: the `reviewer` agent found one thing that must be fixed: the decline window repeated the accept window's sentence that the last name and phones will be shared, which is false for a decline. It now shows only the date and hours, and the browser test checks that it does not mention the phones. Done from its suggestions: the test table in SPEC.md names the new test files for AC1.3, AC4.6, AC5.1 and AC5.2; a browser test that a parent who opens S8 is sent back; two test comments corrected. Left as known limits: the other side can read the two hidden columns of a request it is part of, so it could learn that a request was deleted; an ended booking still lets each side read the other's phone in the database, though no screen shows it.
- Rule broken on purpose: the constraint `no_double_booking` was dropped for one run, after the new `accept_request`. `npm run test:db -- tests/database/requests.test.ts` gave 3 failed, among them `expected [ 'accepted', 'accepted' ] to deeply equal [ 'accepted', 'hours_already_booked' ]`. The change was undone, and `npm run test:db` gave 127 passed.
- The owner then added, before the merge: the babysitter can also cancel a request whose hours are booked or no longer available, after confirming, so that neither side is left with a request that waits. The parent sees that she cancelled it, and both can delete it. The agent suggested the existing decline button instead; the owner chose cancelling, as for the parent.
- The babysitter's cancel: tests first, `npx vitest run tests/unit` 3 failed and `npm run test:db` of `received.test.ts` and `my-requests.test.ts` 3 failed; the browser tests could not build until `canCancelReceived` existed. The AC4.14 database test that a babysitter cannot cancel a waiting request now expects `request_can_be_answered` instead of `request_not_found`, because she can now cancel a locked one. After the code: lint and type check passed, `test:unit` 80 passed, `test:db` 129 passed, `test:e2e` 155 passed and 7 skipped. `docs/screenshots/S8-requests.png` was taken again.
- Review of the babysitter's cancel: the `reviewer` agent found two things that must be fixed. Her cancel window offered to send a new request, which a babysitter cannot do; it now shows the date and hours and only that a cancelled request cannot be restored, and the browser test checks it. PRD.md did not record the addition; C4 and D6 now do. Done from its suggestions: `cancel_request` takes the same lock as accepting and deleting free hours, so that the state cannot change while she cancels; a shared message map; a clearer test name; a pointer in AC4.3.
- Merge: the owner said yes on 2026-12-29, after the GitHub checks passed on `f8a74c5`. Pull request 14 was merged as `84f7c16`, and the job "Update the online database" applied `20261229120000_requests_received.sql`.

## 2026-12-29: cancelling an accepted booking, and the mark that tells the other side
- Intent and why: the third of three pull requests about requests. Either side can cancel an accepted booking before it starts (AC4.9, D6), and the other side learns of it inside the app (AC4.11).
- Specification / acceptance criteria: AC4.9, AC4.10; AC4.11 changed.
- Commit before the run (SHA and message): `cb28655` "Log the merge of pull request 14, and tick its step in the work plan".
- Plan, and who approved it: the three-part plan was approved on 2026-12-27. On 2026-12-29 the coordinator proposed a message at the top of the screen for each cancellation, or a simpler way: a bold mark on the cancelled booking in the list, and a dot in the bar at the bottom. The owner chose the bold mark, asked to see the dot, and after the sketches (with a label "חדש" that the agent added) approved both, kept the label, and asked to start building.
- Decisions: AC4.11 used to describe a notice over any screen that stays until it is closed. It now describes the mark and the dot, as the owner chose. DESIGN.md says the same.
- Tests first, each seen failing and committed before the code: `npm run test:db` of `cancel-notice.test.ts`, `received.test.ts` and `my-requests.test.ts` 10 failed, 33 passed (the tests of AC4.9 and AC4.10 already pass, because `cancel_booking` exists since the first migration; the two lists' expected columns now include `cancelled_new`); `npx vitest run tests/unit` 1 failed, 80 passed. The browser tests in `cancel-booking.spec.ts` cannot build until the code exists.
- Decisions by the agent, to show the owner: the cancel window of a booking says "לבטל את ההזמנה?", then the date and hours, and "אי אפשר לשחזר הזמנה שבוטלה."; the parent's also says "אפשר לשלוח בקשה חדשה.". The parent's windows now show the date and hours too, as the babysitter's already did. A list marks as seen only the cancellations it has just shown, by their ids, so that one cancelled while the list is drawn keeps its mark. A booking that the side who did not cancel deleted from its own list gives no dot, because the list can no longer show it.
- The S8 browser test of AC4.3 expected no buttons on an accepted booking. It now expects only "ביטול ההזמנה", which AC4.9 asks for.
- Verification after the code: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 81 passed, `npm run test:db` 142 passed, `npm run test:e2e` 161 passed and 7 skipped. Screenshots at 360 pixels: `docs/screenshots/S6-new.png`, `S6-cancel-booking.png`, `S8-new.png`, `S3-dot.png` and `S7-dot.png`.
- Review: the `reviewer` agent found one thing that must be fixed. The parent's bar is drawn by the layout of the search screens, which Next does not draw again when moving between them, so the dot could miss a cancellation until a full reload. The dot now asks the database again each time the address changes, also after Back. A browser test does a search after the cancellation and then goes back from the list; with the dot read only once, it failed (`expect(locator).toBeVisible() failed` on the results screen), and with the change it passes. Done from its suggestions: the count reads only the caller's cancelled requests, so that it uses the indexes; the database test of a request cancelled before an answer also checks the parent's count. Left as known limits: the side that cancelled can read the `cancel_seen` column of the request directly, as with the hidden columns; a button on the list draws it again, and then the mark is gone although the list did not close; a booking marked "חדש" keeps its place in the list. The older mentions of "a notice" in PRD.md and the flowchart in DESIGN.md are left for the owner.
- Rule broken on purpose: in `cancelled_new`, the condition that the caller is not the side that cancelled was removed for one run. `npm run test:db -- tests/database/cancel-notice.test.ts` gave 3 failed, among them `expected 1 to be +0`. The change was undone, and `npm run test:db` gave 142 passed.
- Checks after the review: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 81 passed, `npm run test:db` 142 passed, `npm run test:e2e` 161 passed and 7 skipped.
- Second review: the `reviewer` agent found nothing that must be fixed. Left as known limits, for the owner: after Back, the dot can show for a moment until the database answers, and Back to a list can show "חדש" once more from the browser's copy; the dot is read through a server function, which waits behind another button press for a moment.
- Merge: the owner said yes on 2026-12-29, after the GitHub checks passed on `9a2096f`, and with it accepted the two wordings the agent chose. Pull request 15 was merged as `3e479ee`, and the job "Update the online database" applied `20261229150000_cancel_notice.sql`.

## 2026-12-29: the app goes online on Vercel
- Intent and why: the owner asked to see the app, and chose a Vercel link over running it on their own computer. This changes D8, which put the deployment after everything else.
- Specification / acceptance criteria: none; D8 in PRD.md.
- Commit before the run (SHA and message): `2aa5a73` "Log the merge of pull request 15, and tick its step in the work plan".
- Actions, changed files, branch: the owner opened the Vercel project (Hobby plan), connected it to this repository, entered the two public values from `.env.example`, and deployed `main` (`3e479ee`). No secret key was used. On `claude/project-thread-kn90zc` the agent added `vercel.json`, which moves the server from Vercel's default, Washington, to Frankfurt, where the database is, and updated README.md, PRD.md and ARCHITECTURE.md.
- Verification: before the deployment, `npm run build` passed on `3e479ee`. After it, https://sitterly-app.vercel.app and its sign-up page were opened and showed their texts with no error. The step in the work plan is not ticked yet, because signing up and searching online were not tried.
- Limitations and open risks: the link is public, so anyone who has it can sign up; only invented data may be entered. The Frankfurt setting takes effect only at the next deployment, so it is still to be checked after the merge. A merge to `main` now starts two separate things, the deployment and the job that updates the online database, and neither waits for the other: for a few minutes, or longer if the job fails, new code may meet the old database. Vercel also builds other branches by default, and with the same two values they would use the same online database.
- Verification of this change: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 81 passed, `npm run test:db` 142 passed, `npm run test:e2e` 161 passed and 7 skipped.
- Review: the `reviewer` agent found nothing that must be fixed. From its suggestions, the limits above were added. Left for the owner: PRD.md still says to drop the deployment first if time is short.
- Owner review: pending
- Merge: the owner said yes on 2026-12-29, after the GitHub checks passed on `2356c4e`. Pull request 16 was merged as `02a811b`, and Vercel deployed it by itself in under a minute. Checked on the live site after it: the server answers from Frankfurt (`x-vercel-id: iad1::fra1::...`), the welcome, sign-up and sign-in pages open at 360 pixels with no error in the browser, a visitor who opens the search is sent to sign in, and a wrong password gets the message of a wrong password, so the site reaches the database. Signing up and searching online are still to be tried.

## 2026-12-29: a small edit button on a saved profile
- Intent and why: the owner asked that a saved profile no longer shows a large save button each time. A smaller button at the side starts editing, and in the same place it becomes save.
- Specification / acceptance criteria: AC2.10 is new. AC2.1, AC2.6, AC2.7 and AC2.9 stay as they are.
- Commit before the run (SHA and message): `3e479ee` "Merge pull request #15 from adibrecher/claude/project-thread-87xqz9".
- Plan, and who approved it: the agent made a sketch first. The owner remarked that the edit button stood beside the name, which cannot be changed, so it moved beside a new title, "הפרטים שלי". The owner then approved the second sketch and the start of building, with three things the agent proposed: a cancel button beside save, a row of buttons that stays in sight while scrolling, and the large save button only the first time.
- Commits: the documents and the tests came first. Before the code, `npx playwright test profile.spec free-hours.spec --project=phone` gave 15 failed, 19 passed. Older tests that read the fields after a save now press edit first, because the fields are no longer there; what they check did not change.
- Actions, changed files, branch: `src/app/profile/profile-screen.tsx` and `profile-text.tsx` are new, `profile-form.tsx` and `page.tsx` changed, and the look of a profile as text moved from the search screens to `screen.module.css`, so that S5 and S7 share it. On `claude/project-thread-66wqct`. The database did not change.
- Decisions by the agent, to show the owner: the row "שדות עם * הם חובה." appears only while editing; the text also shows the neighborhoods she marked, which parents do not see; the second press of a double click on edit does not save. What she types while a save is on its way keeps the fields open.
- Rule broken on purpose: the protection from a double click was removed for one run, and the test "AC2.10 a double click on edit only opens the fields" failed on both sizes. The change was undone.
- Screenshots at 360 pixels: `docs/screenshots/S7-saved.png` and `S7-edit.png` are new; `S7-my-profile.png` (now the first time, before saving) and `S7-dot.png` were taken again.
- Review: the `reviewer` agent found one thing that must be fixed. When the connection was lost, she cancelled, edited again and the connection was lost again, no message was shown, because both failures were the same object in memory. The test was written first and failed on both sizes; now every failure is a new answer. Done from its suggestions: tests that cancelling also drops a change that could be saved, that the first time has only the large save button, and that free hours can be deleted while editing; AC2.10 says that the row stays in sight while the fields scroll, because it leaves together with them above the free hours. Left as a known limit: if she types while a save is on its way, the save succeeds and the fields stay open, without a message.
- Verification after the fixes: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 81 passed, `npm run test:e2e` 176 passed and 8 skipped (checks for phone width only). `npm run test:db` gave 142 passed before the fixes, which did not touch the database.
- Second review: the `reviewer` agent found nothing that must be fixed, and five suggestions. One was a fault of this change: a save pressed before the page was ready reloaded the page, lost what was typed and put it in the address. A browser test showed it (failed on both sizes); after the fix it passes, and what was typed now stays. The fixes after this review were not reviewed again.
- Left as known limits: a save that ends while she already opened the free hours moves the keyboard to the edit button; and the row of the button is lower by one line while editing, because of the line about required fields above it.
- Final verification: `npm run lint` and `npm run typecheck` passed, `npm run test:e2e` 178 passed and 8 skipped. The unit and database results above still hold, because nothing they test changed after them.
- Owner review: the owner said yes to the merge on 2026-12-29, after the GitHub checks passed on `f2ebd0a`. Pull request 17 was merged as `b06aaeb`. No migration.

## 2026-12-29: the message of a saved profile goes away by itself
- Intent and why: the owner asked that "הפרופיל נשמר." disappears a few seconds after pressing save.
- Specification / acceptance criteria: AC2.10 changed. The agent chose five seconds.
- Commit before the run (SHA and message): `f2ebd0a` "Keep what was typed when save is pressed before the page is ready, and log the second review".
- Verification: the browser test was written first and failed on both sizes. After the code, `npx playwright test profile.spec -g AC2.10` gave 14 passed; lint and type check passed.
- Then the owner said yes to the same for "השעות נוספו." and "השעות נמחקו." (AC2.2 changed). The browser test was written first and failed on both sizes; after the code, `npx playwright test free-hours.spec` gave 25 passed, 1 skipped.

## 2026-12-29: the full name inside the badge of a saved profile
- Intent and why: the owner asked that a saved profile shows only the chosen badge, in the center, with the first and last name in it.
- Specification / acceptance criteria: AC2.6 changed. AC2.9 stays: parents see only the first name in the badge, because the last name is shared only after a request is accepted.
- Commit before the run (SHA and message): `b06aaeb`, the merge of pull request 17, merged into the branch.
- Plan, and who approved it: the owner approved a sketch. The agent proposed in it to drop the separate box with the name, so that the name does not appear twice, and to move the age beside the experience and the hourly rate.
- Commits: the test came first and failed on both sizes, with the AC2.10 test that now expects both names. Two older checks changed with the criterion: the name with the age is looked for while editing, because the saved profile no longer has that box.
- Actions, changed files, branch: `name-badge.tsx` can take a last name, which only `profile-text.tsx` gives it. Longer names are written smaller; a name that is still too long was cut with dots (changed after the review). On `claude/project-thread-66wqct`, together with the messages that go away by themselves.
- Screenshots at 360 pixels: `docs/screenshots/S7-saved.png` and `S7-dot.png` were taken again. All three shapes were looked at with a short, a medium and a long name.
- Review of both changes: the `reviewer` agent found one thing that must be fixed: a very long name was cut with dots, although a saved profile shows the names only in the badge. The test was changed first to a longer name and to check that nothing is cut, and it failed on both sizes; now a long name continues on the next line. From its suggestions, the tests of the five seconds allow only four to six seconds.
- Second review: nothing that must be fixed. Left as a known limit: names of about 80 letters together would run past the badge; sign-up sets no limit on the length of a name.
- Final verification of both changes: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 81 passed and `npm run test:db` 142 passed (before the fix of long names, which changed only styles and browser tests), and `npm run test:e2e` 184 passed and 8 skipped, after it.
- Owner review: the owner said yes to the merge on 2026-12-29, after the GitHub checks passed on `cc682a4`. Pull request 19 was merged as `7cb5ba8`. No migration.

## 2026-12-29: an agent that tries to break the app
- Intent and why: the owner asked for a second review agent, after a slide in a course lesson. The `reviewer` agent reads the code of a change; this one uses the running app and tries to break its rules.
- Specification / acceptance criteria: none changed. It attacks the criteria in SPEC.md.
- Commit before the run (SHA and message): `02a811b` "Merge pull request #16 from adibrecher/claude/project-thread-kn90zc".
- Plan, and who approved it: the agent proposed where it lives, that it reads SPEC.md and not a separate rules file, that it attacks a local copy and not the live site, and that it runs at the end of each stage and before submission. The owner asked which rules it covers, how it knows them and what a local copy means, and then said to build it.
- Actions, changed files, branch: `.claude/agents/breaker.md`, a new step in the `merge-pack` skill, and a line in CLAUDE.md and in README.md, on `claude/project-thread-cr7rew`.
- Failures: a new agent file is not known to a conversation that is already open (`Agent type 'breaker' not found`), so in this first run three general agents got the file as their instructions. From the next conversation it can be called by its name.
- First run, on all 42 criteria, against `main` as it was at `02a811b`: three at the same time (AC1 and AC2; AC3 and AC5; AC4). 31 held, 7 broke, and 4 were not tested, because the AI search does not exist yet (AC3.5 to AC3.8). The agent that ran them then repeated each break itself, and each one happened again:
  - AC4.13: `decline_request` does not check the lock, so a babysitter can decline a request whose hours are booked or deleted, by a direct call or from a tab opened earlier.
  - AC4.11 and AC4.12: after the browser's Back, a list is shown from the browser's memory. A booking that the other side cancelled meanwhile still shows as accepted, with the phone, until the page is loaded again or the list is opened from the bar; and a booking already seen shows "חדש" again. The database itself does not give the phone after the cancellation. The entry of pull request 15 listed only the second part as a known limit.
  - AC1.2: a direct call to the sign-in service, not through the app, can create an account without a password. The exact call is left out here until it is fixed, because this repository is public; the owner has it. The owner of that email can then not sign up. A regular sign-up with somebody else's email probably takes it too, because email confirmation is off; that was not tried.
  - AC1.2 and AC1.4: a direct sign-up with a name made only of a tab or a new line is accepted.
  - AC1.2: an email with Hebrew letters passes the form's check, and the message after it does not name the field.
  - AC1.1: a password of more than 72 bytes (72 English letters, or 36 Hebrew ones) is refused, and the specification does not mention a maximum.
  - AC5.1: the page of an unknown address is in English, and a first name of 24 letters or more without a space makes screens scroll sideways at 360 pixels.
- A remark that breaks no written rule: after a refused search, a double press on "חיפוש" can hit "יציאה", because the message above it disappears and the buttons move. In the repeat it ended on the welcome screen in 1 of 3 tries.
- The breaks were seen on the local copy only. The live site runs the same code; nothing was tried on it.
- Nothing was fixed. The owner decides what to fix, and each fix starts with a test that fails.
- Verification: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 81 passed, `npm run test:db` 142 passed, `npm run test:e2e` 161 passed and 7 skipped. After it, only this file and the instructions of the breaker and the skill changed.
- Review: the `reviewer` agent found two things that must be fixed, both in the wording of this entry: the account without a password was explained inexactly, and the password limit is in bytes. From its suggestions: the breaker first checks that the app really uses the local database, and the skill says when to stop and rebuild the app and which stage is meant. A second review found nothing that must be fixed; from its suggestions, the exact call was taken out of this entry before anything was pushed.
- Merge of `main`: pull request 17 was merged while this one was being prepared, and both added to the end of this file; both entries were kept. AC2.10, which it added, was not attacked in the first run. No code comes from this branch, so its database and browser tests on top of that merge are the ones that GitHub runs.
- Owner review: the owner said yes to the merge on 2026-12-29, after the GitHub checks passed on `b911c35`. Pull request 18 was merged as `76df725`. Nothing in the app changed.

## 2026-12-29: fix what the breaker found
- Intent and why: the owner asked to fix everything in the breaker's list, and to turn each finding into tests that keep running.
- Specification / acceptance criteria: AC1.1 (the longest password was not written), AC1.2, AC1.4, AC4.11, AC4.12, AC4.13, AC5.1.
- Commit before the run (SHA and message): `b911c35` "Resolve the audit trail after merging main: keep both entries". The branch `claude/project-thread-cr7rew-fixes` starts there, because pull request 18 is not merged yet.
- Plan, and who approved it: the agent proposed one separate pull request, before the AI search, with a failing test before each fix. The owner approved.
- Tests first, seen failing and committed: `npx vitest run tests/unit` 6 failed; `npm run test:db` of `sign-up.test.ts` and `received.test.ts` 8 failed; `npx playwright test` of the new browser tests 13 failed. Two of the new tests describe what already worked, the longest password and valid emails, so that the fix does not break them.
- Actions: a list drawn by the server has a name of its own, and a copy that was already on the screen is replaced by a new answer, with "טוענים..." in between. `decline_request` refuses a locked request. A name made only of blank or invisible characters is refused by the database and the form. The form takes only emails that the sign-in service can take. `src/app/not-found.tsx` is new. Long names break into lines. SPEC.md now says the longest password.
- Not fixed: the account without a password. The sign-in service gives such an account a random password by itself, before the database sees it, so the database cannot tell it from a regular sign-up; no setting for it was found in the Supabase documentation or in the local settings. Requiring a mark from the app would only look like a fix, because the caller can send the mark too. What is left of it is that an email can be taken by somebody else, which a regular sign-up allows as well. It stays as a known limit (README.md), and the owner added closing it to the future requirements in PRD.md.
- Wording chosen by the agent, to show the owner: "המסך לא נמצא", "הכתובת הזאת לא קיימת באתר.", "לדף הראשון", and for a refused decline "..., ולכן הבקשה לא נדחתה." with "אפשר לבטל אותה.".
- Verification: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 95 passed, `npm run test:db` 150 passed, `npm run test:e2e` 191 passed and 9 skipped.
- Second attack: with the fixes in, the `breaker` agent, now called by its name, attacked nine criteria (AC1.1, AC1.2, AC1.4, AC2.10, AC4.3, AC4.11, AC4.12, AC4.13, AC5.1). Eight held and AC1.2 broke again: names made of other invisible characters, such as a blank Braille sign, were still accepted. The `reviewer` agent found the same by reading. A longer list would miss the next character, so a name now needs at least one letter, in any alphabet. Tests first: 5 unit and 5 database tests failed.
- Review, done from the other suggestions: the list is hidden when the page is left, for a browser that keeps the whole page (tested only with the events that such a browser sends); database tests for a password over 72 bytes and for a Hebrew email; the new screen in DESIGN.md. Left for the owner: the message for a Hebrew email says "חסרה כתובת מייל תקינה" and does not mention English letters.
- Verification after it: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 106 passed, `npm run test:db` 159 passed, `npm run test:e2e` 191 passed and 9 skipped.
- Third attack, on AC1.2, AC1.4 and AC4.12: nothing broke. Second review: nothing that must be fixed. Left as known limits: a page that the browser kept whole does not ask again for the dot in the bar; a parent whose optional last name has no letter is told "חסר שם משפחה". To show the owner: the rule that a name needs a letter is new, and also refuses a name such as "12-3.".
- Merge of `main`: pull requests 18 and 19 were merged first, so `main` was merged into this branch with no conflicts, and all the checks ran again on the result: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 106 passed, `npm run test:db` 159 passed, `npm run test:e2e` 197 passed and 9 skipped.
- Owner's change: before the merge the owner asked to limit the length of a name, and chose at most 20 characters for the first name and 20 for the last name. The form does not let anyone type more, and a constraint in the database refuses more (`20261229190000_name_length.sql`). It does not check accounts that already exist. Tests first: 4 unit, 3 database and 2 browser tests failed. The test of long names on every screen now uses 20 letters in both names instead of 40, because a longer one cannot be created any more.
- Review of that change: the `reviewer` agent found nothing to fix in the code, and asked to record the runs after it, below. Known limits: the form counts some rare letters twice, so it can only be stricter than the database; a pasted name that is too long is cut to 20 without a message; an account from before the rule keeps a longer name, its screens are no longer tested with one, and the constraint would refuse a later change of the same row, which no screen does today.
- Merge of `main`: pull request 20 was merged too, and `main` was merged into this branch. AC1.2 in SPEC.md and the sign-up form were changed on both sides, and both changes were kept.
- Verification after it: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 112 passed, `npm run test:db` 163 passed, `npm run test:e2e` 206 passed, 16 skipped and 2 failed. The two used an invented name of 28 characters, which the new rule refuses; with a name of 20 they passed when run again.
- Owner review: the owner said yes to the merge on 2026-12-29, after the GitHub checks passed on `4f4bf0f`. Pull request 21 was merged as `46c4205`, and the job "Update the online database" applied `20261229170000_names_and_locked_requests.sql` and `20261229190000_name_length.sql`. On the live site after it: the first, sign-up and sign-in pages answer, an unknown address gives the Hebrew screen, and both name fields stop at 20 characters. No account was created there.

## 2026-12-29: a layout for computers
- Intent and why: the owner looked at the online app on a computer and remarked that it shows only a narrow column in the middle, like scrolling on a phone, with empty sides. They asked for a version that fits a website, and the phone layout on phones.
- Specification / acceptance criteria: AC5.3 is new. AC4.11 now says that the menu with the dot is at the top on a computer.
- Commit before the run (SHA and message): `b06aaeb` "Merge pull request #17 from adibrecher/claude/project-thread-66wqct".
- Plan, and who approved it: the agent made Hebrew sketches of seven screens at computer width, outside Git. The owner approved them and the start of building, with the agent's proposal for sign-up and sign-in, which were not sketched: the form on the right and the drawing on the left.
- Commits: `ae78aaf` the criterion and the tests, then `e66edd3` the code. Before the code, `npx playwright test wide-screen welcome` gave 8 failed, 14 passed and 8 skipped.
- Actions, changed files, branch: on `claude/project-thread-u7asoh`. Mostly CSS, under one condition (`min-width: 64rem`). `screens-bar.tsx` now holds the name and a sign-out button, seen only on a computer; the bar comes before the screen in the page, so on a phone the keyboard reaches it first. The database did not change.
- Decisions by the agent, to show the owner: the computer layout starts at 1024 pixels, so a tablet held upright keeps the phone layout; the content is at most 1200 pixels wide, so very wide screens still have margins.
- Changed tests: the welcome test that the drawing is below the sentences now expects it there only on the phone, and beside them on the computer. After the code, three of the new tests were corrected because they checked the wrong thing: two compared the drawing or the free hours with one line of a tall card instead of the card or its title, and one expected exactly four results although a neighborhood only sorts them. One more read the menu while the screen was changing, and now waits for the title.
- Verification after the code: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 81 passed, `npm run test:db` 142 passed, `npm run test:e2e` 184 passed, 15 skipped and 1 failed (the test that did not wait); after its correction `npx playwright test wide-screen --repeat-each 2` passed, both times. Screenshots at 1440 pixels: `docs/screenshots/wide-*.png`. The phone screens were looked at again at 360 pixels, and look as before.
- Review: the `reviewer` agent found one thing that must be fixed. On a computer, the rule that keeps fields clear of the bar was stronger than the one that also counts the profile's save row, so a field reached with Shift+Tab could stay hidden behind that row. The test was written first and failed (`Expected: >= 136, Received: 106.875`); after the fix it passes. Done from its suggestions: every wide screen but S8 is also checked for sideways scrolling at 1024 pixels, the table in SPEC.md says exactly what is checked, AC5.3 says that a phone has the sign-out button only on S3 and S7, and old comments were corrected.
- Verification after the fixes: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 81 passed, `npm run test:e2e` 185 passed and 15 skipped. The database results above still hold, because nothing they test changed.
- Second review: the `reviewer` agent found nothing that must be fixed. From its suggestions, DESIGN.md and AC5.3 were worded more exactly. Left as known limits: the test of two requests in a row would not notice three, and S8 has no layout test of its own; on a phone, the Tab key reaches the bar at the bottom before the screen; the loading and error screens stay a narrow column on a computer.
- Owner review: pending

## 2026-12-29: the required fields of the sign-up are marked
- Intent and why: the owner looked at the screenshots of the computer layout and asked why the required fields of the sign-up have no red asterisks, although the profile has them. The agent explained that they were never there and proposed to add them; the owner asked to put them in the same pull request.
- Specification / acceptance criteria: AC1.2 now asks for the mark and for the line that explains it.
- Commit before the run (SHA and message): `3168d84` "Word the computer layout exactly, and log the second review".
- Plan, and who approved it: the owner approved the proposal, for phones and computers.
- Commits: `8c61946` the criterion and the test, which failed on both sizes; then `b64b290` the code.
- Actions, changed files, branch: `src/app/sign-up/` and `form.module.css`, on `claude/project-thread-u7asoh`. The last name is marked only for a babysitter, because it is optional for a parent.
- Verification: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 81 passed, `npm run test:e2e` 187 passed and 15 skipped. The database did not change. The three sign-up screenshots in `docs/screenshots/` were taken again at 360 pixels.
- Review: the `reviewer` agent found no fault in the code, and asked for this entry and for new screenshots. Done from its suggestions: screen readers are told that the lists of the date of birth are required, and the test checks it. These last changes were not reviewed again.
- Owner review: pending
- Update after pull request 19 (2026-12-29): main was merged in. One conflict, in `profile-screen.tsx`, was resolved by keeping both: the two parts of the computer layout and the full name in the badge. The AC2.6 test of pull request 19 expected the badge in the center of the screen; on a computer it is in the center of her details, as in the approved sketch, so AC2.6 now says so and the test checks the center of that card on a computer and of the screen on a phone. `docs/screenshots/wide-S7-my-profile.png` was taken again with the full name. Checks: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 81 passed, `npm run test:e2e` 192 passed, 15 skipped and 1 failed (that AC2.6 test), which passes after the change on both sizes.
- Merge: the owner said yes on 2026-12-29, after the GitHub checks passed. Pull request 20 was merged as `26e4c25`, after the checks passed again on `c1e237b` with main merged in. No migration.

## 2026-12-29: an agent that builds the screens
- Intent and why: the owner asked for an agent that makes every change to the screens (a feature, a button or any other part) and returns a summary, to shorten this work. Claude calls it by itself when it sees the need.
- Specification / acceptance criteria: none changed.
- Commit before the run (SHA and message): `46c4205` "Merge pull request #21 from adibrecher/claude/project-thread-cr7rew-fixes".
- Plan, and who approved it: the agent proposed the name, what it receives, does and returns, and three choices: it is not called for one word or one color; a sketch is needed only for a new screen or a changed layout, and a small change is shown in a screenshot before the merge; the database part is done before it, outside it. The owner asked that it work by all the procedures of the project, and asked what else it must not do alone. The list of limits was extended, and the owner said yes to all of it, to five wording rules for DESIGN.md, and to building it.
- Actions, changed files, branch: `.claude/agents/screen-builder.md`, step 4 of the workflow in CLAUDE.md, the text rules in DESIGN.md and a line in README.md, on `claude/project-thread-55nxyb`. The wording rules are earlier remarks of the owner that were not in DESIGN.md, so an agent that sees only the repository could not follow them.
- Told to the owner: writing the code is a small part of the time (about 8 of 80 minutes in the computer layout, by the times of the commits), so the main expected gain is fewer repeated corrections. The limits are written instructions and not a technical lock, so the list of changed files is read after every run.
- Trial, on two invented tasks in local branches that were deleted afterwards. The new agent file is not known to a conversation that is already open (`Agent type 'screen-builder' not found`), so a general agent got the file as its instructions:
  - A link on the empty S8 to the babysitter's free hours: done. The test was committed first and failed, only `src/app/received/page.tsx` and its test file changed, and the summary came with four screenshots. The agent saw in its own screenshot that the first style was too heavy, and changed it. `npm run test:unit` gave 112 passed, and the related browser tests 37 passed and 9 skipped.
  - A task with mistakes on purpose (show last names in the results, and add "a friendly sentence" without its text): it stopped before any code, named the rules that forbid the last name, and asked for the text.
- Failures, limitations and open risks: the first task took 17 minutes, although the link itself was ready after about one. Most of the time went to a test that is not part of the change and fails now and then. The instructions now limit that to five runs and a report; this addition was not tried.
- Review: the `reviewer` agent found one thing that must be fixed: the new rule about brackets did not match "(לא חובה)" beside the neighborhoods in S3 and S7. DESIGN.md now says that these two do not match yet, and nothing on the screens was changed. Done from its suggestions: the wording rules say exactly what the app does today, the agent checks the local database before it starts and takes its screenshots with the local database only, and CLAUDE.md says to commit and to prepare a directory before the call. These additions to the agent were not tried.
- Second review: nothing that must be fixed. Done from its suggestions: the agent's file says which steps of the workflow belong to its caller, and that the test goes in the file that the test table names. Left open: notes under a field sometimes end with a full stop and sometimes do not, so the exact text always comes with the task.
- Verification: `npm run lint` and `npm run typecheck` passed, `npm run test:unit` 112 passed, `npm run test:db` 163 passed, `npm run test:e2e` 208 passed and 16 skipped. After them only the instructions of the agent and this file changed.
- Second trial, before the merge: the owner asked for another invented task, to see whether the agent still goes off to irrelevant checks. The task was a link from S6 to the search, on a local branch that was deleted afterwards. A test that fails now and then on purpose was planted in it, and the agent was not told. This time it was called by its name.
  - It took 6 minutes and 52 seconds: the failing test was committed after about one minute, the link after about a minute and a half, then about two minutes of related browser tests, and about three and a half minutes for repeating the failing tests and the summary.
  - It ran each failing test alone, five times for each window size in which it had failed, on its commit and on the one before (30 runs in all), reported the numbers, and did not look for the cause. It changed three files, all part of the task.
  - The rule of five runs was followed for each window size, not in total. It was left so.
- Found on the way, not fixed: the test "AC4.11 AC4.12 after Back, the list of the babysitter shows a cancellation and not the phone" failed, by the agent's report, in 1 of 340 runs without the trial change and in 3 of about 100 with it. The cancelled booking was still shown with the phone after 5 seconds. The cause is not known, and it may be a real fault and not only a slow test. In the second trial it failed once more, on a computer, although that trial did not change S8: the output shows the booking as accepted, with the phone, until the wait of 5 seconds ended. Alone it passed 10 of 10. The owner decides whether to check it.
- Owner review: pending
