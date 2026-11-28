from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..i18n import get_lang
from ..models import Profile
from ..security import get_current_user
from ..services import recommendations as service

router = APIRouter(prefix="/api", tags=["matching"])


@router.get("/needs")
def needs(me: Profile = Depends(get_current_user)):
    return service.needs(me=me)


@router.get("/recommendations")
def recommendations(need: str | None = None, db: Session = Depends(get_db), me: Profile = Depends(get_current_user),
                    lang: str = Depends(get_lang)):
    return service.recommendations(need=need, db=db, me=me, lang=lang)
