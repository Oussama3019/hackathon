"""Recommendation responses with contact status."""
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..models import Profile
from . import matching
from .connections import connection_status
from .errors import ServiceError


def needs(me: Profile):
    return {
        "needs": [{"key": k, **v, "weights": matching.WEIGHTS[k]} for k, v in matching.NEEDS.items()],
        "primary": matching.primary_need(me),
    }


def recommendations(need: str | None, db: Session, me: Profile, lang: str = "en"):
    need = need or matching.primary_need(me)
    if need not in matching.NEEDS:
        raise ServiceError(422, "Unknown need.")
    results = matching.recommend(db, me, need, lang=lang)
    return {
        "need": need,
        "results": [
            {
                "profile": ser.profile_card(r["profile"]),
                "score": r["score"],
                "quest_xp": r["quest_xp"],
                "percent": round(r["score"] * 100),
                "reasons": r["reasons"],
                "connection": connection_status(db, me, r["profile_id"]),
            }
            for r in results
        ],
    }
