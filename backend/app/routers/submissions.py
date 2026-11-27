from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..database import get_db
from ..models import Profile, School, Submission, SubmissionSource, now
from ..schemas import ReviewIn, SubmissionIn
from ..security import get_current_user, require_admin
from ..services.moderation import apply_submission, find_duplicates

router = APIRouter(prefix="/api", tags=["contributions"])


def _sub_dict(db: Session, s: Submission, with_duplicates: bool = False) -> dict:
    data = {
        "id": s.id,
        "kind": s.kind,
        "payload": s.payload,
        "status": s.status,
        "review_note": s.review_note,
        "created_at": s.created_at.isoformat(),
        "reviewed_at": s.reviewed_at.isoformat() if s.reviewed_at else None,
        "created_entity_id": s.created_entity_id,
        "submitter": ser.profile_card(s.submitter),
        "sources": [{"url": x.url, "label": x.label} for x in s.sources],
    }
    if s.kind == "programme" and s.payload.get("school_id"):
        school = db.get(School, s.payload["school_id"])
        data["school"] = ser.school_brief(school) if school else None
    if with_duplicates:
        data["duplicates"] = find_duplicates(db, s)
    return data


@router.post("/submissions", status_code=201)
def submit(body: SubmissionIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    if body.kind in ("school", "company") and (not body.city or not body.country or not body.website):
        raise HTTPException(422, "City, country and official website are required.")
    if body.kind == "programme" and (not body.school_id or db.get(School, body.school_id) is None or not body.level):
        raise HTTPException(422, "A programme needs an existing school and a level.")
    payload = body.model_dump(exclude={"sources"}, mode="json", exclude_none=True)
    payload["name"] = payload["name"].strip()
    sub = Submission(submitter_id=me.id, kind=body.kind, payload=payload)
    sub.sources = [SubmissionSource(url=str(s.url), label=s.label) for s in body.sources]
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return _sub_dict(db, sub, with_duplicates=True)


@router.get("/submissions/mine")
def my_submissions(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    subs = db.query(Submission).filter_by(submitter_id=me.id).order_by(Submission.created_at.desc()).all()
    return [_sub_dict(db, s) for s in subs]


@router.get("/admin/submissions")
def admin_list(status: str = "PENDING", db: Session = Depends(get_db), admin: Profile = Depends(require_admin)):
    subs = db.query(Submission).filter_by(status=status).order_by(Submission.created_at.desc()).all()
    return [_sub_dict(db, s, with_duplicates=status == "PENDING") for s in subs]


@router.post("/admin/submissions/{sid}/approve")
def approve(sid: int, body: ReviewIn, db: Session = Depends(get_db), admin: Profile = Depends(require_admin)):
    sub = db.get(Submission, sid)
    if sub is None:
        raise HTTPException(404, "Submission not found.")
    if sub.status != "PENDING":
        raise HTTPException(409, "Already reviewed.")
    try:
        sub.created_entity_id = apply_submission(db, sub)
    except ValueError as e:
        raise HTTPException(422, str(e))
    sub.status = "APPROVED"
    sub.review_note = body.note
    sub.reviewer_id = admin.id
    sub.reviewed_at = now()
    db.commit()
    return _sub_dict(db, sub)


@router.post("/admin/submissions/{sid}/reject")
def reject(sid: int, body: ReviewIn, db: Session = Depends(get_db), admin: Profile = Depends(require_admin)):
    sub = db.get(Submission, sid)
    if sub is None:
        raise HTTPException(404, "Submission not found.")
    if sub.status != "PENDING":
        raise HTTPException(409, "Already reviewed.")
    sub.status = "REJECTED"
    sub.review_note = body.note or "Rejected by moderator."
    sub.reviewer_id = admin.id
    sub.reviewed_at = now()
    db.commit()
    return _sub_dict(db, sub)
