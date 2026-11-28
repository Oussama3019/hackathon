# Backend

FastAPI API for GlobalStudent. It handles authentication, profiles, student journeys, recommendations, handovers, quests, and community features. SQLite is used by default for local development.

## Requirements

- Python 3.11 or newer.

## Install and run

From the repository root, run:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

The API is at http://localhost:8000. Interactive documentation is at http://localhost:8000/docs. The Vite frontend proxies `/api` requests to port 8000 by default.

At first startup, the API creates the database at `backend/globalstudent.db` and loads demo data. Existing data is kept on later starts.

## Demo data

Demo accounts share the password `rennes2026`. For the handover scenario, sign in as `alex@demo.student` to see incoming student Alex matched with students leaving Rennes.

To reset the configured database and reload all demo data, run this only when resetting demo data is intended:

```powershell
.\.venv\Scripts\python.exe -m app.seed
```

## Configuration

Set `DATABASE_URL` before starting the API to use a different database. SQLite is the default. A PostgreSQL connection requires the matching SQLAlchemy driver to be installed. `CORS_ORIGINS` can be set to a comma-separated list of allowed browser origins.

## Code map

- `app/main.py` creates the FastAPI app, registers routes, and initializes the database.
- `app/routers/` contains HTTP endpoints.
- `app/services/` contains business rules and workflows.
- `app/dao/` contains database queries.
- `app/models.py` and `app/schemas.py` define database models and API schemas.
- `database/demo/` contains SQL fixtures for the fictional demo.
