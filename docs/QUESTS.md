# Quest System — how it is built

This is the implementation of the Quest System specification (four quest categories + three mechanics).
Read [ONBOARDING.md](ONBOARDING.md) first for the general architecture.

> **Four categories = what students do.** Find & Exchange · Social & Hangouts · Help & Learn · Collective Challenges
> **Three mechanics = how the platform creates lasting value.** Quest Chains · Quest-to-Knowledge · Rewards for genuine contribution

## 1. Where the code is

| Layer | File | Responsibility |
| --- | --- | --- |
| Tables | `backend/app/models.py` (section *QUEST SYSTEM*) | `quests`, `quest_participants`, `quest_completions`, `quest_contributions`, `quest_chains`, `quest_chain_items`, `knowledge_cards`, `knowledge_contributors`, `point_transactions`, `rewards`, `reward_redemptions`, `reports` |
| Input validation | `backend/app/schemas.py` (section *QUEST SYSTEM*) | One form per category: `FindExchangeIn`, `SocialIn`, `HelpLearnIn`, `ChallengeIn` (FastAPI picks the right one from `category`) |
| Data access | `backend/app/dao/quests.py` | Queries for quests, chains, cards, the points ledger, the shop and reports |
| QuestService + CompletionService | `backend/app/services/quests.py` | Board ranking, creation, join/leave/waiting list, lifecycle, confirmations, challenge contributions, disputes |
| QuestChainService | `backend/app/services/chains.py` | Chains, ordered stops, progress |
| KnowledgeService | `backend/app/services/knowledge.py` | Cards from completed quests, tips, recommendations |
| RewardService | `backend/app/services/rewards.py` | Reward table, idempotent payments, daily cap, levels, badges, shop |
| HTTP | `backend/app/routers/quests.py` | All routes below |
| Demo data | `backend/database/demo/06_quests.sql` | The Rennes quest board, the newcomer chain, a knowledge card, the reward history, the demo shop |
| Tests | `backend/tests/test_quests.py` | Lifecycle, idempotency, waiting list, disputes, challenges, knowledge, shop |
| Frontend | `frontend/src/pages/quests/*`, `frontend/src/components/quests/*`, `frontend/src/lib/quests.ts` | Board, quest page, quest publishing, chains, knowledge, rewards |

## 2. Lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN: published
    OPEN --> JOINED: someone joins
    JOINED --> OPEN: everyone left
    JOINED --> IN_PROGRESS: creator (optional)
    JOINED --> AWAITING_CONFIRMATION: creator marks done\n(picks who took part)
    IN_PROGRESS --> AWAITING_CONFIRMATION
    AWAITING_CONFIRMATION --> COMPLETED: every named participant confirms
    AWAITING_CONFIRMATION --> DISPUTED: a participant says it didn't happen
    DISPUTED --> COMPLETED: moderator validates
    DISPUTED --> CANCELLED: moderator cancels
    OPEN --> CANCELLED: creator
    JOINED --> CANCELLED: creator
