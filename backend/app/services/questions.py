"""Forum questions, answers and voting rules."""
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import catalog, questions
from ..models import Answer, Profile, Question, Vote
from ..schemas import AnswerIn, QuestionIn
from .errors import ServiceError


def _load(db: Session, qid: int) -> Question:
    q = questions.get(db, qid)
    if q is None:
        raise ServiceError(404, "Question not found.")
    return q


def list_questions(
    category: str | None,
    status: str | None,
    q: str | None,
    school_id: int | None,
    city: str | None,
    db: Session,
):
    return [ser.question_brief(x) for x in questions.search(db, category, status, q, school_id, city)]


def create_question(body: QuestionIn, db: Session, me: Profile):
    if body.school_id is not None and catalog.get_school(db, body.school_id) is None:
        raise ServiceError(422, "Unknown school.")
    tags = sorted({t.strip().lower()[:30] for t in body.tags if t.strip()})
    q = Question(author_id=me.id, title=body.title, body=body.body, category=body.category,
                 tags=tags, city=body.city or None, school_id=body.school_id)
    questions.add(db, q)
    db.commit()
    db.refresh(q)
    return ser.question_full(q, me.id)


def get_question(qid: int, db: Session, me: Profile | None):
    return ser.question_full(_load(db, qid), me.id if me else None)


def create_answer(qid: int, body: AnswerIn, db: Session, me: Profile):
    q = _load(db, qid)
    questions.add_answer(db, Answer(question_id=q.id, author_id=me.id, body=body.body,
                  source_url=str(body.source_url) if body.source_url else None))
    db.commit()
    db.refresh(q)
    return ser.question_full(q, me.id)


def accept_answer(qid: int, answer_id: int, db: Session, me: Profile):
    q = _load(db, qid)
    if q.author_id != me.id:
        raise ServiceError(403, "Only the author of the question can accept an answer.")
    answer = questions.get_answer(db, answer_id)
    if answer is None or answer.question_id != q.id:
        raise ServiceError(404, "Answer not found.")
    q.accepted_answer_id = None if q.accepted_answer_id == answer_id else answer_id  # toggle
    db.commit()
    db.refresh(q)
    return ser.question_full(q, me.id)


def vote(answer_id: int, db: Session, me: Profile):
    answer = questions.get_answer(db, answer_id)
    if answer is None:
        raise ServiceError(404, "Answer not found.")
    if answer.author_id == me.id:
        raise ServiceError(403, "You cannot vote for your own answer.")
    existing = questions.get_vote(db, answer_id, me.id)
    if existing:
        questions.delete_vote(db, existing)
    else:
        questions.add_vote(db, Vote(answer_id=answer_id, profile_id=me.id))
    db.commit()
    db.refresh(answer.question)
    return ser.question_full(answer.question, me.id)
