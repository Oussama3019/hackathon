from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..database import get_db
from ..models import Profile
from ..security import get_current_user
from ..services import matching
from .profiles import connection_status

router = APIRouter(prefix="/api", tags=["matching"])


@router.get("/needs")
def needs(me: Profile = Depends(get_current_user)):
    return {
        "needs": [{"key": k, **v, "weights": matching.WEIGHTS[k]} for k, v in matching.NEEDS.items()],
        "primary": matching.primary_need(me),
    }


@router.get("/recommendations")
def recommendations(need: str | None = None, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    need = need or matching.primary_need(me)
    if need not in matching.NEEDS:
        raise HTTPException(422, "Unknown need.")
    results = matching.recommend(db, me, need)
    return {
        "need": need,
        "results": [
            {
                "profile": ser.profile_card(r["profile"]),
                "score": r["score"],
                "percent": round(r["score"] * 100),
                "reasons": r["reasons"],
                "connection": connection_status(db, me, r["profile_id"]),
            }
            for r in results
        ],
    }
