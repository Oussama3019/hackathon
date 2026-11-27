from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..models import Connection, Message


def _between(first_id: int, second_id: int):
    return or_(
        (Connection.requester_id == first_id) & (Connection.recipient_id == second_id),
        (Connection.requester_id == second_id) & (Connection.recipient_id == first_id),
    )


def for_profile(db: Session, profile_id: int) -> list[Connection]:
    statement = select(Connection).where(
        or_(Connection.requester_id == profile_id, Connection.recipient_id == profile_id)
    ).order_by(Connection.created_at.desc())
    return list(db.scalars(statement))


def latest_between(db: Session, first_id: int, second_id: int) -> Connection | None:
    statement = select(Connection).where(_between(first_id, second_id))
    return db.scalar(statement.order_by(Connection.created_at.desc()).limit(1))


def active_between(db: Session, first_id: int, second_id: int) -> Connection | None:
    statement = select(Connection).where(
        _between(first_id, second_id), Connection.status.in_(["PENDING", "ACCEPTED"])
    )
    return db.scalar(statement.limit(1))


def get(db: Session, connection_id: int) -> Connection | None:
    return db.get(Connection, connection_id)


def add(db: Session, connection: Connection) -> None:
    db.add(connection)


def add_message(db: Session, message: Message) -> None:
    db.add(message)
