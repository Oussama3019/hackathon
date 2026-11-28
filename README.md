# GlobalStudent

**Every student has a journey. No student should walk it alone.**

GlobalStudent is a student community prototype that helps students navigate a new city, find practical resources, and learn from students who have already made the journey. Its handover feature connects students who are leaving with students who are arriving, so rooms, belongings, advice, and local knowledge can be passed on.

The demo uses fictional students and data. It is a hackathon prototype, not a production service.

## Features

- A personalised student journey and arrival checklist.
- Student profiles and contextual recommendations.
- Handovers between students leaving and arriving.
- Community questions, quests, and knowledge sharing.
- School discovery and practical city resources.

## Requirements

- Python 3.11 or newer.
- Node.js 20 or newer and npm.

## Run locally

Open two terminals from the repository folder. Start the API first:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

In the second terminal, start the web app:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The API and interactive API documentation are available at http://localhost:8000 and http://localhost:8000/docs.

On first API startup, the app creates a local SQLite database and loads the demo data. Subsequent starts keep the existing database and progress.

## Demo accounts

All demo accounts use the password `rennes2026`.

| Account | Demo scenario |
| --- | --- |
| `alex@demo.student` | Arrives in Rennes and is looking for housing |
| `sarah@demo.student` | Leaves Rennes and offers a room and advice |
| `mateo@demo.student` | Looks for an internship |
| `camille@demo.student` | Reviews community contributions |

The `handover` branch includes the handover demo. Sign in as Alex to see matching students who are leaving.

## Project guides

- [Backend setup and API](backend/README.md)
- [Frontend setup](frontend/README.md)
- [Handover demo](docs/HANDOVER.md)
- [Team onboarding](docs/ONBOARDING.md)

## Project layout

```text
backend/    FastAPI API, SQLAlchemy models, SQLite demo data
frontend/   React and TypeScript app, built with Vite
docs/       Product, architecture, and onboarding guides
```
