# Project brief: Sitterly

**Status:** APPROVED by the owner on 2026-12-22.
**Submission deadline:** 2027-01-18.

## Problem statement
Parents look for a babysitter through groups and personal connections. It is hard to know who is free at the hours they need and what experience that person has. Babysitters, for their part, have no simple place to show when they are free.

## Goal
A parent can find an available babysitter, send a request and get an answer, all in one place.

## Stakeholders
| Who | Interest |
|---|---|
| Parents | Find someone free, with basic details, quickly. |
| Babysitters | Get requests only for hours they are really free. |
| Children | Not users, but the most affected. The app stores nothing about them. |
| Owner / developer | A small product that works well and can be explained. |
| Course lecturer | Reviews the public repository, the process and the demo. |
| Service providers | Host the app and data, and process the text of AI searches. |

## Definition of done
Shown end to end, with invented data:
1. A babysitter signs up, fills in a profile and adds free hours.
2. A parent signs up and finds that babysitter by area, date and hours. A babysitter who is not free does not appear.
3. The parent runs the same search with a free sentence in Hebrew. When the AI is unavailable, regular search still works.
4. The parent sends a request. The babysitter accepts or declines it.
5. Phone numbers appear to both sides only after acceptance, and the accepted hours disappear from search.
6. Either side cancels an accepted booking. The hours return to search, and the other side sees a notice in the app.
7. Automated checks pass, and it was shown that they fail when a rule is deliberately broken.
8. The public repository holds the code, documents, evidence and run instructions.

## Out of scope
Recurring bookings, ratings and reviews, chat, payments, maps, photos, identity verification, notifications outside the app, admin screens, store apps, and babysitters under 18.

## Assumptions (confirmed by the owner)
- Users are 18 or older and declare it when they sign up. A babysitter's date of birth must also make her 18 or older, but the app does not verify that it is true.
- The two sides settle payment and details by phone, outside the app.
