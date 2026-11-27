from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..models import Answer, Question, Vote


def get(db: Session, question_id: int) -> Question | None:
    return db.get(Question, question_id)


def search(
    db: Session, category: str | None = None, status: str | None = None, q: str | None = None,
    school_id: int | None = None, city: str | None = None,
) -> list[Question]:
    statement = select(Question)
    if category:
        statement = statement.where(Question.category == category)
    if status == "SOLVED":
        statement = statement.where(Question.accepted_answer_id.is_not(None))
    elif status == "UNSOLVED":
        statement = statement.where(Question.accepted_answer_id.is_(None))
    if q:
        like = f"%{q}%"
        statement = statement.where(or_(Question.title.ilike(like), Question.body.ilike(like)))
    if school_id:
        statement = statement.where(Question.school_id == school_id)
    if city:
        statement = statement.where(Question.city.ilike(city))
    return list(db.scalars(statement.order_by(Question.created_at.desc())))


def accepted_answer_counts(db: Session, category: str) -> dict[int, int]:
    statement = (
        select(Answer.author_id, func.count())
        .join(Question, Question.accepted_answer_id == Answer.id)
        .where(Question.category == category)
        .group_by(Answer.author_id)
    )
    return {author_id: count for author_id, count in db.execute(statement)}


def add(db: Session, question: Question) -> None:
    db.add(question)


def get_answer(db: Session, answer_id: int) -> Answer | None:
    return db.get(Answer, answer_id)


def add_answer(db: Session, answer: Answer) -> None:
    db.add(answer)


def get_vote(db: Session, answer_id: int, profile_id: int) -> Vote | None:
    return db.scalar(select(Vote).filter_by(answer_id=answer_id, profile_id=profile_id))


def add_vote(db: Session, vote: Vote) -> None:
    db.add(vote)


def delete_vote(db: Session, vote: Vote) -> None:
    db.delete(vote)
