# Handover — how it is built

> **The pitch.** Every semester, students leave a city for an exchange or an internship the same week others
> arrive. The ones who leave have exactly what the ones who arrive need — their room, their bike, their
> furniture, their tips, their friends — and they never meet. GlobalStudent matches them: same city, same
> school, a few days apart, so one semester is handed over to the next.

This lives on the `handover` branch. Read [ONBOARDING.md](ONBOARDING.md) for the general architecture and
[QUESTS.md](QUESTS.md) for the quest system it sits next to.

## 1. The story used in the demo

- **Sarah** (ENSAI, 2nd year) leaves Rennes on day +42 for an exchange semester at Université de Montréal.
  She passes on her flatshare room, bike, desk, kitchen things, her CAF walkthrough and her board games club.
- **Alex** arrives in Rennes from Montréal on day +44, at ENSAI, looking for housing.
- Match: **97 %** — "Leaves 2 days before you arrive", "Also at ENSAI", "Passes on a room — you're looking for
  housing". Chloé (leaves 3 weeks after) and Yasmine (leaves 20 days before, other school) score lower.

Dates are relative to the moment the database is seeded (`:days_ahead_N` in the SQL fixture), so the story
always lies in the future.

## 2. Where the code is

| Layer | File | Responsibility |
| --- | --- | --- |
| Tables | `backend/app/models.py` (section *HANDOVER*) | `arrivals`, `handovers`, `handover_items`, `handover_requests` — all new tables, so an existing database only needs the `create_all` run at startup (no migration) |
| Input validation | `backend/app/schemas.py` (section *HANDOVER*) | `ArrivalIn`, `HandoverIn` (+ items), `HandoverItemIn`, `HandoverUpdate`, `HandoverRequestIn` |
| Data access | `backend/app/dao/handovers.py` | Handovers by city / profile, items, requests, arrivals |
| HandoverService | `backend/app/services/handovers.py` | Matching, take-over requests, acceptance (opens a conversation, pays the reward) |
| Roadmap link | `backend/app/services/journey.py` (`STEPS[...]["handover"]`) | Which item kinds help which roadmap step (room → *Find accommodation*, bike → *transport card*…) |
| HTTP | `backend/app/routers/handovers.py` | Routes below |
| Demo data | `backend/database/demo/07_handovers.sql` | Alex's arrival, Sarah's / Chloé's / Yasmine's handovers, two pending requests |
| Tests | `backend/tests/test_handovers.py` | Matching, roadmap items, full take-over flow, publishing, arrival date |
| Frontend | `frontend/src/pages/handover/*`, `frontend/src/components/handover/*`, `frontend/src/lib/handover.ts` | List, handover page, my handover, item row, arrival form |

## 3. Matching (explainable, 0 → 1)

For an arriving student (arrival date saved in `arrivals`, or guessed from the profile without a date) and each
handover of the same city:

| Signal | Weight | Reason shown |
| --- | ---: | --- |
| Timing: `max(0, 1 − |arrival − leaving| / 30 days)` | 0.45 | "Leaves 2 days before you arrive" / "Still there 5 days after you arrive — you can meet" |
| Same school (current school or the one I arrive at) | 0.30 | "Also at ENSAI" |
| …or the school I'm heading to later | 0.10 | "At Univ. Rennes, where you're heading next" |
| A room is available and I'm looking for housing | 0.25 | "Passes on a room — you're looking for housing" |
| …otherwise anything still available | 0.10 | "5 things to pass on" |

## 4. Take-over flow

1. The arriving student clicks **Take it over** on an item (optional message) → a `PENDING` request.
2. The student who leaves sees who asked, with their message → **Pass it on** or **Decline**.
3. **Pass it on**: the item becomes `TAKEN` by that student, the other pending requests for it are declined,
   a conversation opens in both inboxes (an accepted connection, with their two first messages), and the
   student who leaves earns **+30 XP +10 🪙** (`handover:{item_id}`, paid once) and the *Passed It On* badge.

## 5. API

| Method | Route | |
| --- | --- | --- |
| GET | `/api/handovers?city=` | Handovers of my city, best match first, with my arrival |
| GET | `/api/handovers/match` | The single best handover for me (home page) |
| GET | `/api/handovers/mine` | My handover (with requests), pending count, my arrival, my own requests |
| POST | `/api/handovers` | Publish my handover (with items); one per student |
| PATCH | `/api/handovers/mine` | Leaving date, destination, note |
| POST / DELETE | `/api/handovers/mine/items` · `/api/handovers/mine/items/{id}` | Add / remove an item |
| GET | `/api/handovers/{id}` | One handover (requests visible only to its owner) |
| POST | `/api/handover-items/{id}/requests` | Ask to take an item over |
| POST | `/api/handover-requests/{id}/accept` · `/decline` | The student who leaves answers |
| PUT | `/api/me/arrival` | My arrival date, city, school |

## 6. Where it shows in the app

- **Landing page**: the pitch is the story above ("They never meet").
- **My journey** (`/home`): right under the profile banner —
  arriving: *your handover match* (the best handover, first 3 items, take-over buttons);
  leaving: *You leave Rennes in 42 days · 2 newcomers asked* → manage;
  arriving without a date: *When do you arrive?*;
  settled: a side card *Leaving at the end of the semester?*
- **Roadmap steps**: *Passed on by students who leave* comes first in the step (Sarah's room in *Find
  accommodation*, her bike in *Get your public transport card*, her CAF file in *Apply for housing aid*).
- **Handovers** (menu, 🔁): *Leaving & arriving in Rennes*, with my arrival and my own handover side by side;
  quests, chains and knowledge are the other tabs of that menu.

## 7. Demo script (3 minutes)

Reset first: `cd backend` then `.venv\Scripts\python -m app.seed`.

1. **Landing page** — "The student leaving your city has everything you need" → *They never meet*.
2. Log in as **Alex** → *My journey*: "Sarah leaves Rennes in 42 days — 97 % match" and why.
3. **Take it over** on her room → "I arrive on the 10th from Montréal!" → *Asked ✓ · waiting for Sarah*.
4. Switch to **Sarah** (account menu → *Switch demo account*) → home: "2 newcomers asked" → **Pass it on**
   to Alex → +30 XP, *Passed It On*.
5. Back to **Alex** → "Passed on to you by Sarah" → *Chat with Sarah* → the conversation is already open.
6. If time: the *Find accommodation* step, Sarah's "what I wish I'd known" note, or publish a handover as Lina.

## 8. Outside the MVP

Payments and deposits, contracts or landlord validation, verifying that students really study at a school,
notifications, photos of items, reviews after a handover, handovers between cities (Sarah's room in Rennes
for Alex, Alex's room in Montréal for Sarah).
