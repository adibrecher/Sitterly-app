# Design: screens and flows

**Status:** APPROVED by the owner on 2026-12-22, last changed on 2026-12-29. Behavior is defined in [SPEC.md](SPEC.md).

## Principles
One main action per screen, plain Hebrew, large buttons, phone first. After every action, the screen says what happened and what comes next.

## Hebrew text on the screens
- The word for a babysitter is "בייביסיטר" on every screen, not "שמרטפית". Parents can write either word in the AI search.
- Each sentence is on its own line: after a full stop, the next sentence starts on a new line.
- Texts fit babysitters of any gender: "גיל 22" and not "בת 22", "נמצאו 3 התאמות" and not "3 בייביסיטרים פנויות" (after the owner's remark on 2026-12-27). The sketches still show the earlier wording.
- A message that starts with "חסר" (missing) has no full stop at the end, for example "חסר שם פרטי" (changed by the owner on 2026-12-27). Messages that are other full sentences keep theirs.
- A detail that was not filled in is worded "חסר ...", and not "צריך ...". A choice or a box to tick is worded "יש ל...", for example "יש לבחור הורה או בייביסיטר."
- An explanation of a field is on a line below its name, not in brackets. Not matching yet: "(לא חובה)" beside the neighborhoods in S3 and S7. It changes only when the owner asks for it.
- The line "הפרטים מההרשמה. אי אפשר לשנות אותם." was removed from S7 by the owner, and does not come back.
- When a wording is in doubt, ask the owner.

## Flow
Square boxes are screens, numbered as in the table below. Rounded boxes are results, not screens.

```mermaid
flowchart TD
  S1["<b>S1</b> Welcome"] --> S2["<b>S2</b> Sign up / sign in"]
  S2 -->|Parent| S3
  S2 -->|New babysitter| S7
  S2 -->|Babysitter with a full profile| S8
  subgraph P["Parent screens"]
    S3["<b>S3</b> Search<br/>MAIN SCREEN"]
    S4["<b>S4</b> Results"]
    S5["<b>S5</b> Babysitter profile"]
    S6["<b>S6</b> My requests"]
    S3 -->|"AI or parent fills in the form,<br/>parent presses search"| S4
    S4 -->|No results| S3
    S4 -->|Open profile| S5
    S5 -->|Send request| S6
  end
  subgraph B["Babysitter screens"]
    S8["<b>S8</b> Requests received<br/>MAIN SCREEN"]
    S7["<b>S7</b> My profile and free hours"]
    S7 -->|All required fields saved| S8
    S8 --> S7
  end
  S5 -.->|New request appears| S8
  S6 -->|Parent cancels while waiting| R4(["Cancelled: the babysitter<br/>cannot answer it"])
  S8 -->|Accept| R1(["Booked: phone numbers<br/>shown in S6 and S8"])
  S8 -->|Decline| R2(["Declined: shown in S6"])
  R1 -->|Either side cancels| R3(["Cancelled: hours free again<br/>Other side sees a notice"])
```

## Screens
| # | Screen | Shown first | Main action | Special states |
|---|---|---|---|---|
| S1 | Welcome | Large sentence on what Sitterly does; below it a drawing of a young woman lifting a child, and the name Sitterly on a pink hill | "להרשמה מהירה" (quick sign-up), filled pink button | "להתחברות" (sign in), white button with a pink border |
| S2 | Sign up / sign in | Required fields of the sign-up marked by an asterisk; parent or babysitter choice; a babysitter is also asked for last name and date of birth, and a parent may give a last name; a note under the name of the phone field says that the other side sees it only after the request is accepted | Create account | Error next to the field; email already used; a window that asks to confirm the details that cannot be changed later |
| S3 | Search (parent) | Sentence box, with the regular form below | Search | AI working; AI unavailable; details missing |
| S4 | Results (parent) | The search in words, then babysitter cards | Open profile | Loading; no results; connection error |
| S5 | Babysitter profile (parent) | Name, cities, experience, rate, requested hours, an optional note | Send request | Hours just taken; request already sent |
| S6 | My requests (parent) | Newest first, status in words | Cancel, while waiting or no longer available; call or cancel, once accepted; delete from the list, once it can no longer happen | No requests; declined; expired; no longer available; cancelled; ended |
| S7 | My profile and free hours (babysitter) | First name, last name and age from sign-up, badge shape and color, profile details with required fields marked by an asterisk, then upcoming free hours | First time: Save. After that: Edit, which becomes Save in the same place | Required details missing, other screens locked; overlapping hours; hours with a booking |
| S8 | Requests received (babysitter) | Waiting requests first | Accept or decline; cancel, when booked or no longer available; call or cancel, once accepted; delete from the list, once it can no longer happen | No requests; hours already booked; no longer available; expired; cancelled; declined; ended |

An address that does not exist gives a screen that says so in words, with a link to the first screen: [missing-screen.png](screenshots/missing-screen.png).

A request shows the date, hours, first name, area of the search and note. Status is always written in words, never shown by color alone. Accept and decline ask for confirmation, because the answer cannot be changed, and accepting shares the phone numbers and last names. Cancel also asks for confirmation, for a waiting request and for an accepted booking, because it takes effect immediately and cannot be undone. Deleting from the list asks too: it hides the request only from the side that deletes it, and cannot be undone. A request that is no longer available, or whose hours are booked, cannot be answered, because it can still wait again (AC4.10); either side can cancel it.

**Editing a saved profile (added by the owner on 2026-12-29):** a saved profile is shown as text. A small edit button beside the title "הפרטים שלי" opens the fields, and becomes save in the same place (AC2.10). It is not beside the name, because the name cannot be changed. In the saved profile the first and last name are inside the badge, and there is no separate box for them (AC2.6). Sketches, outside Git: `S7-Edit-v2.png` and `S7-FullName.png` in the Hebrew sketches folder. As built: [S7-saved.png](screenshots/S7-saved.png) and [S7-edit.png](screenshots/S7-edit.png).

**Cancellation notice (changed by the owner on 2026-12-29):** there is no message over the screen. In the other side's list, the cancelled booking has a bold pink frame and the label "חדש" ("New"), and the menu (at the bottom on a phone, at the top on a computer) shows a pink dot next to the name of that list on every screen. The dot goes once the list is opened, and the mark is gone the next time it opens (AC4.11). Sketches, outside Git: `Notice-Parent.png` and `Notice-Sitter.png` in the Hebrew sketches folder. As built: [S6-new.png](screenshots/S6-new.png), [S8-new.png](screenshots/S8-new.png), the dot in [S3-dot.png](screenshots/S3-dot.png) and [S7-dot.png](screenshots/S7-dot.png), and the window that cancels a booking in [S6-cancel-booking.png](screenshots/S6-cancel-booking.png).

## On a computer
Asked for by the owner on 2026-12-29: on a computer the app looked like a phone screen in the middle, with empty sides. In a window at least 1024 pixels wide the screens now use the width (AC5.3). In a narrower one the phone layout stays.

- The bar at the bottom moves to the top, with the name Sitterly and the sign-out button. Until the first profile is saved, it has no menu.
- S1 and S2: the words or the form on the right, the drawing on the left.
- S3: all the fields in one card, the four lists of the date and hours in one row, and the drawing beside it.
- S4: three results in a row. S6 and S8: two requests in a row.
- S5 and S7: the details on the right; the request, or the free hours, on the left.

As built: [S1](screenshots/wide-S1-welcome.png), [S2](screenshots/wide-S2-sign-in.png), [S3](screenshots/wide-S3-search.png), [S4](screenshots/wide-S4-results.png), [S5](screenshots/wide-S5-profile.png), [S6](screenshots/wide-S6-my-requests.png), [S7](screenshots/wide-S7-my-profile.png), [S8](screenshots/wide-S8-requests.png).

## Before building
Sketch S3, S4, S5 and S8 at phone width and walk through the core scenario with the owner. Record what changed.

### Sketches, version 3 (soft and round)
**Status:** style and name badge accepted by the owner on 2026-12-22. All names, numbers and texts are invented.

**Changed on 2026-12-26:** the badge shapes are star, cloud and heart. The sketches still show the earlier circle and rectangle; the real screen is in [S7-my-profile.png](screenshots/S7-my-profile.png), and its free hours are in [S7-free-hours.png](screenshots/S7-free-hours.png) and [S7-free-hours-list.png](screenshots/S7-free-hours-list.png). The parent's screens as built are in [S3-search.png](screenshots/S3-search.png), [S4-results.png](screenshots/S4-results.png), [S4-no-results.png](screenshots/S4-no-results.png), [S5-profile.png](screenshots/S5-profile.png), [S6-my-requests.png](screenshots/S6-my-requests.png) and [S6-cancel.png](screenshots/S6-cancel.png).

**Not built yet (2026-12-29):** the sentence box in S3. The real S8 is in [S8-requests.png](screenshots/S8-requests.png) and [S8-accept.png](screenshots/S8-accept.png); its sketch below is the earlier one. On a phone, S3 has a sign-out button at the bottom, and the bar at the bottom stays in sight on all the parent's screens.

The texts are in English for the course. The app itself is in Hebrew, right to left (AC5.1), so its screens are the mirror image of these. The two sketches of S6 were added on 2026-12-27. After seeing them, the owner added the button that cancels a waiting request, and chose its size and place: the size of "Cancel booking", at the start of the row, where the call button is on an accepted booking.

Earlier color and style options are in the Git history, and the reasons are in [AUDIT_TRAIL.md](AUDIT_TRAIL.md).

Style: background `#FAF5EF`, leading pink `#F6D5DC` and `#EFB3C0`, dark brown text `#43302A`, Fredoka font, round corners.

| S3 Search | S4 Results | S5 Babysitter profile | S7 My profile and free hours | S8 Requests received |
|---|---|---|---|---|
| ![S3](sketches/S3-search.png) | ![S4](sketches/S4-results.png) | ![S5](sketches/S5-profile.png) | ![S7](sketches/S7-my-profile.png) | ![S8](sketches/S8-requests.png) |

| S3 Choosing a month | S3 Choosing a day | S3 Choosing a time |
|---|---|---|
| ![S3 month](sketches/S3-choose-month.png) | ![S3 day](sketches/S3-choose-day.png) | ![S3 time](sketches/S3-choose-time.png) |

| S6 My requests | S6 The other states |
|---|---|
| ![S6](sketches/S6-my-requests.png) | ![S6 other states](sketches/S6-more-states.png) |
