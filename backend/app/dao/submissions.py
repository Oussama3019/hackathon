from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Submission


def get(db: Session, submission_id: int) -> Submission | None:
    return db.get(Submission, submission_id)


def for_submitter(db: Session, profile_id: int) -> list[Submission]:
    statement = select(Submission).filter_by(submitter_id=profile_id).order_by(Submission.created_at.desc())
    return list(db.scalars(statement))


def by_status(db: Session, status: str) -> list[Submission]:
    statement = select(Submission).filter_by(status=status).order_by(Submission.created_at.desc())
    return list(db.scalars(statement))


def other_pending(db: Session, kind: str, submission_id: int) -> list[Submission]:
    statement = select(Submission).where(
        Submission.kind == kind, Submission.status == "PENDING", Submission.id != submission_id,
    )
    return list(db.scalars(statement))


def add(db: Session, submission: Submission) -> None:
    db.add(submission)
