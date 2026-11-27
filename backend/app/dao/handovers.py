"""Persistence for handovers (students who leave → students who arrive)."""
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..models import Arrival, Handover, HandoverItem, HandoverRequest

_LOAD = (
    selectinload(Handover.profile),
    selectinload(Handover.school),
    selectinload(Handover.items).selectinload(HandoverItem.requests).selectinload(HandoverRequest.profile),
    selectinload(Handover.items).selectinload(HandoverItem.taken_by),
)


def get(db: Session, handover_id: int) -> Handover | None:
    return db.scalar(select(Handover).options(*_LOAD).where(Handover.id == handover_id))


def for_profile(db: Session, profile_id: int) -> Handover | None:
    return db.scalar(select(Handover).options(*_LOAD).where(Handover.profile_id == profile_id))


def in_city(db: Session, city: str, since: date) -> list[Handover]:
    """Handovers in a city whose student has not left more than a few days ago."""
    statement = (
        select(Handover).options(*_LOAD)
        .where(Handover.city.ilike(city), Handover.leaving_on >= since)
        .order_by(Handover.leaving_on)
    )
    return list(db.scalars(statement))


def get_item(db: Session, item_id: int) -> HandoverItem | None:
    return db.get(HandoverItem, item_id)


def get_request(db: Session, request_id: int) -> HandoverRequest | None:
    return db.get(HandoverRequest, request_id)


def requests_by(db: Session, profile_id: int) -> list[HandoverRequest]:
    statement = (
        select(HandoverRequest).where(HandoverRequest.profile_id == profile_id)
        .order_by(HandoverRequest.created_at.desc())
    )
    return list(db.scalars(statement))


def arrival(db: Session, profile_id: int) -> Arrival | None:
    return db.scalar(select(Arrival).where(Arrival.profile_id == profile_id))


def add(db: Session, obj) -> None:
    db.add(obj)
