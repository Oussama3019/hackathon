"""Persistence for the Quest System (quests, chains, knowledge, points, rewards, reports)."""
from datetime import datetime

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from ..models import (
    KnowledgeCard,
    PointTransaction,
    Quest,
    QuestChain,
    QuestParticipant,
    Report,
    Reward,
    RewardRedemption,
)

_QUEST_LOAD = (
    selectinload(Quest.creator),
    selectinload(Quest.participants).selectinload(QuestParticipant.profile),
    selectinload(Quest.completions),
    selectinload(Quest.contributions),
    selectinload(Quest.chain_items),
)


# ------------------------------------------------------------------ quests
def get(db: Session, quest_id: int) -> Quest | None:
    return db.get(Quest, quest_id)


def search(
    db: Session, category: str | None = None, kind: str | None = None, q: str | None = None,
    city: str | None = None, statuses: list[str] | None = None, creator_id: int | None = None,
    participant_id: int | None = None,
) -> list[Quest]:
    statement = select(Quest).options(*_QUEST_LOAD)
    if category:
        statement = statement.where(Quest.category == category)
    if kind:
        statement = statement.where(Quest.kind == kind)
    if q:
        like = f"%{q}%"
        statement = statement.where(or_(Quest.title.ilike(like), Quest.description.ilike(like), Quest.area.ilike(like)))
    if city:
        statement = statement.where(Quest.city.ilike(city))
    if statuses:
        statement = statement.where(Quest.status.in_(statuses))
    if creator_id:
        statement = statement.where(Quest.creator_id == creator_id)
    if participant_id:
        statement = statement.where(
            Quest.participants.any(
                (QuestParticipant.profile_id == participant_id) & (QuestParticipant.status != "LEFT")
            )
        )
    return list(db.scalars(statement.order_by(Quest.created_at.desc())))


def counts_by_kind(db: Session, statuses: list[str]) -> list[tuple[str, str, int]]:
    statement = (
        select(Quest.category, Quest.kind, func.count())
        .where(Quest.status.in_(statuses))
        .group_by(Quest.category, Quest.kind)
    )
    return list(db.execute(statement))


def add(db: Session, obj) -> None:
    db.add(obj)


def disputed(db: Session) -> list[Quest]:
    return list(db.scalars(select(Quest).options(*_QUEST_LOAD).where(Quest.status == "DISPUTED")))


# ------------------------------------------------------------------ chains
def chains(db: Session) -> list[QuestChain]:
    return list(db.scalars(select(QuestChain).order_by(QuestChain.created_at)))


def get_chain(db: Session, chain_id: int) -> QuestChain | None:
    return db.get(QuestChain, chain_id)


# ------------------------------------------------------------------ knowledge
def get_card(db: Session, card_id: int) -> KnowledgeCard | None:
    return db.get(KnowledgeCard, card_id)


def card_for_quest(db: Session, quest_id: int) -> KnowledgeCard | None:
    return db.scalar(select(KnowledgeCard).where(KnowledgeCard.source_quest_id == quest_id))


def search_cards(
    db: Session, city: str | None = None, category: str | None = None, kind: str | None = None,
    q: str | None = None,
) -> list[KnowledgeCard]:
    statement = select(KnowledgeCard).where(KnowledgeCard.publication_status == "PUBLISHED")
    if city:
        statement = statement.where(KnowledgeCard.city.ilike(city))
    if category:
        statement = statement.where(KnowledgeCard.category == category)
    if kind:
        statement = statement.where(KnowledgeCard.kind == kind)
    if q:
        like = f"%{q}%"
        statement = statement.where(or_(KnowledgeCard.title.ilike(like), KnowledgeCard.summary.ilike(like)))
    return list(db.scalars(statement.order_by(KnowledgeCard.published_at.desc())))


def cards_by_contributor(db: Session, profile_id: int) -> int:
    from ..models import KnowledgeContributor

    return db.scalar(select(func.count()).where(KnowledgeContributor.profile_id == profile_id)) or 0


# ------------------------------------------------------------------ points
def transaction_exists(db: Session, profile_id: int, currency: str, source_key: str) -> bool:
    statement = select(PointTransaction.id).where(
        PointTransaction.profile_id == profile_id,
        PointTransaction.currency == currency,
        PointTransaction.source_key == source_key,
    )
    return db.scalar(statement.limit(1)) is not None


def balance(db: Session, profile_id: int, currency: str) -> int:
    statement = select(func.coalesce(func.sum(PointTransaction.amount), 0)).where(
        PointTransaction.profile_id == profile_id, PointTransaction.currency == currency
    )
    return int(db.scalar(statement) or 0)


def completed_quest_xp(db: Session, profile_id: int | None = None) -> dict[int, int]:
    """XP actually paid for participation in completed quests, grouped by recipient."""
    statement = (
        select(PointTransaction.profile_id, func.sum(PointTransaction.amount))
        .join(Quest, Quest.id == PointTransaction.source_quest_id)
        .where(
            Quest.status == "COMPLETED",
            PointTransaction.currency == "XP",
            PointTransaction.source_key.not_like("knowledge:%"),
        )
        .group_by(PointTransaction.profile_id)
    )
    if profile_id is not None:
        statement = statement.where(PointTransaction.profile_id == profile_id)
    return {recipient: int(xp) for recipient, xp in db.execute(statement)}


def earned_since(db: Session, profile_id: int, currency: str, since: datetime) -> int:
    statement = select(func.coalesce(func.sum(PointTransaction.amount), 0)).where(
        PointTransaction.profile_id == profile_id,
        PointTransaction.currency == currency,
        PointTransaction.amount > 0,
        PointTransaction.created_at >= since,
    )
    return int(db.scalar(statement) or 0)


def transactions(db: Session, profile_id: int, limit: int = 30) -> list[PointTransaction]:
    statement = (
        select(PointTransaction)
        .where(PointTransaction.profile_id == profile_id)
        .order_by(PointTransaction.created_at.desc(), PointTransaction.id.desc())
        .limit(limit)
    )
    return list(db.scalars(statement))


def rewarded_transactions(db: Session, profile_id: int) -> list[PointTransaction]:
    statement = select(PointTransaction).where(
        PointTransaction.profile_id == profile_id, PointTransaction.currency == "XP", PointTransaction.amount > 0
    )
    return list(db.scalars(statement))


# ------------------------------------------------------------------ rewards shop
def rewards(db: Session) -> list[Reward]:
    return list(db.scalars(select(Reward).where(Reward.active.is_(True)).order_by(Reward.coin_cost)))


def get_reward(db: Session, reward_id: int) -> Reward | None:
    return db.get(Reward, reward_id)


def redemptions(db: Session, profile_id: int) -> list[RewardRedemption]:
    statement = (
        select(RewardRedemption)
        .where(RewardRedemption.profile_id == profile_id)
        .order_by(RewardRedemption.redeemed_at.desc())
    )
    return list(db.scalars(statement))


# ------------------------------------------------------------------ reports
def open_reports(db: Session) -> list[Report]:
    return list(db.scalars(select(Report).where(Report.status == "OPEN").order_by(Report.created_at.desc())))


def get_report(db: Session, report_id: int) -> Report | None:
    return db.get(Report, report_id)
