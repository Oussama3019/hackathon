# GlobalStudent — Onboarding guide

Welcome to the team! This document explains **what the project is, how to run it, how the code is organised,
how every feature works and how to change things safely**. Read sections 1–4 on your first day; keep the rest
as a reference.

> **Name:** "GlobalStudent" is a working name. The final name is not decided yet — see
> [Recipe: rename the app](#rename-the-app).

## Contents

1. [The project in 2 minutes](#1-the-project-in-2-minutes)
2. [Run it on your machine](#2-run-it-on-your-machine)
3. [Demo accounts and demo script](#3-demo-accounts-and-demo-script)
4. [Repository tour](#4-repository-tour)
5. [Architecture](#5-architecture)
   - [Backend changes](#backend-changes)
6. [Data model](#6-data-model)
7. [Business logic: roadmap, matching, moderation](#7-business-logic)
8. [API reference](#8-api-reference)
9. [Frontend guide](#9-frontend-guide)
10. [Demo data](#10-demo-data)
11. [Recipes: how do I…?](#11-recipes-how-do-i)
12. [Team conventions](#12-team-conventions)
13. [Known limitations and gaps vs. the plan](#13-known-limitations-and-gaps-vs-the-plan)
14. [Troubleshooting](#14-troubleshooting)
15. [Glossary](#15-glossary)

---

## 1. The project in 2 minutes

### The problem
Getting admitted is only the start. A student moving to a new city (especially abroad) must then find housing,
deal with paperwork (visa, health insurance, bank, housing aid), discover the city, make friends, and later find
internships. The information is scattered across many websites, and the students who already solved these
problems keep their knowledge in private chats.

### The idea
**Every student's journey can become a resource for the next students.** Each user has a profile describing
their *past*, *present* and *future* schools plus their current situation. The platform uses it to suggest
**concrete next steps**, **people who can help with the current need**, and **useful guides**.

### The four pillars (+ one shared database)

| Pillar | What the user gets | Inspired by |
| --- | --- | --- |
| **Profile & Roadmap** | Academic journey (past/present/future), a personalised to-do list, people recommended for each need | LinkedIn profiles + arrival checklists |
| **Explore** | Map and catalogue of schools/programmes, each school linked to its students | Parcoursup's programme map |
| **Community** | Q&A forum with votes and an accepted answer; contact requests and messages | StackExchange + LinkedIn messaging |
| **Resources** | City guides, step-by-step paperwork guides, housing tips | Campus France / university welcome desks |
| *Shared database* | Students propose schools/companies/programmes with a source; moderators approve them | Rate Your Music (collaborative database) |

The originality is not each feature alone but **how they are connected around one student journey**.
For example, the roadmap task "Find accommodation" links to housing guides *and* to students who already found
a flat in the same city.

### What the demo shows
A **fictional** student community in Rennes. The main character is **Alex Martin**, a maths graduate from
Montréal who has been admitted to ENSAI (near Rennes), is still abroad, needs a visa and is looking for housing.

---

## 2. Run it on your machine

### Prerequisites
- **Python 3.11+** (developed with 3.14)
- **Node.js 20+** (developed with Node 26 LTS) — on Windows: `winget install OpenJS.NodeJS.LTS`
- Git

### First run

```powershell
git clone https://github.com/Oussama3019/hackathon.git
cd hackathon
```

**Terminal 1 — backend (API on http://localhost:8000, interactive docs on http://localhost:8000/docs)**

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

On macOS/Linux use `.venv/bin/python` instead of `.venv\Scripts\python`.

**Terminal 2 — frontend (website on http://localhost:5173)**

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and click a demo account.

> The first time the backend starts, it creates `backend/globalstudent.db` (SQLite) and fills it with the demo
> data automatically. Vite forwards every `/api/...` request to the backend (see `frontend/vite.config.ts`),
> so you never deal with CORS in development.

### Everyday commands

| Where | Command | What it does |
| --- | --- | --- |
| `backend/` | `.venv\Scripts\python -m app.seed` | **Wipes the database and reloads the demo data.** Do this before every rehearsal and after any model change. Stop the server first if you get a "database is locked" error. |
| `backend/` | `.venv\Scripts\python -m pytest` | Runs the API tests (they use their own temporary database). |
| `frontend/` | `npx tsc -b` | Type-checks the frontend. |
| `frontend/` | `npm run build` | Builds the site into `frontend/dist/`. When that folder exists, the backend also serves the site at http://localhost:8000 — handy for a single-server demo or deployment. |

### Environment variables (all optional)

| Variable | Default | Used for |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///backend/globalstudent.db` | Switch to PostgreSQL/Supabase (see [recipe](#use-postgresql--supabase)). |
| `APP_NAME` | `GlobalStudent` | Name shown by the API (`/api/health`, docs title). |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated list of origins allowed to call the API from another domain. |

---

## 3. Demo accounts and demo script

All demo accounts use the password **`rennes2026`**. The login page shows clickable cards for the first four.

| Email | Who | Why they exist |
| --- | --- | --- |
| `alex@demo.student` | Alex Martin 🦊 — incoming ENSAI student, still in Montréal | **Main demo character.** Before arrival, needs a visa, looking for housing. |
| `mateo@demo.student` | Mateo García 🐢 — Erasmus student at INSA Rennes | Shows that a *different* situation gives a different roadmap and different recommendations (EU student: no visa; looking for an internship). |
| `sarah@demo.student` | Sarah Le Goff 🐙 — 2nd-year ENSAI student | The best housing match for Alex. |
| `camille@demo.student` | Camille Robert 🛡️ — moderator (`role = admin`) | Reviews contributions on `/admin`. |

Other seeded students (log in with `<firstname>@demo.student`): `yasmine`, `lina`, `chloe`, `kwame`, `hugo`,
`ines`, `theo`. See [Demo data](#10-demo-data).

### The 3-minute demo (Quest System)

The journey is the heart of the demo: the roadmap is the home page, and quests are how each step gets done.
The step-by-step script is in [QUESTS.md §6](QUESTS.md#6-demo-scenario-spec-121): from the step *Find
accommodation*, Alex asks the community (a housing quest) → Sarah joins → Alex marks it done → Sarah confirms
(+60 XP) and the step is ticked on Alex's journey → Alex writes a knowledge card → joins the welcome coffee of the
"Your first month in Rennes" chain → redeems a coffee coupon. Open the account menu and choose **Switch demo account** to try another role.

### Other things worth showing (extension / questions)

1. **Profile & matching** — `/home` as Alex, then *People*: Sarah’s quest XP and the reasons for the housing match.
2. **Forum** — "What associations are available at ENSAI?" (asked by Alex): accept Sarah's answer → **Solved**.
3. **Contributions** — *Explore → Contribute*: propose *ESIR* with a source, then 🎭 Camille → `/admin` →
   **Approve** → it appears on the map. "INSA de Rennes" in the queue is flagged as a **duplicate**.
4. **Guides** — *Explore → Guides*: Rennes city guide, visa, CAF (linked from the roadmap tasks).

### Navigation

Four places (`NAV_GROUPS` in `components/Layout.tsx`); groups with several pages get tabs under the header:
**My journey** (home = the roadmap, no tabs) · **Explore** (Schools map, Guides, Contribute) ·
**People** (Who can help, Q&A forum) · **Quests** (Board, Chains, Knowledge) — in the order of a student's life:
settle in, explore, meet people, then join quests.
Rewards open from the ⭐/🪙 pill and the inbox from 📬 in the header. `/roadmap` redirects to `/home`.

The mobile bar has a central **Post** button. On desktop the same action appears in the header. See [Posting and quest XP](QUESTS.md#posting-and-quest-xp) for the publishing flow.

> Reset the data (`python -m app.seed`) before each rehearsal: the demo changes the database
> (accepted answers, new schools, connection requests…). After a reset, everyone is logged out.

---

## 4. Repository tour

```
hackathon/
├── README.md                 Design document (French) + how to run
├── docs/
│   └── ONBOARDING.md         ← you are here
├── .claude/launch.json       Run configurations used by the Claude desktop app (backend + frontend)
├── backend/
│   ├── requirements.txt
│   ├── globalstudent.db      SQLite database (created at runtime, git-ignored)
│   ├── app/
│   │   ├── main.py           FastAPI app: registers routers, creates tables, seeds if empty, serves frontend/dist
│   │   ├── database.py       Engine, session factory, get_db() dependency, DATABASE_URL
│   │   ├── models.py         ALL database tables (SQLAlchemy 2.x typed models)
│   │   ├── schemas.py        ALL input validation (Pydantic) — what the browser is allowed to send
│   │   ├── serializers.py    ORM object → JSON dict (controls which fields are public)
│   │   ├── security.py       Password hashing, session tokens, get_current_user, require_admin
│   │   ├── bootstrap.py      Schema creation and transactional loading of the SQL fixtures
│   │   ├── seed.py           Command-line entry point for a demo reset
│   │   ├── dao/              SQLAlchemy queries and persistence operations by domain
│   │   ├── routers/          HTTP endpoints, one file per domain
│   │   │   ├── auth.py            login / logout / me / demo accounts
│   │   │   ├── profiles.py        profiles, education, experiences, tags
│   │   │   ├── checklist.py       the roadmap (tasks + progress)
│   │   │   ├── recommendations.py needs + matching results
│   │   │   ├── schools.py         schools, facets, programmes, companies
│   │   │   ├── resources.py       guides
│   │   │   ├── questions.py       forum: questions, answers, votes, accept
│   │   │   ├── connections.py     contact requests + messages
│   │   │   └── submissions.py     contributions + admin moderation
│   │   └── services/         Use cases, business rules and transaction boundaries
│   │       ├── matching.py        the recommendation score + reasons
│   │       ├── checklist.py       the roadmap rule engine
│   │       ├── moderation.py      duplicate detection + creating approved entries
│   │       └── …                  auth, profiles, roadmap, catalog, forum, contacts and contributions
│   ├── database/demo/        Numbered SQL fixtures for the demo
│   └── tests/test_api.py     End-to-end API tests
└── frontend/
    ├── index.html            Loads Google Fonts + main.tsx
    ├── vite.config.ts        React + Tailwind plugins, /api proxy to :8000
    └── src/
        ├── main.tsx          Entry point
        ├── App.tsx           Routes + login guard
        ├── config.ts         APP_NAME and tagline (change the name here)
        ├── index.css         Design system (colours, fonts, .card, .btn, .chip…)
        ├── api/client.ts     fetch wrapper: adds the token, turns errors into readable messages
        ├── lib/
        │   ├── auth.tsx      AuthProvider + useAuth() (current user, login, logout)
        │   ├── useApi.ts     useApi(path) data-loading hook
        │   └── meta.ts       Labels, emojis and colours for needs, categories, statuses; timeAgo()
        ├── types/index.ts    TypeScript types mirroring the API responses
        ├── components/       Reusable pieces (see §9)
        └── pages/            One file per screen (see §9)
```

---

## 5. Architecture

A **modular monolith**: one frontend, one API, one database. No microservices.

```mermaid
flowchart LR
    B[Browser<br/>React app] -- "/api/... + Bearer token" --> V[Vite dev server :5173<br/>proxy]
    V --> R[FastAPI routers]
    R --> S[Application services]
    S --> D[Domain DAOs]
    D --> M[(SQLite or PostgreSQL)]
```

### Backend changes

| Layer | What changed |
| --- | --- |
| HTTP | The route handlers validate request data with Pydantic, resolve the current user through the authentication dependency, and call the matching service. The routes and their input contracts remain compatible with the React client. [Routers](../backend/app/routers/), [authentication dependencies](../backend/app/security.py) |
| Application services | Profile editing, catalog search, forum actions, contacts, submissions and sign-in now have their own service modules. Services check permissions, invoke the roadmap and matching rules, and commit related writes together. For example, editing a profile and regenerating its tasks share a transaction. [Services](../backend/app/services/), [profile updates](../backend/app/services/profiles.py) |
| DAO | Domain files contain the SQLAlchemy queries and operations that persist records. FastAPI provides one SQLAlchemy session per request, which the service passes to the DAOs it uses. The DAO uses the caller’s transaction. [DAO modules](../backend/app/dao/), [session setup](../backend/app/database.py) |
| Data model and API fields | The SQLAlchemy models define the tables and relationships. The serializers choose which fields to expose, including when a response may include a profile’s email. [Models](../backend/app/models.py), [serializers](../backend/app/serializers.py) |
| Database startup | Startup creates the schema from the models and loads the SQL fixtures when the profile table is empty. The CLI uses the same loader for an explicit demo reset. [Bootstrap](../backend/app/bootstrap.py), [demo SQL](#10-demo-data) |

The API translates a `ServiceError` into the existing HTTP status and JSON error body. Put a new permission
check in its service, a new database query in the matching DAO, and request validation in its schema.
The SQLite startup regression test verifies that a second start preserves changes to a profile and its
roadmap. Run `python -m pytest` from the backend directory. [API tests](../backend/tests/test_api.py)

**How a request flows when Alex ticks a task**

1. `JourneyStep.tsx` calls `api("/roadmap/tasks/12", { method: "PATCH", body: { status: "done" } })`.
2. `api/client.ts` adds `Authorization: Bearer <token>` (token kept in `localStorage`).
3. FastAPI validates the body with `TaskUpdate` (`schemas.py`) — anything else is rejected with **422**.
4. `get_current_user` (`security.py`) finds the session row for the token → the user. **The user id never comes
   from the browser.**
5. The roadmap service loads the task through `dao/checklist.py`, checks ownership (otherwise **404**),
   records the change, and returns the task and updated progress.
6. The page updates its local state; the progress ring re-renders.

### Authentication (demo-grade)
- `POST /api/auth/login` checks the PBKDF2 password hash and creates a random token stored in `auth_sessions`.
- Every protected endpoint depends on `get_current_user`; admin endpoints on `require_admin` (role checked
  **server-side**).
- The frontend stores the token, and on any **401** it forgets it and sends the user back to `/login`.
- This is intentionally simple for the hackathon. For production, replace `security.py` with Supabase Auth
  (verify the JWT in `get_current_user`); the rest of the code doesn't need to change.

### Error codes used everywhere
`401` not logged in · `403` logged in but not allowed (e.g. accepting an answer to someone else's question) ·
`404` not found *or not yours* · `409` conflict (duplicate request, already reviewed) · `422` invalid input.

---

## 6. Data model

All tables live in `backend/app/models.py`.

```mermaid
erDiagram
    PROFILES ||--o{ EDUCATION_RECORDS : has
    SCHOOLS ||--o{ EDUCATION_RECORDS : "referenced by"
    SCHOOLS ||--o{ PROGRAMMES : offers
    PROFILES ||--o{ EXPERIENCES : has
    COMPANIES ||--o{ EXPERIENCES : hosts
    PROFILES ||--o{ PROFILE_TAGS : has
    TAGS ||--o{ PROFILE_TAGS : "used in"
    TASK_TEMPLATES ||--o{ USER_TASKS : generates
    PROFILES ||--o{ USER_TASKS : owns
    PROFILES ||--o{ QUESTIONS : asks
    QUESTIONS ||--o{ ANSWERS : receives
    ANSWERS ||--o{ VOTES : gets
    PROFILES ||--o{ CONNECTIONS : "sends / receives"
    CONNECTIONS ||--o{ MESSAGES : contains
    PROFILES ||--o{ SUBMISSIONS : submits
    SUBMISSIONS ||--o{ SUBMISSION_SOURCES : cites
    PROFILES ||--o{ AUTH_SESSIONS : "logged in with"
```

| Table | What it stores | Notes |
| --- | --- | --- |
| `profiles` | Identity, bio, avatar, cities, origin, **situation fields** | `role` is `student` or `admin`. See the situation fields below. |
| `auth_sessions` | Login tokens | One row per login. |
| `schools` / `programmes` | The catalogue | `lat`/`lng` for the map, `fields` is a JSON list. |
| `companies` | Companies (for internships) | Seeded companies are fictional. |
| `education_records` | A profile's link to a school, with `status` = `PAST` / `CURRENT` / `TARGET` | `attendance_verified` is separate from the school being verified (see below). |
| `experiences` | Internships / jobs (`kind`) at a company | Used by internship matching. |
| `tags` / `profile_tags` | Topics, and the profile's **intent** on each | `kind` = `need` (housing, administration, orientation, internship, student_life) or `skill`. Students edit `SEEKING` and `INTERESTED_IN`. Older records may also contain `CAN_HELP`. |
| `task_templates` / `user_tasks` | Roadmap rules and each user's generated tasks | `user_tasks` is unique per (profile, template) → no duplicates. Status: `todo`, `in_progress`, `done`. |
| `resources` | Guides | `kind` = `city_guide`, `admin_guide`, `housing`. `sections`, `steps`, `documents`, `links` are JSON. `city = NULL` means "national". |
| `questions` / `answers` / `votes` | The forum | A question is **SOLVED** when `accepted_answer_id` is set. One vote per (answer, user). |
| `connections` / `messages` | Contact requests and the conversation once accepted | Status: `PENDING`, `ACCEPTED`, `DECLINED`. |
| `submissions` / `submission_sources` | Contributions waiting for moderation | `payload` (JSON) holds the proposed fields. Status: `PENDING`, `APPROVED`, `REJECTED`. |

### Profile situation fields (they drive the roadmap and matching)

| Field | Values |
| --- | --- |
| `arrival_stage` | `before_arrival`, `just_arrived`, `settled` |
| `housing_status` | `looking`, `found`, `not_needed` |
| `internship_status` | `looking`, `found`, `not_looking` |
| `is_international` | true/false |
| `needs_visa` | true/false (an EU student is international but needs no visa) |
| `city_current`, `city_destination`, `origin_country` | free text |

### Two design decisions to keep
1. **Never put a single `school_id` on a profile.** A student has several schools over time (past, current,
   targeted). That is what `education_records.status` is for.
2. **"This school exists" ≠ "this person studied there".** Moderators verify schools (submissions);
   `education_records.attendance_verified` is a separate flag (always `false` for now; the UI shows
   "self-declared").

---

## 7. Business logic

### 7.1 Roadmap rule engine — `services/checklist.py`

No AI: each `task_template` has `conditions`, a JSON object where **every key must match** and each value is the
**list of accepted values**:

```json
{"needs_visa": [true], "arrival_stage": ["before_arrival"]}
```

Keys you can use (computed in `_facts()`):

| Key | Comes from |
| --- | --- |
| `housing_status`, `arrival_stage`, `internship_status`, `is_international`, `needs_visa` | profile fields |
| `has_current_school`, `has_target_school` | whether an education record with that status exists |
| `city` | `city_destination` before arrival, otherwise `city_current` (compared case-insensitively) |

An empty `conditions` object means "everyone gets this task".

**`generate_tasks(db, profile)` is idempotent:**
- template matches and no task yet → create it (with a due date if `due_in_days` is set);
- template matches and the task exists → keep it, status untouched;
- template no longer matches → delete the task **unless it is done** (finished work is never lost).

It runs automatically when a user opens the roadmap for the first time, after `PATCH /profiles/me`, and after
adding/removing an education record. The "Refresh" button calls `POST /roadmap/regenerate`.

Each task in the API response also carries its **guides** (`resource_slugs` of the template) and up to two
**helpers** (the matching engine run with the template's `need`).

The 13 templates are defined in `database/demo/03_roadmap_and_resources.sql` (e.g. `find_accommodation` when `housing_status = looking`,
`visa_documents` when a visa is needed before arrival, `internship_cv` when looking for an internship…).

### 7.2 Contextual matching — `services/matching.py`

Goal: rank the people **who can help with the current need**, not the most popular ones, and always say why.

```
S(u, v | need) = Σ  weight_k(need) × signal_k(u, v)        (each signal is between 0 and 1)
```

`u` is the current user, `v` a candidate. Admins and the user themself are never candidates. Candidates scoring
below **0.25** (`MIN_SCORE`) are hidden. The UI shows `round(score × 100)` % — a **relevance score, not a
probability**.

**Signals** (each produces a human-readable reason when it fires):

| Signal | Fires when… | Value |
| --- | --- | --- |
| `quest_xp` | The candidate earned XP on completed quests and matches at least one other weighted criterion. Knowledge-card rewards and Campus Coins are excluded. | min(1, quest XP / 100) |
| `same_city` | `v.city_current` = `u`'s relevant city (destination before arrival, otherwise current) | 1 |
| `same_school` | a school where `u` is CURRENT/TARGET is one where `v` is CURRENT/PAST | 1 |
| `target_school` | `v` studies/studied at one of `u`'s TARGET schools | 1 |
| `interests` | shared skill/interest tags (need tags excluded) | min(1, 2 × Jaccard) |
| `housing_exp` | `v.housing_status = found` in `u`'s relevant city | 1 |
| `admin_exp` | `v` is international and `settled` | 1 |
| `same_origin` | `u` is international and both have the same `origin_country` | 1 |
| `internship_exp` | `v` has internship experiences | 0.6 + 0.2 per internship (+0.2 if in `u`'s city), capped at 1 |
| `community` | `v` wrote accepted answers in the matching forum category | min(1, count / 2) |

**Weights per need** (the "what matters" table, also displayed on `/people`):

| Signal | housing | administration | orientation | internship | student_life |
| --- | ---: | ---: | ---: | ---: | ---: |
| quest_xp | 0.30 | 0.30 | 0.25 | 0.25 | 0.20 |
| same_city | 0.25 | 0.10 | | | 0.20 |
| housing_exp | 0.20 | | | | |
| same_school | 0.10 | 0.05 | | 0.05 | 0.30 |
| target_school | | | 0.40 | | |
| interests | 0.05 | | 0.20 | 0.25 | 0.20 |
| admin_exp | | 0.25 | | | |
| same_origin | | 0.15 | | | |
| internship_exp | | | | 0.35 | |
| community | 0.10 | 0.15 | 0.15 | 0.10 | 0.10 |

Each column sums to 1.

For housing, 60 quest XP contributes 0.18 to the score (0.30 × 0.60). A newcomer can qualify through the other signals. On the People page, each card displays the raw quest XP alongside the overall match percentage.

`primary_need(user)` picks the default need shown on the dashboard: housing if looking for housing, else
internship if looking for one, else the first `SEEKING` need tag, else student life.

### 7.3 Contributions & moderation — `services/moderation.py`

1. A logged-in user posts a submission (`school`, `company` or `programme`) with **at least one source URL**.
   Schools/companies also require city, country and official website; programmes require an existing school and
   a level. URLs are validated by Pydantic.
2. **Duplicate detection** compares the proposed name with the catalogue *and* other pending submissions of the
   same kind: names are normalised (accents, punctuation and words like "de", "la", "the" removed), then compared
   with `difflib`. A similarity ≥ **0.78** or the **same website domain** is flagged.
3. A moderator approves or rejects (`/admin`). Approving creates the real `School` / `Company` / `Programme`.
   A school without a map pin gets the coordinates of its city (`CITY_COORDS`), falling back to Rennes.
4. The submitter sees the status and the moderator's note on `/contribute`.

### 7.4 Forum rules — `services/questions.py`
- Title ≥ 10 characters, body ≥ 20, blank text rejected.
- Only the **author** can accept an answer; accepting the accepted answer again un-accepts it.
- You cannot vote for your own answer; voting again removes your vote.
- Answers are sorted: accepted first, then by votes, then oldest.
- Administration questions show a reminder to double-check official sources — "accepted" means "it helped the
  author", not "officially correct".

### 7.5 Contacts — `services/connections.py`
Request with a message → recipient accepts or declines → once accepted, both can exchange messages (the request
message becomes the first message). No duplicate request while one is pending/accepted (**409**); you cannot
connect with yourself. No real-time: the page reloads data after each action.

---

## 8. API reference

Everything is under `/api`. Interactive documentation with "Try it out": **http://localhost:8000/docs**.
🔒 = requires a token, 🛡️ = moderator only.

| Method | Path | | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | | Health check + app name |
| GET | `/auth/demo-accounts` | | Demo accounts for the login page |
| POST | `/auth/login` | | `{email, password}` → `{token, user}` |
| POST | `/auth/logout` | | Deletes the session |
| GET | `/auth/me` | 🔒 | Current user (full profile, with email) |
| GET | `/profiles?q=&city=&school_id=` | | Search students (public cards) |
| GET | `/profiles/{id}` | | Public profile (+ connection status if logged in) |
| PATCH | `/profiles/me` | 🔒 | Update profile/situation → regenerates the roadmap |
| PUT | `/profiles/me/tags` | 🔒 | Replace all tags: `{tags: [{slug, intent}]}` |
| POST / DELETE | `/profiles/me/education[/{id}]` | 🔒 | Add/remove a school (adding a CURRENT turns the old CURRENT into PAST) |
| POST / DELETE | `/profiles/me/experiences[/{id}]` | 🔒 | Add/remove an experience |
| GET | `/tags` | | All tags |
| GET | `/roadmap` | 🔒 | Tasks (with guides and helpers) + progress |
| POST | `/roadmap/regenerate` | 🔒 | Re-run the rules; returns `changes: {added, removed}` |
| PATCH | `/roadmap/tasks/{id}` | 🔒 | `{status}` → task + new progress |
| GET | `/needs` | 🔒 | Needs with their weights + the user's primary need |
| GET | `/recommendations?need=` | 🔒 | Ranked people with `percent`, `reasons`, `connection` |
| GET | `/schools?q=&city=&country=&field=&level=&school_type=` | | Catalogue (filters) |
| GET | `/schools/facets` | | Values for the filter dropdowns |
| GET | `/schools/{id}` | | School + programmes + students (by status) + questions |
| GET | `/programmes?school_id=` · `/companies` | | Lists |
| GET | `/resources?kind=&country=&city=&category=&q=` | | Guides (a city filter also returns national guides) |
| GET | `/resources/{slug}` | | One guide |
| GET | `/questions?category=&status=&q=&school_id=&city=` | | Forum list |
| POST | `/questions` | 🔒 | Ask |
| GET | `/questions/{id}` | | Question + answers |
| POST | `/questions/{id}/answers` | 🔒 | Answer (`source_url` optional) |
| POST | `/questions/{id}/accept/{answer_id}` | 🔒 | Accept / un-accept (author only) |
| POST | `/answers/{id}/vote` | 🔒 | Toggle upvote |
| GET | `/connections` | 🔒 | `{incoming, outgoing, accepted}` |
| POST | `/connections` | 🔒 | `{recipient_id, message, need?}` |
| POST | `/connections/{id}/respond` | 🔒 | `{accept: bool}` (recipient only) |
| GET / POST | `/connections/{id}/messages` | 🔒 | Read / send (accepted connections only) |
| POST | `/submissions` | 🔒 | Propose a school/company/programme (returns detected duplicates) |
| GET | `/submissions/mine` | 🔒 | My contributions |
| GET | `/admin/submissions?status=PENDING` | 🛡️ | Queue (with duplicates for pending items) |
| POST | `/admin/submissions/{id}/approve` · `/reject` | 🛡️ | `{note}` |

Try it from a terminal:

```powershell
$t = (Invoke-RestMethod -Method Post http://localhost:8000/api/auth/login -ContentType "application/json" -Body '{"email":"alex@demo.student","password":"rennes2026"}').token
Invoke-RestMethod "http://localhost:8000/api/recommendations?need=housing" -Headers @{Authorization="Bearer $t"} | ConvertTo-Json -Depth 5
```

---

## 9. Frontend guide

**Stack:** React 18 + TypeScript + Vite 5 + Tailwind CSS v4 + React Router 6 + Leaflet (OpenStreetMap tiles).

### Pages and routes (`App.tsx`)

| Route | Page file | Main API calls |
| --- | --- | --- |
| `/` | `Landing.tsx` | — (public pitch page) |
| `/login` | `Login.tsx` | `/auth/demo-accounts`, `/auth/login` |
| `/home` | `Journey.tsx` (profile banner, my road past → now → next, the steps, my quests, level, about me) | `/auth/me` (via `useAuth`), `/roadmap`, `/roadmap/regenerate`, `/roadmap/tasks/{id}`, `/quests/mine`, `/me/rewards` |
| `/quests`, `/quests/new`, `/quests/:id` | `quests/QuestBoard.tsx`, `NewQuest.tsx`, `QuestDetail.tsx` | `/quests…` (see [QUESTS.md](QUESTS.md)) |
| `/chains`, `/chains/:id` | `quests/Chains.tsx` | `/chains…` |
| `/knowledge`, `/knowledge/:id` | `quests/Knowledge.tsx` | `/knowledge…`, `/reports` |
| `/rewards` | `quests/Rewards.tsx` | `/me/rewards`, `/rewards`, `/rewards/{id}/redeem` |
| `/people?need=` | `People.tsx` | `/needs`, `/recommendations`, `/profiles` |
| `/profile/:id` | `ProfilePage.tsx` | `/profiles/{id}` |
| `/profile/edit` | `EditProfile.tsx` | `/profiles/me…`, `/schools`, `/companies`, `/tags` |
| `/explore` | `Explore.tsx` | `/schools`, `/schools/facets` |
| `/schools/:id` | `SchoolPage.tsx` | `/schools/{id}` |
| `/community?ask=1&school=` | `Community.tsx` | `/questions` (the `ask=1` param opens the "Ask" form) |
| `/community/:id` | `QuestionPage.tsx` | `/questions/{id}`, answers, votes, accept |
| `/resources`, `/resources/:slug` | `Resources.tsx` | `/resources` |
| `/inbox?c=` | `Inbox.tsx` | `/connections`, messages |
| `/contribute` | `Contribute.tsx` | `/submissions`, `/submissions/mine` |
| `/admin` | `Admin.tsx` | `/admin/submissions…` (moderators only) |
| `/support` | `Support.tsx` | — (donation page) |

Everything except `/` and `/login` is wrapped in `RequireAuth` + `Layout` (top navigation in 4 groups,
sub-tabs when a group has several pages, mobile bottom bar, XP/coins pill, inbox badge, account menu, demo switcher, footer). Each page is
inside an `ErrorBoundary` keyed by the URL: if one page crashes, the navigation keeps working.

**Layout rule:** grids use shrinkable columns (`grid-cols-1`, `minmax(0,1fr)` in custom templates), otherwise
a long word or label can push a page wider than a phone screen. `main` clips horizontal overflow so stamps,
pins and animations never create a horizontal scrollbar.

### Shared components (`src/components/`)

| File | Contents |
| --- | --- |
| `ui.tsx` | `Avatar`, `PersonLine`, `Chip`, `ProgressRing`, `ScoreSticker`, `Loading`, `ErrorBox`, `Empty`, `PageHeader`, `Modal`, `ToastProvider` + `useToast()` |
| `Layout.tsx` | App shell (header, nav, footer, mobile nav) |
| `JourneyStep.tsx` | One roadmap step: checkbox, then everything that gets it done — quests (`quests/QuestRow.tsx`), helpers, a tip card, guides, "Ask the community" |
| `Matching.tsx` | `NeedPicker`, `RecommendationCard`, `RecommendationList` |
| `ConnectButton.tsx` | "Connect" button + message modal; shows "Request sent" / "Message" depending on status |
| `Journey.tsx` | Past → Present → Future timeline |
| `SchoolMap.tsx` | Leaflet map with emoji pins; `LocationPicker` (click to place a pin) |
| `Illustrations.tsx` | SVG logo, Rennes half-timbered houses, arrow doodle |

### Data loading pattern

```tsx
const { data, setData, error, loading, reload } = useApi<Roadmap>("/roadmap");
```

- `useApi(path)` fetches whenever `path` changes (pass `null` to skip).
- For actions, call `api(path, { method, body })` directly, then update `setData(...)` or call `reload()`.
- Errors are thrown as `ApiError` with a readable message (FastAPI validation errors are turned into text).
- The current user is `useAuth().user`; after changing the profile, call `setUser(updatedProfile)`.
- Types for every response live in `src/types/index.ts` — update them when you change the API.

### Design system — "travel notebook" (`src/index.css`)

The look is deliberately warm and not corporate: dotted paper background, black ink outlines, offset "sticker"
shadows, slightly tilted cards, washi tape, handwritten notes.

| Token / class | Use |
| --- | --- |
| Colours `paper`, `paper-2`, `ink`, `ink-soft`, `tomato`, `sun`, `mint`, `lilac`, `sky`, `pink` (+ `-soft` versions) | `bg-sun`, `text-tomato`, `bg-mint-soft`… |
| Fonts `font-display` (Bricolage Grotesque), `font-sans` (DM Sans), `.hand` (Caveat) | Headings, body, handwritten notes |
| `.card` / `.card-flat` / `.card-hover` | White outlined card with/without shadow, lift on hover |
| `.btn` + `.btn-sun` `.btn-ink` `.btn-mint` `.btn-tomato` `.btn-sm` | Pill buttons that "press down" |
| `.chip` | Small outlined label |
| `.input`, `.label` | Form fields |
| `.tape` (+ `--tape` colour), `.squiggle`, `.marker`, `.tilt-l`, `.tilt-r` | Decorations |
| `shadow-pop-sm`, `shadow-pop`, `shadow-pop-lg`, `animate-pop-in` | Shadows / entry animation |

Colour helpers (`COLOR_BG`, `NEED_META`, `QUESTION_CATEGORIES`, `STATUS_LABEL`…) are in `src/lib/meta.ts`.
Keep layouts working at phone width (375 px): the mobile bottom bar appears below the `lg` breakpoint.

---

### Languages (FR / EN)

The site is in French and English (switch in the header and on the landing page; the choice is remembered,
French browsers start in French).

- **Frontend:** every visible string goes through `t("English text")` from `src/lib/i18n.tsx`; the English text
  is the key and `src/lib/fr.ts` holds the French. Placeholders: `t("{n} steps left", { n })`; plurals:
  `plural(n, "{n} step", "{n} steps")`; dates: `toLocaleDateString(dateLocale(), …)`. Label tables
  (`lib/meta.ts`, `lib/quests.ts`) use getters, so `NEED_META.housing.label` is already translated.
  A missing French entry falls back to English; in development, `window.__missingFr` lists them.
- **Backend:** the browser sends `X-Lang`. Texts the API writes itself are bilingual in `app/i18n.py`: roadmap
  steps (`TASKS_FR`), categories, matching reasons (`REASONS`), demo blurbs. Routes take
  `lang: str = Depends(get_lang)`; deep helpers use `i18n.current_lang()` (set per request by a middleware).
- Content written by students (quests, forum, bios) and the long guides are shown as written.

### The roadmap, A to Z

`services/phases.py` puts every step in one of four phases — **A** *Before you leave*, **B** *Arrival week*,
**C** *First month*, **D** *Settled in* — and lists prerequisites (`AFTER`: e.g. the CAF comes after housing and
the bank). `GET /api/roadmap` returns `phases` (counts, `done` / `current` / `upcoming`) and, per step, `phase`
and `after`. The journey page draws them as a timeline; the current phase is open on its next step, and a last
stage **E** *Explore & join in* leads to Explore and Quests.

## 10. Demo data

`backend/database/demo/` contains the SQL that loads the demo. Students, companies, questions and
messages are fictional. Schools are real institutions with simplified programme names and approximate coordinates.

| SQL file | Contents |
| --- | --- |
| [`01_catalog.sql`](../backend/database/demo/01_catalog.sql) | Tags, schools, programmes and companies |
| [`02_profiles.sql`](../backend/database/demo/02_profiles.sql) | Accounts, education and work records, and profile tags |
| [`03_roadmap_and_resources.sql`](../backend/database/demo/03_roadmap_and_resources.sql) | Task templates, eligibility rules and guides |
| [`04_community.sql`](../backend/database/demo/04_community.sql) | Questions, answers, votes, contacts, messages and contributions |
| [`05_roadmap_progress.sql`](../backend/database/demo/05_roadmap_progress.sql) | Alex’s initial task progress |

`app/bootstrap.py` creates the tables from the SQLAlchemy models. If there are zero profiles, it loads the
first four scripts, generates tasks with the same roadmap service used by the API, and applies the final
script. The schema and demo data are loaded in one transaction. A failed load rolls back so the next
startup can retry. Once profiles exist, subsequent startups preserve the existing data.

The loader reads UTF-8 SQL with one statement ending in a semicolon per statement block. An
`INSERT ... RETURNING id` preceded by `-- capture: school_ensai` exposes its generated ID as
`:school_ensai` in later statements. Use this for foreign keys. `:seeded_at` and
`:hours_ago_<N>` express times relative to the load; `:password_hash` is computed with the
application’s password hasher. JSON columns take JSON literals inside SQL strings. Double apostrophes
inside SQL strings, for example `'Alex''s guide'`.

Run `python -m app.seed` from `backend/` to reload after editing a fixture. That command drops and
recreates the app tables in the database selected by `DATABASE_URL`. Use a disposable demo database.

| Person | Situation | Role in the story |
| --- | --- | --- |
| Alex 🦊 | Montréal → ENSAI, before arrival, visa, housing needed; targets the Data Science & ML master at Université de Rennes | Main character; has an incoming request from Mateo and a conversation with Hugo |
| Sarah 🐙 | ENSAI 2nd year, Rennes, housing found, 90 XP from completed quests | Housing match, answered the housing question |
| Lina 🐻 | From Québec, Sciences Po Rennes, settled | Shares Alex’s country of origin |
| Yasmine 🌵 | From Morocco, Université de Rennes | Paperwork expert, accepted answer on CAF |
| Hugo 🐧 | In Alex's target master | Top orientation match |
| Chloé 🦉 | ENSAI 3rd year, two internships | Top internship match for Mateo |
| Kwame 🦁 | From Ghana, Rennes School of Business, internship found | Internship + paperwork helper |
| Mateo 🐢 | Spanish Erasmus at INSA, looking for an internship | Second demo account (different roadmap) |
| Inès 🐝 | Rennes 2 | Student-life/housing helper, different school |
| Théo 🐳 | ENSAI alumnus living in **Paris** | Shows that a helper in another city ranks lower |
| Camille 🛡️ | Moderator | Moderation demo |

Also seeded: 11 schools (6 in Rennes + their students' previous universities abroad), 4 fictional companies,
13 task templates, 12 guides, 5 questions with answers and votes, 2 pending submissions (a fictional company and
the "INSA de Rennes" duplicate). After the seed, Alex's "Confirm your admission" task is done and "Prepare your
student visa application" is in progress.

**Before a public demo:** the administrative guides summarise real procedures but were **not verified**
(`last_verified` is empty, the UI shows "not verified yet"). Check each official link and step, then set
`last_verified` as an ISO date in the relevant `resources` row in `03_roadmap_and_resources.sql`.

---

## 11. Recipes: how do I…?

### Rename the app
- Frontend: `APP_NAME` and `APP_TAGLINE` in `frontend/src/config.ts` (everything else reads from there), plus the
  `<title>` in `frontend/index.html` (the browser tab shows it briefly before React loads).
- Backend: set the `APP_NAME` environment variable.
- Search for leftovers with `git grep -i globalstudent`.

### Add a roadmap task
Insert a row into `task_templates` in `03_roadmap_and_resources.sql`.

```sql
INSERT INTO task_templates
    (key, title, description, category, conditions, need, resource_slugs, sort_order, due_in_days)
VALUES
    ('get_phone_plan', 'Get a French phone number', 'Get a local contact number.', 'Money',
     '{"is_international": [true], "arrival_stage": ["before_arrival", "just_arrived"]}',
     'student_life', '["rennes-city-guide"]', 45, NULL);
```

The API uses `CATEGORY_META` in `services/roadmap.py` for the emoji and the frontend uses
`TASK_CATEGORY_COLOR` in `frontend/src/lib/meta.ts` for the colour. Reset the demo to try the new task.

### Add a guide

Insert a row into `resources` in `03_roadmap_and_resources.sql`. Use a unique `slug` and one of
`city_guide`, `admin_guide` or `housing` as the `kind`. To show it on the roadmap, include its slug
in a template’s `resource_slugs` JSON array. Reset the demo to load the guide.

### Add a field to the profile
1. `models.py` — add the column to `Profile`.
2. `schemas.py` — add it to `ProfileUpdate` if users can edit it.
3. `serializers.py` — add it to `profile_full` (only if it may be public!).
4. `frontend/src/types/index.ts` — add it to `Profile`; show/edit it in `ProfilePage.tsx` / `EditProfile.tsx`.
5. **Reseed** (there are no migrations yet — see §13).
6. To use it in rules, add it to `_facts()` in `services/checklist.py`; to use it in matching, add a signal in
   `_signals()` and a weight in `WEIGHTS`.

### Change the matching
Edit `WEIGHTS` (keep each need summing to 1) or add a signal in `_signals()` with a clear `reason` text. Run the
tests: `test_housing_matching_ranks_sarah_first_with_reasons` and `test_two_profiles_get_different_recommendations`
protect the demo story — if you change the story on purpose, update them.

### Add a new need (e.g. "health")
Add a `need` tag in `01_catalog.sql`, add the need to `NEEDS` and `WEIGHTS` (matching), and to `NEED_META`
(frontend `meta.ts`), plus the `SIGNAL_LABEL` entries in `People.tsx` if you add new signals.
If it needs a forum category, also extend `QuestionIn.category` (`schemas.py`) and `QUESTION_CATEGORIES`.

### Add an endpoint
Declare the route in `routers/`, validate its input with a Pydantic schema and inject the actor with
`get_current_user` or `require_admin` as needed. Put the use case in `services/` and its queries in
`dao/`. Use `serializers.py` for response fields, then update the frontend API type and test the route.

### Use PostgreSQL / Supabase
`pip install "psycopg[binary]"`, then set
`DATABASE_URL=postgresql+psycopg://user:password@host:5432/dbname` and start the backend: tables are created and
seeded automatically when the database is empty.

### Deploy as one service
`npm run build` in `frontend/`, then run the backend (e.g. `uvicorn app.main:app --host 0.0.0.0 --port 8000`)
on any Python host: it serves both the API and the built site. Set `CORS_ORIGINS` only if the frontend is
hosted elsewhere.

---

## 12. Team conventions

- `main` must always work. One short branch per feature (`feature/matching`, `feature/explore`…), small PRs.
- Don't change the data model or API contracts without telling the team; update `types/index.ts` in the same PR.
- Run `pytest` and `npx tsc -b` before pushing.
- Security rules (from the plan): never expose secret keys in the frontend; never trust a user id sent by the
  browser; protect admin actions server-side; don't present admin guides as official advice without checking
  sources; don't store passports, residence permits or other sensitive documents.
- Demo data stays fictional.

---

## 13. Known limitations and gaps vs. the plan

| Plan says | Prototype does | Why / next step |
| --- | --- | --- |
| PostgreSQL / Supabase | SQLite by default (PostgreSQL works via `DATABASE_URL`) | Zero setup for everyone |
| Alembic migrations | `create_all` + reseed | Fine while data is fake; add Alembic before real users |
| Supabase Auth (JWT) | Demo login with server-side session tokens | Swap `security.py` later |
| `models/`, `schemas/` folders; controllers/services/repositories layers | One `models.py`, one `schemas.py`; routers talk to the ORM directly, logic in `services/` | Smaller codebase for a hackathon; split when it grows |
| Listings (buy/sell, flatshare) — P1 in the design doc | Not implemented | Out of the demo scope |
| Real-time chat, notifications, reputation, blocking/reporting | Not implemented (stored messages only) | "Future version" column of the MVP table |
| Admin guides with a verification date | Content written, **not verified** | Verify before the demo (§10) |
| Attendance verification | Flag exists, always false | Separate process to design |

Other limits: no pagination (fine for demo volumes), the map needs internet for OpenStreetMap tiles, and Google
Fonts are loaded from the internet (system fonts are used offline).

---

## 14. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `node`/`npm` not recognised right after installing Node | Open a new terminal (PATH is refreshed), or run `"C:\Program Files\nodejs\npm.cmd"` directly. |
| `npm install` very slow | The folder is in OneDrive: pause OneDrive sync, or clone outside OneDrive. |
| Frontend shows "Request failed (500)" / network errors | The backend isn't running on port 8000. |
| Error about a missing column / table after pulling | The models changed: run `python -m app.seed` (no migrations yet). |
| Suddenly sent back to the login page | The database was reset, so your token no longer exists — log in again. |
| `database is locked` when reseeding | Stop the backend server, reseed, start it again. |
| Port 8000 or 5173 already in use | Stop the other process, or use `--port 8001` (then update the proxy in `vite.config.ts`). |
| A folder called `lib/` is not committed | The Python `.gitignore` template ignores `lib/`; `frontend/src/lib/` is explicitly re-included. Add a similar `!path/` line for any new `lib` folder. |
| Map is grey | No internet access for the tiles. |

---

## 15. Glossary

| Term | Meaning |
| --- | --- |
| **Need** | What the student needs help with right now: housing, administration (paperwork), orientation, internship, student life. Drives matching. |
| **Intent** | How a student describes a topic in their profile. Current choices are `SEEKING` and `INTERESTED_IN`. Older records can contain `CAN_HELP`. |
| **Education record** | A profile ↔ school link with status `PAST` / `CURRENT` / `TARGET`. |
| **Task template / user task** | A roadmap rule / the task it created for one user. |
| **Signal / weight** | A matching criterion between 0 and 1 / how much it counts for a given need. |
| **Submission** | A proposed school, company or programme waiting for moderation. |
| **Accepted answer** | The answer the question's author marked as the one that solved it (→ question SOLVED). |
| **Connection** | A contact request between two students; once accepted it holds the conversation. |
| **Seed** | The script that recreates the database with the demo data. |
| **VLS-TS, CAF, CVEC, Visale, RIB** | French student procedures: long-stay student visa; housing allowance agency; student life contribution; free rent guarantee; bank account details. |
