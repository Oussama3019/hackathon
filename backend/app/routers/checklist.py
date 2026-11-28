from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..i18n import get_lang
from ..models import Profile
from ..schemas import TaskUpdate
from ..security import get_current_user
from ..services import roadmap as service

router = APIRouter(prefix="/api/roadmap", tags=["roadmap"])


@router.get("")
def get_roadmap(db: Session = Depends(get_db), me: Profile = Depends(get_current_user), lang: str = Depends(get_lang)):
    return service.get_roadmap(db=db, me=me, lang=lang)


@router.post("/regenerate")
def regenerate(db: Session = Depends(get_db), me: Profile = Depends(get_current_user), lang: str = Depends(get_lang)):
    return service.regenerate(db=db, me=me, lang=lang)


@router.patch("/tasks/{task_id}")
def update_task(task_id: int, body: TaskUpdate, db: Session = Depends(get_db), me: Profile = Depends(get_current_user),
                lang: str = Depends(get_lang)):
    return service.update_task(task_id=task_id, body=body, db=db, me=me, lang=lang)
