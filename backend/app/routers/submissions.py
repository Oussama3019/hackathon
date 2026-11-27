from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Profile
from ..schemas import ReviewIn, SubmissionIn
from ..security import get_current_user, require_admin
from ..services import submissions as service

router = APIRouter(prefix="/api", tags=["contributions"])


@router.post("/submissions", status_code=201)
def submit(body: SubmissionIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.submit(body=body, db=db, me=me)


@router.get("/submissions/mine")
def my_submissions(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.my_submissions(db=db, me=me)


@router.get("/admin/submissions")
def admin_list(status: str = "PENDING", db: Session = Depends(get_db), admin: Profile = Depends(require_admin)):
    return service.admin_list(status=status, db=db, admin=admin)


@router.post("/admin/submissions/{sid}/approve")
def approve(sid: int, body: ReviewIn, db: Session = Depends(get_db), admin: Profile = Depends(require_admin)):
    return service.approve(sid=sid, body=body, db=db, admin=admin)


@router.post("/admin/submissions/{sid}/reject")
def reject(sid: int, body: ReviewIn, db: Session = Depends(get_db), admin: Profile = Depends(require_admin)):
    return service.reject(sid=sid, body=body, db=db, admin=admin)
