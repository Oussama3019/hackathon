from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Profile
from ..schemas import TaskUpdate
from ..security import get_current_user
from ..services import roadmap as service

router = APIRouter(prefix="/api/roadmap", tags=["roadmap"])


@router.get("")
def get_roadmap(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.get_roadmap(db=db, me=me)


@router.post("/regenerate")
def regenerate(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.regenerate(db=db, me=me)


@router.patch("/tasks/{task_id}")
def update_task(task_id: int, body: TaskUpdate, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.update_task(task_id=task_id, body=body, db=db, me=me)
