from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..database import get_db
from ..models import Answer, Profile, Question, School, Vote
from ..schemas import AnswerIn, QuestionIn
from ..security import get_current_user, get_optional_user

router = APIRouter(prefix="/api", tags=["community"])


def _load(db: Session, qid: int) -> Question:
    q = db.get(Question, qid)
    if q is None:
        raise HTTPException(404, "Question not found.")
    return q


@router.get("/questions")
def list_questions(
    category: str | None = None,
    status: str | None = None,
    q: str | None = None,
    school_id: int | None = None,
    city: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Question)
    if category:
        query = query.filter(Question.category == category)
    if status == "SOLVED":
        query = query.filter(Question.accepted_answer_id.is_not(None))
    elif status == "UNSOLVED":
        query = query.filter(Question.accepted_answer_id.is_(None))
    if q:
        like = f"%{q}%"
        query = query.filter(or_(Question.title.ilike(like), Question.body.ilike(like)))
    if school_id:
        query = query.filter(Question.school_id == school_id)
    if city:
        query = query.filter(Question.city.ilike(city))
    return [ser.question_brief(x) for x in query.order_by(Question.created_at.desc()).all()]


@router.post("/questions", status_code=201)
def create_question(body: QuestionIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    if body.school_id is not None and db.get(School, body.school_id) is None:
        raise HTTPException(422, "Unknown school.")
    tags = sorted({t.strip().lower()[:30] for t in body.tags if t.strip()})
    q = Question(author_id=me.id, title=body.title, body=body.body, category=body.category,
                 tags=tags, city=body.city or None, school_id=body.school_id)
    db.add(q)
    db.commit()
    db.refresh(q)
    return ser.question_full(q, me.id)


@router.get("/questions/{qid}")
def get_question(qid: int, db: Session = Depends(get_db), me: Profile | None = Depends(get_optional_user)):
    return ser.question_full(_load(db, qid), me.id if me else None)


@router.post("/questions/{qid}/answers", status_code=201)
def create_answer(qid: int, body: AnswerIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    q = _load(db, qid)
    db.add(Answer(question_id=q.id, author_id=me.id, body=body.body,
                  source_url=str(body.source_url) if body.source_url else None))
    db.commit()
    db.refresh(q)
    return ser.question_full(q, me.id)


@router.post("/questions/{qid}/accept/{answer_id}")
def accept_answer(qid: int, answer_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    q = _load(db, qid)
    if q.author_id != me.id:
        raise HTTPException(403, "Only the author of the question can accept an answer.")
    answer = db.get(Answer, answer_id)
    if answer is None or answer.question_id != q.id:
        raise HTTPException(404, "Answer not found.")
    q.accepted_answer_id = None if q.accepted_answer_id == answer_id else answer_id  # toggle
    db.commit()
    db.refresh(q)
    return ser.question_full(q, me.id)


@router.post("/answers/{answer_id}/vote")
def vote(answer_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    answer = db.get(Answer, answer_id)
    if answer is None:
        raise HTTPException(404, "Answer not found.")
    if answer.author_id == me.id:
        raise HTTPException(403, "You cannot vote for your own answer.")
    existing = db.query(Vote).filter_by(answer_id=answer_id, profile_id=me.id).first()
    if existing:
        db.delete(existing)
    else:
        db.add(Vote(answer_id=answer_id, profile_id=me.id))
    db.commit()
    db.refresh(answer.question)
    return ser.question_full(answer.question, me.id)
