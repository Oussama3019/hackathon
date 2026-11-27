"""Submission and moderation workflows."""
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import catalog, submissions
from ..models import Profile, Submission, SubmissionSource, now
from ..schemas import ReviewIn, SubmissionIn
from .errors import ServiceError
from .moderation import apply_submission, find_duplicates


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
        school = catalog.get_school(db, s.payload["school_id"])
        data["school"] = ser.school_brief(school) if school else None
    if with_duplicates:
        data["duplicates"] = find_duplicates(db, s)
    return data


def submit(body: SubmissionIn, db: Session, me: Profile):
    if body.kind in ("school", "company") and (not body.city or not body.country or not body.website):
        raise ServiceError(422, "City, country and official website are required.")
    if body.kind == "programme" and (not body.school_id or catalog.get_school(db, body.school_id) is None or not body.level):
        raise ServiceError(422, "A programme needs an existing school and a level.")
    payload = body.model_dump(exclude={"sources"}, mode="json", exclude_none=True)
    payload["name"] = payload["name"].strip()
    sub = Submission(submitter_id=me.id, kind=body.kind, payload=payload)
    sub.sources = [SubmissionSource(url=str(s.url), label=s.label) for s in body.sources]
    submissions.add(db, sub)
    db.commit()
    db.refresh(sub)
    return _sub_dict(db, sub, with_duplicates=True)


def my_submissions(db: Session, me: Profile):
    subs = submissions.for_submitter(db, me.id)
    return [_sub_dict(db, s) for s in subs]


def admin_list(status: str, db: Session, admin: Profile):
    subs = submissions.by_status(db, status)
    return [_sub_dict(db, s, with_duplicates=status == "PENDING") for s in subs]


def approve(sid: int, body: ReviewIn, db: Session, admin: Profile):
    sub = submissions.get(db, sid)
    if sub is None:
        raise ServiceError(404, "Submission not found.")
    if sub.status != "PENDING":
        raise ServiceError(409, "Already reviewed.")
    try:
        sub.created_entity_id = apply_submission(db, sub)
    except ValueError as e:
        raise ServiceError(422, str(e)) from e
    sub.status = "APPROVED"
    sub.review_note = body.note
    sub.reviewer_id = admin.id
    sub.reviewed_at = now()
    db.commit()
    return _sub_dict(db, sub)


def reject(sid: int, body: ReviewIn, db: Session, admin: Profile):
    sub = submissions.get(db, sid)
    if sub is None:
        raise ServiceError(404, "Submission not found.")
    if sub.status != "PENDING":
        raise ServiceError(409, "Already reviewed.")
    sub.status = "REJECTED"
    sub.review_note = body.note or "Rejected by moderator."
    sub.reviewer_id = admin.id
    sub.reviewed_at = now()
    db.commit()
    return _sub_dict(db, sub)
