"""Demo login, password verification and opaque bearer sessions."""
import hashlib
import hmac
import secrets

from sqlalchemy.orm import Session

from .. import i18n
from .. import serializers as ser
from ..dao import auth as sessions, profiles
from ..models import Profile
from ..schemas import LoginIn
from .errors import ServiceError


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


def current_profile(db: Session, authorization: str | None) -> Profile | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization[7:].strip()
    session = sessions.get_session(db, token) if token else None
    return session.profile if session else None


# Demo accounts shown on the login page (all seeded with the same demo password).
DEMO_ACCOUNTS = [
    ("alex@demo.student", "Incoming ENSAI student, looking for housing in Rennes"),
    ("mateo@demo.student", "Erasmus student at INSA, looking for an internship"),
    ("sarah@demo.student", "2nd-year ENSAI student, settled in Rennes"),
    ("camille@demo.student", "Moderator: reviews community contributions"),
]
DEMO_PASSWORD = "rennes2026"


def demo_accounts(db: Session, lang: str = "en"):
    out = []
    for email, blurb in DEMO_ACCOUNTS:
        p = profiles.by_email(db, email)
        if p:
            text = i18n.DEMO_BLURBS_FR.get(email, blurb) if lang == "fr" else blurb
            out.append({"email": email, "blurb": text, "profile": ser.profile_card(p)})
    return {"accounts": out, "password": DEMO_PASSWORD}


def login(body: LoginIn, db: Session):
    user = profiles.by_email(db, body.email.strip().lower())
    if not user or not verify_password(body.password, user.password_hash):
        raise ServiceError(401, "Wrong email or password.")
    token = secrets.token_urlsafe(32)
    sessions.add_session(db, token, user.id)
    db.commit()
    return {"token": token, "user": ser.profile_full(user, include_private=True)}


def logout(authorization: str | None, db: Session):
    if authorization and authorization.lower().startswith("bearer "):
        session = sessions.get_session(db, authorization[7:].strip())
        if session:
            sessions.delete_session(db, session)
            db.commit()
    return {"ok": True}


def me(user: Profile):
    return ser.profile_full(user, include_private=True)