```

- `EXPIRED` is **computed, never stored**: an `OPEN` quest whose deadline (or start time, + 1 day) has passed.
- Activities with `max_participants` put extra people on a **waiting list**; when someone leaves, the first person
  waiting gets the spot.
- Collective challenges don't use confirmations: participants submit contributions, the organiser verifies each one,
  then closes the challenge once at least one contribution is verified.

## 3. Who gets paid (genuine contribution)

| Quest | Paid when | To whom | XP / 🪙 |
| --- | --- | --- | --- |
| Help & Learn **request** | the helper confirms | each confirmed helper | 40 / 15 |
| Help & Learn **offer** | everyone confirmed | the creator (who helped) | 40 / 15 |
| Find & Exchange housing / flatmates | same rule (request → helpers, offer → creator) | | 60 / 25 |
| Find & Exchange other | same rule | | 15 / 5 |
| Social activity | each attendee confirms | each confirmed attendee | 20 / 5 |
| Social activity | everyone confirmed, ≥ 1 attendee | the organiser | 30 / 10 |
| Collective challenge | the organiser verifies a contribution | its author | 50 / 15 |
| Knowledge card or tip | publication | the author / each contributor (once per card) | 30 / 10 |

Rules enforced on the server (`services/rewards.py`):
- publishing or joining pays nothing; the student who *received* help is not paid;
- every payment has a `source_key` (`help:12`, `attend:10`, `contribution:3`, `knowledge:2`…) with a unique
  constraint per profile and currency → **the same contribution can never pay twice**;
- a daily cap of 300 XP limits farming (`DAILY_XP_CAP`);
- disputed quests pay nobody until a moderator resolves them;
- balances are `SUM(amount)` of the ledger — the browser never sends a balance.

Levels: Newcomer (0) · Explorer (100) · Local (250) · Guide (450) · Mentor (700) · Pillar (1000) · Legend (1400).
Badges are computed from the ledger (Reliable Helper, Community Builder, Housing Contributor, Study Mentor,
City Guide). Profiles show a "track record" only after 3 verified activities, to avoid misleading scores.

## 4. API

| Method | Route | |
| --- | --- | --- |
| GET | `/api/quests?category=&kind=&q=&city=&scope=&status=` | Board. `scope`: (empty = for you) `nearby`, `upcoming`, `recent`, `chains`, `mine`. `status`: (empty = open) `done`, `all` |
| GET | `/api/quests/directory` | Count of open quests per category and kind (Craigslist-style index) |
| GET | `/api/quests/mine` | `to_confirm`, `created`, `joined` |
| POST | `/api/quests` | Create (body depends on `category`, optional `chain_id`) |
| GET | `/api/quests/{id}` | Quest + participants, confirmations, contributions, steps, knowledge, `can.*` permissions |
| POST | `/api/quests/{id}/join` · `/leave` | Join (or waiting list) / leave |
| PATCH | `/api/quests/{id}/status` | Creator: `IN_PROGRESS` or `CANCELLED` |
| POST | `/api/quests/{id}/complete` | Creator: `{participant_ids}` (empty = everyone who joined) |
| POST | `/api/quests/{id}/confirm` | Participant: `{confirm: true|false}` → `{quest, earned}` |
| POST | `/api/quests/{id}/contributions` · `/{cid}/verify` · `/{cid}/reject` | Challenges |
| POST | `/api/quests/{id}/knowledge` | Write the card of a completed quest |
| GET | `/api/knowledge?city=&category=&kind=&q=` · `/api/knowledge/{id}` | Cards |
| POST | `/api/knowledge/{id}/tips` | Another participant adds a tip |
| GET / POST | `/api/chains` · GET `/api/chains/{id}` · POST `/api/chains/{id}/quests` | Chains |
| GET | `/api/me/rewards` | Level, XP, coins, badges, history, coupons |
| GET | `/api/profiles/{id}/progress` | Public level and badges (no coins) |
| GET | `/api/rewards` · POST `/api/rewards/{id}/redeem` | Shop |
| POST | `/api/reports` | Report a quest, profile or card |
| GET | `/api/admin/quests/attention` · POST `/api/admin/quests/{id}/resolve` · POST `/api/admin/reports/{id}/close` | Moderators |

Actions that can pay return `earned: [{profile_id, xp, coins, reason}]`; the frontend calls `celebrate(earned)`
(`components/quests/RewardBurst.tsx`) to show the stamp and refresh the header pill.

## 5. Frontend

| Route | Page |
| --- | --- |
| `/quests` | The Quest Board: newspaper masthead, category directory, pinned flyers |
| `/quests/new?category=&chain=` | Category → Details → Review & post |
| `/quests/:id` | The flyer, the lifecycle tracker, the action panel (join / mark done / confirm / write the card…) |
| `/chains`, `/chains/:id` | Chains as a trail of stops, "pay it forward" call to action |
| `/knowledge`, `/knowledge/:id` | Cards split into *personal experience*, *community recommendations*, *official resources* |
| `/rewards` | Level, coins, badges, coupon shop, history |

Design vocabulary (in `index.css`): `.flyer` + `.pushpin` (pinned paper), `.tearoffs` (one tab per free spot; torn
tabs = taken spots), `.stamp` (rubber stamp for DONE / TO CONFIRM / DISPUTED), `.coupon` (ticket with notches),
`.kicker` / `.mono` (Space Mono, the classified-ads typewriter voice), `.masthead-rule`.
Category colours: Find = sun, Social = pink, Help = sky, Challenges = mint (`lib/quests.ts`).

## 5b. Quests in the journey: after settling in

The order of a student's life drives the app: **settle in** (the A→Z roadmap on `/home`), **explore** (schools,
city, guides), **meet people**, then — once settled — **quests**. So:

- The menu reads *My journey → Explore → People → Quests*; there is no "Post a quest" button in the header.
- Roadmap steps do not list quests. A stuck student asks the **Q&A forum**: *Ask the forum* opens
  `/community?ask=1&category=&title=` pre-filled (`journey.FORUM_ASK`).
- The journey timeline ends with **E · Explore & join in**, which points to Explore and to the Quests page.
- On the board, flyers that help with one of my open steps still say so (`for_step`, title in the request
  language), and a quest posted with `step` still ticks that step when it is completed (`journey.complete_step`).

## 6. Demo scenario (spec §12.1)

Reset first: `cd backend` then `.venv\Scripts\python -m app.seed`. Use the **Switch demo account** in the account menu to change
account in one click.

1. **Alex** → *My journey* (home): the A→Z roadmap, phase A *Before you leave* open on the CVEC/visa step.
2. *Quests* (last item of the menu) → *Post a quest* → Find & Exchange → *I'm looking for…* → housing →
   "Looking for a room in Rennes from January", budget 450 → *Review quest* → *Post quest*.
3. 🎭 **Sarah** → open the quest → *I can help* (Sarah's home later shows the confirmation banner).
4. 🎭 **Alex** → *Mark as done* → Sarah is ticked → *Ask them to confirm*.
   🎭 **Sarah** → *Yes, confirm* → **+60 XP +25 🪙**, Sarah reaches level 2.
5. 🎭 **Alex** → *Share what you learned* → publish the card → **+30 XP +10 🪙**.
6. *Quest chains* → "Your first month in Rennes" (2/4 stops done) → stop 3, *Welcome coffee* → *Count me in*.
7. *Rewards*: Alex has 50 XP and 15 🪙 (5 from an earlier meetup + 10 from the card) → redeem *A free coffee* →
   the coupon code appears.

Collective challenge to show if there is time: "Build the ultimate student guide to Rennes" (log in as Inès to
verify Hugo's pending chapter → +50 XP for Hugo).

## 7. Outside the MVP

Payments, rental contracts, real-time chat, a partner portal, fraud detection, XP balancing, dependency graphs
between chain stops (the `prerequisite_item_id` column exists but is not used yet), school-only visibility.

## Posting and quest XP

Open **Quests** (last item of the menu) and use **Post a quest** on the board. Choose a category, describe the quest, then review the flyer, set its visibility and publish. The new quest opens immediately. Use **Mine** on the board to find it again.

People matching uses XP earned from completed quests. It reads the points ledger and excludes knowledge-card rewards and Campus Coins. The XP portion reaches full weight at 100 points. The wallet also includes XP earned for knowledge cards.
