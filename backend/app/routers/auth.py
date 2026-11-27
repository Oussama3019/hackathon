from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..database import get_db
from ..models import AuthSession, Profile
from ..schemas import LoginIn
from ..security import create_session, get_current_user, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Demo accounts shown on the login page (all seeded with the same demo password).
DEMO_ACCOUNTS = [
    ("alex@demo.student", "Incoming ENSAI student, looking for housing in Rennes"),
    ("mateo@demo.student", "Erasmus student at INSA, looking for an internship"),
    ("sarah@demo.student", "2nd-year ENSAI student, settled in Rennes"),
    ("camille@demo.student", "Moderator: reviews community contributions"),
]
DEMO_PASSWORD = "rennes2026"


@router.get("/demo-accounts")
def demo_accounts(db: Session = Depends(get_db)):
    out = []
    for email, blurb in DEMO_ACCOUNTS:
        p = db.query(Profile).filter_by(email=email).first()
        if p:
            out.append({"email": email, "blurb": blurb, "profile": ser.profile_card(p)})
    return {"accounts": out, "password": DEMO_PASSWORD}


@router.post("/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.query(Profile).filter(Profile.email == body.email.strip().lower()).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password.")
    token = create_session(db, user)
    return {"token": token, "user": ser.profile_full(user, include_private=True)}


@router.post("/logout")
def logout(authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    if authorization and authorization.lower().startswith("bearer "):
        session = db.get(AuthSession, authorization[7:].strip())
        if session:
            db.delete(session)
            db.commit()
    return {"ok": True}


@router.get("/me")
def me(user: Profile = Depends(get_current_user)):
    return ser.profile_full(user, include_private=True)
