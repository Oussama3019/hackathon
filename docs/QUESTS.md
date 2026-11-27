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
| `/quests/new?category=&chain=` | Category → Details → Review & post. From a step: `?step=&category=&kind=&mode=&title=` pre-fills it |
| `/quests/:id` | The flyer, the lifecycle tracker, the action panel (join / mark done / confirm / write the card…) |
| `/chains`, `/chains/:id` | Chains as a trail of stops, "pay it forward" call to action |
| `/knowledge`, `/knowledge/:id` | Cards split into *personal experience*, *community recommendations*, *official resources* |
| `/rewards` | Level, coins, badges, coupon shop, history |

Design vocabulary (in `index.css`): `.flyer` + `.pushpin` (pinned paper), `.tearoffs` (one tab per free spot; torn
tabs = taken spots), `.stamp` (rubber stamp for DONE / TO CONFIRM / DISPUTED), `.coupon` (ticket with notches),
`.kicker` / `.mono` (Space Mono, the classified-ads typewriter voice), `.masthead-rule`.
Category colours: Find = sun, Social = pink, Help = sky, Challenges = mint (`lib/quests.ts`).

## 5b. The journey: roadmap steps and quests are one thing

The home page (`/home`, `pages/Journey.tsx`) mixes the profile and the roadmap: a profile banner (who I am,
situation, steps done), **my road** (past school → *you are here* → target school, a swipeable strip on phones),
the steps, and a side column with my active quests, my level and badges, and *About me* (bio, needs, interests).
Each step (`components/JourneyStep.tsx`) carries
everything that gets it done: open quests from the board (`QuestRow`), students who can help, a knowledge card
when one is really about the step, the guides, and an **Ask the community for help** button.

- The mapping lives in `backend/app/services/journey.py` (`STEPS`): for each task template key, the quest
  category/kinds that help, the words that make a knowledge card relevant, and the pre-filled quest to post.
- `GET /api/roadmap` returns, for each open step, `quests`, `knowledge`, `ask` and `link` besides `helpers`.
- A quest posted from a step stores it in `details.step` (`POST /api/quests` with `step`; 404 if the step is
  not on your roadmap). Posting moves the step to *in progress*; when the quest is **completed**, the step is
  ticked for its creator (`journey.complete_step`, called from `_finalise`).
- On the board, flyers that help with one of my open steps say so (`for_step`), and the *For you* feed ranks
  them first. A quest page links back to the step (`roadmap_step`).
- Settled students (no steps left) see newcomers' requests instead: their journey becomes helping.

## 6. Demo scenario (spec §12.1)

Reset first: `cd backend` then `.venv\Scripts\python -m app.seed`. Use the **Switch demo account** in the account menu to change
account in one click.

1. **Alex** → *My journey* (home): 1 of 10 steps done, the visa step open with its guide and helpers.
2. Open the step *Find accommodation*: a flatshare offer from the board, Sarah and Yasmine, the housing guides →
   *Ask the community for help* → the form opens pre-filled (housing request, title) → add the budget and a
   description → *Review quest* → *Post quest*. The step moves to "in progress".
3. 🎭 **Sarah** → open the quest → *I can help* (Sarah's home later shows the confirmation banner).
4. 🎭 **Alex** → *Mark as done* → Sarah is ticked → *Ask them to confirm*.
   🎭 **Sarah** → *Yes, confirm* → **+60 XP +25 🪙**, Sarah reaches level 2 — and *Find accommodation* is
   ticked on Alex's journey (2 of 10).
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

Use **Post** in the mobile navigation or **Post a quest** in the desktop header. Choose a category, describe the quest, then review the flyer, set its visibility and publish. The new quest opens immediately. Use **Mine** on the board to find it again.

People matching uses XP earned from completed quests. It reads the points ledger and excludes knowledge-card rewards and Campus Coins. The XP portion reaches full weight at 100 points. The wallet also includes XP earned for knowledge cards.
