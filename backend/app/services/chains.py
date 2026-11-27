"""QuestChainService: individual quests grouped into a larger collective journey (spec §4).

MVP: an ordered list of quests (no dependency graph). Each quest keeps its own
category, lifecycle and rewards; the chain only shows the journey and its progress.
"""
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import quests as dao
from ..models import Profile, QuestChain
from ..schemas import ChainIn, ChainQuestIn
from . import quests as quest_service
from .errors import ServiceError


def _progress(chain: QuestChain) -> dict:
    total = len(chain.items)
    done = sum(1 for i in chain.items if i.quest.status == "COMPLETED")
    return {"done": done, "total": total, "percent": round(100 * done / total) if total else 0}


def _contributors(chain: QuestChain) -> list[dict]:
    people = {}
    for item in chain.items:
        q = item.quest
        people[q.creator_id] = q.creator
        for p in q.participants:
            if p.status == "JOINED":
                people[p.profile_id] = p.profile
    return [ser.profile_card(p) for p in people.values()]


def chain_brief(chain: QuestChain) -> dict:
    return {
        "id": chain.id, "title": chain.title, "description": chain.description, "city": chain.city,
        "emoji": chain.emoji, "status": chain.status, "creator": ser.profile_card(chain.creator),
        "progress": _progress(chain),
        "stops": [{"position": i.position, "title": i.quest.title, "category": i.quest.category,
                   "status": quest_service.effective_status(i.quest)} for i in chain.items],
        "contributors_count": len(_contributors(chain)),
    }


def list_chains(db: Session) -> list[dict]:
    return [chain_brief(c) for c in dao.chains(db) if c.status != "ARCHIVED"]


def get_chain(chain_id: int, db: Session, me: Profile | None) -> dict:
    chain = dao.get_chain(db, chain_id)
    if chain is None:
        raise ServiceError(404, "Quest chain not found.")
    items = [{"position": i.position, "quest": quest_service.quest_card(i.quest, me)} for i in chain.items]
    next_stop = next((i for i in items if i["quest"]["status"] not in ("COMPLETED", "CANCELLED", "EXPIRED")), None)
    return {**chain_brief(chain), "items": items, "contributors": _contributors(chain),
            "next_position": next_stop["position"] if next_stop else None}


def create(body: ChainIn, db: Session, me: Profile) -> dict:
    chain = QuestChain(creator_id=me.id, title=body.title.strip(), description=body.description.strip(),
                       city=body.city.strip(), emoji=body.emoji or "🧭")
    dao.add(db, chain)
    db.commit()
    db.refresh(chain)
    return get_chain(chain.id, db, me)


def add_quest(chain_id: int, body: ChainQuestIn, db: Session, me: Profile) -> dict:
    quest = dao.get(db, body.quest_id)
    if quest is None:
        raise ServiceError(404, "Quest not found.")
    quest_service.attach_to_chain(db, quest, chain_id, me)
    db.commit()
    return get_chain(chain_id, db, me)
