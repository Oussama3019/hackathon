"""Minimal, hackathon-grade authentication.

- Passwords are hashed with PBKDF2 (stdlib) — never stored in clear.
- The browser only holds an opaque random session token. The current user is ALWAYS
  derived server-side from that token, never from an id sent by the browser.
- Admin routes check the role server-side.

For production, swap this module for Supabase Auth (plan §8).
"""
import hashlib
import hmac
import secrets

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from .database import get_db
from .models import AuthSession, Profile

ITERATIONS = 120_000


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), ITERATIONS).hex()
    return f"pbkdf2${salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    try:
        _, salt, digest = stored.split("$")
    except ValueError:
        return False
    candidate = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), ITERATIONS).hex()
    return hmac.compare_digest(candidate, digest)


def create_session(db: Session, profile: Profile) -> str:
    token = secrets.token_urlsafe(32)
    db.add(AuthSession(token=token, profile_id=profile.id))
    db.commit()
    return token


def _token_from_header(authorization: str | None) -> str | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    return authorization[7:].strip()


def get_current_user(
    authorization: str | None = Header(default=None), db: Session = Depends(get_db)
) -> Profile:
    token = _token_from_header(authorization)
    session = db.get(AuthSession, token) if token else None
    if session is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please log in.")
    return session.profile


def get_optional_user(
    authorization: str | None = Header(default=None), db: Session = Depends(get_db)
) -> Profile | None:
    token = _token_from_header(authorization)
    session = db.get(AuthSession, token) if token else None
    return session.profile if session else None


def require_admin(user: Profile = Depends(get_current_user)) -> Profile:
    if user.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Moderators only.")
    return user
