from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Profile
from ..schemas import AnswerIn, QuestionIn
from ..security import get_current_user, get_optional_user
from ..services import questions as service

router = APIRouter(prefix="/api", tags=["community"])


@router.get("/questions")
def list_questions(
    category: str | None = None,
    status: str | None = None,
    q: str | None = None,
    school_id: int | None = None,
    city: str | None = None,
    db: Session = Depends(get_db),
):
    return service.list_questions(
        category=category, status=status, q=q, school_id=school_id, city=city, db=db,
    )


@router.post("/questions", status_code=201)
def create_question(body: QuestionIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.create_question(body=body, db=db, me=me)


@router.get("/questions/{qid}")
def get_question(qid: int, db: Session = Depends(get_db), me: Profile | None = Depends(get_optional_user)):
    return service.get_question(qid=qid, db=db, me=me)


@router.post("/questions/{qid}/answers", status_code=201)
def create_answer(qid: int, body: AnswerIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.create_answer(qid=qid, body=body, db=db, me=me)


@router.post("/questions/{qid}/accept/{answer_id}")
def accept_answer(qid: int, answer_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.accept_answer(qid=qid, answer_id=answer_id, db=db, me=me)


@router.post("/answers/{answer_id}/vote")
def vote(answer_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.vote(answer_id=answer_id, db=db, me=me)
