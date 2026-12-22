---
name: merge-pack
description: Prepares the Merge-Readiness Pack, the evidence that a change is ready to merge. Use before opening a pull request, and again after changing one.
---

# Merge-Readiness Pack

Gather real evidence and write it as the pull request description. The owner reads it and decides. Never merge.

## Steps
1. **Scope.** Run `git fetch origin main`, `git status --short` and `git diff --stat origin/main...HEAD`. Commit anything that belongs to the change. List the acceptance criteria it touches.
2. **Checks.** Run every command in the "Commands" section of `CLAUDE.md`, except the AI evaluation, which runs only when the AI part changed. Keep the real output. If a command does not exist yet, write "does not exist yet". Never write that a check passed if it did not run.
3. **Screens.** If a screen changed, take a screenshot at phone width.
4. **Secrets.** Read the whole diff and look for passwords, keys, tokens, `.env` files and real personal data. Then run this; every line it prints needs an explanation:
   `git diff origin/main...HEAD | grep -nEi '^\+.*(api[_-]?key|secret|password|token|service_role|BEGIN .*PRIVATE KEY)'`
5. **Documents.** Check that `docs/AUDIT_TRAIL.md`, the test table in `docs/SPEC.md` and `README.md` match the change.
6. **Fresh reviewer.** Save the diff to a temporary file outside the repository. Run the `reviewer` agent with that path and the list of criteria, and nothing about your own reasoning. If the change touches no criterion, say so and list what it claims to do. Fix every **must fix** and commit the fixes, so the next diff includes them. Then repeat steps 2 to 6. After two failed attempts at the same fix, stop and ask the owner.
7. **Pull request.** Push the branch. Fill in the format below and open the pull request, or update the existing one. Then send the owner a short summary in Hebrew with the link, and wait for an explicit yes.

If a part is missing or failed, say so at the top of the description. Missing evidence means the change is not ready.

## Format
```
## What changed and why
(two or three sentences)

## 1. Matches the specification
| Criterion | Evidence (test name, screenshot or manual check) |
|---|---|

## 2. Checks
| Command | Result (real output, shortened) |
|---|---|
Rules broken on purpose, and the test that failed:

## 3. Clean code
- Lint and types:
- No secrets or real personal data (how it was checked):
- New libraries or services (owner approval needed):

## 4. Reviewer
- Findings and what was done about each:
- What the reviewer could not check:

## 5. Audit trail
- Entry:
- Commits: test first, then code

## Known limits and open risks
```
