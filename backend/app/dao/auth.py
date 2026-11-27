from sqlalchemy.orm import Session

from ..models import AuthSession


def get_session(db: Session, token: str) -> AuthSession | None:
    return db.get(AuthSession, token)


def add_session(db: Session, token: str, profile_id: int) -> None:
    db.add(AuthSession(token=token, profile_id=profile_id))


def delete_session(db: Session, session: AuthSession) -> None:
    db.delete(session)
