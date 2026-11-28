from fastapi import APIRouter, Depends, Header
from sqlalchemy.orm import Session

from ..database import get_db
from ..i18n import get_lang
from ..models import Profile
from ..schemas import LoginIn
from ..security import get_current_user
from ..services import auth as service

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.get("/demo-accounts")
def demo_accounts(db: Session = Depends(get_db), lang: str = Depends(get_lang)):
    return service.demo_accounts(db=db, lang=lang)


@router.post("/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    return service.login(body=body, db=db)


@router.post("/logout")
def logout(authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    return service.logout(authorization=authorization, db=db)


@router.get("/me")
def me(user: Profile = Depends(get_current_user)):
    return service.me(user=user)
