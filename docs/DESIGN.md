# Design: screens and flows

**Status:** DRAFT, not yet approved by the owner. Behavior is defined in [SPEC.md](SPEC.md).

## Principles
One main action per screen, plain Hebrew, large buttons, phone first. After every action, the screen says what happened and what comes next.

## Flow
```mermaid
flowchart TD
  A[Welcome] --> B[Sign up or sign in]
  B -->|Parent| C[Search]
  B -->|Babysitter| H[Requests received]
  H <--> G[My profile and free hours]
  C -->|Free sentence| D[Form filled in, parent checks it]
  D --> E[Results]
  C -->|Regular form| E
  E -->|None| C
  E --> F[Babysitter profile and request]
  F --> I[My requests]
  F -.->|New request| H
  H -->|Accept| J[Both see phone numbers]
  H -->|Decline| K[Parent sees declined]
  K --> C
  J -->|Either side cancels| L[Hours free again, other side sees a notice]
```

## Screens
| # | Screen | Shown first | Main action | Special states |
|---|---|---|---|---|
| S1 | Welcome | One sentence on what Sitterly does | Sign up | Link to sign in |
| S2 | Sign up / sign in | Parent or babysitter choice | Create account | Error next to the field; email already used |
| S3 | Search (parent) | Sentence box, with the regular form below | Search | AI working; AI unavailable; details missing |
| S4 | Results (parent) | The search in words, then babysitter cards | Open profile | Loading; no results; connection error |
| S5 | Babysitter profile (parent) | Name, cities, experience, rate, requested hours | Send request | Hours just taken; request already sent |
| S6 | My requests (parent) | Newest first, status in words | Call or cancel, once accepted | No requests; declined; expired; no longer available; cancelled |
| S7 | My profile and free hours (babysitter) | First name from sign-up, profile details, then upcoming free hours | Save | Incomplete profile; overlapping hours; hours with a booking |
| S8 | Requests received (babysitter) | Waiting requests first | Accept; cancel, once accepted | No requests; hours already booked; expired; cancelled |

A request shows the date, hours, first name, area of the search and note. Status is always written in words, never shown by color alone. Accept asks for confirmation, because it shares the phone number. Cancel also asks for confirmation, because it takes effect immediately and cannot be undone.

**Cancellation notice:** the next time the other side opens the app, a message appears over any screen, for example "ההזמנה ל-24.12, 20:00-23:00, בוטלה", with one button to close it.

## Before building
Sketch S3, S4, S5 and S8 at phone width and walk through the core scenario with the owner. Record what changed.
