from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..database import get_db
from ..models import (
    Company,
    Connection,
    EducationRecord,
    Experience,
    Profile,
    ProfileTag,
    School,
    Tag,
)
from ..schemas import EducationIn, ExperienceIn, ProfileUpdate, TagsUpdate
from ..security import get_current_user, get_optional_user
from ..services.checklist import generate_tasks

router = APIRouter(prefix="/api", tags=["profiles"])


def connection_status(db: Session, me: Profile | None, other_id: int) -> dict | None:
    if me is None or me.id == other_id:
        return None
    c = (
        db.query(Connection)
        .filter(
            or_(
                (Connection.requester_id == me.id) & (Connection.recipient_id == other_id),
                (Connection.requester_id == other_id) & (Connection.recipient_id == me.id),
            )
        )
        .order_by(Connection.created_at.desc())
        .first()
    )
    if c is None:
        return None
    return {"id": c.id, "status": c.status, "outgoing": c.requester_id == me.id}


@router.get("/profiles")
def list_profiles(
    q: str | None = None,
    city: str | None = None,
    school_id: int | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Profile).filter(Profile.role == "student")
    if q:
        like = f"%{q}%"
        query = query.filter(or_(Profile.full_name.ilike(like), Profile.headline.ilike(like)))
    if city:
        query = query.filter(Profile.city_current.ilike(city))
    if school_id:
        query = query.join(EducationRecord).filter(EducationRecord.school_id == school_id)
    return [ser.profile_card(p) for p in query.order_by(Profile.full_name).all()]


@router.get("/profiles/{profile_id}")
def get_profile(profile_id: int, db: Session = Depends(get_db), me: Profile | None = Depends(get_optional_user)):
    p = db.get(Profile, profile_id)
    if p is None:
        raise HTTPException(404, "Profile not found.")
    data = ser.profile_full(p, include_private=me is not None and me.id == p.id)
    data["connection"] = connection_status(db, me, p.id)
    return data


@router.patch("/profiles/me")
def update_me(body: ProfileUpdate, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(me, key, value.strip() if isinstance(value, str) else value)
    db.commit()
    generate_tasks(db, me)  # situation changed -> roadmap may change
    return ser.profile_full(me, include_private=True)


@router.put("/profiles/me/tags")
def update_tags(body: TagsUpdate, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    tags = {t.slug: t for t in db.query(Tag).all()}
    me.tags.clear()
    db.flush()
    seen = set()
    for item in body.tags:
        tag = tags.get(item.slug)
        if tag is None:
            raise HTTPException(422, f"Unknown tag: {item.slug}")
        if (item.slug, item.intent) in seen:
            continue
        seen.add((item.slug, item.intent))
        me.tags.append(ProfileTag(tag_id=tag.id, intent=item.intent))
    db.commit()
    db.refresh(me)
    return ser.profile_full(me, include_private=True)


@router.post("/profiles/me/education")
def add_education(body: EducationIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    if db.get(School, body.school_id) is None:
        raise HTTPException(422, "Unknown school. You can propose it in Contribute.")
    if body.status == "CURRENT":
        for e in me.education:
            if e.status == "CURRENT":
                e.status = "PAST"
    me.education.append(EducationRecord(**body.model_dump()))
    db.commit()
    generate_tasks(db, me)
    return ser.profile_full(me, include_private=True)


@router.delete("/profiles/me/education/{record_id}")
def delete_education(record_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    record = db.get(EducationRecord, record_id)
    if record is None or record.profile_id != me.id:
        raise HTTPException(404, "Not found.")
    db.delete(record)
    db.commit()
    db.refresh(me)
    generate_tasks(db, me)
    return ser.profile_full(me, include_private=True)


@router.post("/profiles/me/experiences")
def add_experience(body: ExperienceIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    if db.get(Company, body.company_id) is None:
        raise HTTPException(422, "Unknown company. You can propose it in Contribute.")
    me.experiences.append(Experience(**body.model_dump()))
    db.commit()
    return ser.profile_full(me, include_private=True)


@router.delete("/profiles/me/experiences/{exp_id}")
def delete_experience(exp_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    x = db.get(Experience, exp_id)
    if x is None or x.profile_id != me.id:
        raise HTTPException(404, "Not found.")
    db.delete(x)
    db.commit()
    db.refresh(me)
    return ser.profile_full(me, include_private=True)


@router.get("/tags")
def list_tags(db: Session = Depends(get_db)):
    return [{"slug": t.slug, "label": t.label, "kind": t.kind} for t in db.query(Tag).order_by(Tag.kind, Tag.label)]
