"""FastAPI entry point — a modular monolith (one API, one database, one frontend)."""
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exception_handlers import http_exception_handler
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from . import i18n
from .bootstrap import initialize_database
from .routers import (
    auth,
    checklist,
    connections,
    profiles,
    questions,
    recommendations,
    quests,
    resources,
    schools,
    submissions,
)
from .services.errors import ServiceError

APP_NAME = os.getenv("APP_NAME", "GlobalStudent")
FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    yield


app = FastAPI(title=f"{APP_NAME} API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_language(request: Request, call_next):
    """X-Lang (en | fr) for the whole request; see app/i18n.py."""
    token = i18n.set_request_lang(request.headers.get("x-lang"))
    try:
        return await call_next(request)
    finally:
        i18n.reset_request_lang(token)


@app.exception_handler(ServiceError)
async def handle_service_error(request: Request, error: ServiceError):
    return await http_exception_handler(request, HTTPException(error.status_code, error.detail))


for r in (auth, profiles, checklist, recommendations, schools, resources, questions, connections, submissions, quests):
    app.include_router(r.router)


@app.get("/api/health")
def health():
    return {"ok": True, "app": APP_NAME}


# Serve the built frontend (npm run build) so the whole app deploys as one service.
if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(404, "Not found.")
        file = (FRONTEND_DIST / full_path).resolve()
        if full_path and file.is_file() and file.is_relative_to(FRONTEND_DIST.resolve()):
            return FileResponse(file)
        return FileResponse(FRONTEND_DIST / "index.html")
