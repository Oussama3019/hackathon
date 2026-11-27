"""KnowledgeService: turn a completed quest into a reusable knowledge card (spec §5).

A card separates three kinds of information so readers know how far to trust it:
personal experience, community recommendations and official external resources.
"""
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import quests as dao
from ..models import KnowledgeCard, KnowledgeContributor, Profile, Quest, now
from ..schemas import KnowledgeIn, KnowledgeTipIn
from . import rewards
from .errors import ServiceError


def card_brief(c: KnowledgeCard) -> dict:
    return {
        "id": c.id,
        "title": c.title,
        "summary": c.summary,
        "city": c.city,
        "category": c.category,
        "kind": c.kind,
        "published_at": c.published_at.isoformat() if c.published_at else None,
        "last_reviewed_at": c.last_reviewed_at.isoformat() if c.last_reviewed_at else None,
        "contributors": [ser.profile_card(x.profile) for x in c.contributors],
        "source_quest": {"id": c.source_quest.id, "title": c.source_quest.title} if c.source_quest else None,
        "tips_count": len((c.content or {}).get("tips", [])),
    }


def card_full(c: KnowledgeCard) -> dict:
    content = c.content or {}
    return {
        **card_brief(c),
        "experience": {"duration": content.get("duration", ""), "difficulties": content.get("difficulties", [])},
        "recommendations": {"advice": content.get("advice", []), "documents": content.get("documents", []),
                            "tips": content.get("tips", [])},
        "official": content.get("websites", []),
    }


def related(db: Session, quest: Quest, limit: int = 3) -> list[KnowledgeCard]:
    """Cards worth reading before/while doing a similar quest: same kind first, same city first."""
    cards = [c for c in dao.search_cards(db, category=quest.category) if c.source_quest_id != quest.id]
    cards.sort(key=lambda c: (c.kind != quest.kind, c.city.lower() != quest.city.lower()))
    return cards[:limit]


def _took_part(q: Quest, profile_id: int) -> bool:
    return (
        q.creator_id == profile_id
        or any(c.participant_id == profile_id and c.confirmation_status == "CONFIRMED" for c in q.completions)
        or any(c.participant_id == profile_id and c.status == "VERIFIED" for c in q.contributions)
    )


def write(quest_id: int, body: KnowledgeIn, db: Session, me: Profile) -> dict:
    q = dao.get(db, quest_id)
    if q is None:
        raise ServiceError(404, "Quest not found.")
    if q.status != "COMPLETED":
        raise ServiceError(409, "Knowledge cards are written once the quest is completed.")
    if not _took_part(q, me.id):
        raise ServiceError(403, "Only people who took part in the quest can write its card.")
    if dao.card_for_quest(db, q.id):
        raise ServiceError(409, "This quest already has a card: add your tip to it instead.")
    card = KnowledgeCard(
        source_quest_id=q.id, author_id=me.id, title=body.title.strip(), summary=body.summary.strip(),
        city=q.city, category=q.category, kind=q.kind, published_at=now(),
        content={
            "duration": body.duration.strip(),
            "advice": [x.strip() for x in body.advice if x.strip()],
            "difficulties": [x.strip() for x in body.difficulties if x.strip()],
            "documents": [x.strip() for x in body.documents if x.strip()],
            "websites": [{"label": w.label, "url": str(w.url)} for w in body.websites],
            "tips": [],
        },
    )
    card.contributors = [KnowledgeContributor(profile_id=me.id)]
    dao.add(db, card)
    db.flush()
    earned = rewards.award(db, me.id, "knowledge", f"knowledge:{card.id}", q.id)
    db.commit()
    db.refresh(card)
    return {"card": card_full(card), "earned": [earned] if earned else []}


def add_tip(card_id: int, body: KnowledgeTipIn, db: Session, me: Profile) -> dict:
    card = dao.get_card(db, card_id)
    if card is None:
        raise ServiceError(404, "Card not found.")
    if card.source_quest is None or not _took_part(card.source_quest, me.id):
        raise ServiceError(403, "Only people who took part in the quest can add to its card.")
    if any(x.profile_id == me.id for x in card.contributors):
        raise ServiceError(409, "You already contributed to this card.")
    content = dict(card.content or {})
    content["tips"] = [*content.get("tips", []), {"profile_id": me.id, "name": me.full_name, "text": body.text.strip()}]
    card.content = content  # reassign so the JSON column is saved
    card.contributors.append(KnowledgeContributor(profile_id=me.id))
    db.flush()
    earned = rewards.award(db, me.id, "knowledge", f"knowledge:{card.id}", card.source_quest_id)
    db.commit()
    db.refresh(card)
    return {"card": card_full(card), "earned": [earned] if earned else []}


def search(city: str | None, category: str | None, kind: str | None, q: str | None, db: Session) -> list[dict]:
    return [card_brief(c) for c in dao.search_cards(db, city=city, category=category, kind=kind, q=q)]


def get(card_id: int, db: Session) -> dict:
    card = dao.get_card(db, card_id)
    if card is None or card.publication_status != "PUBLISHED":
        raise ServiceError(404, "Card not found.")
    return card_full(card)
