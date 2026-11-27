"""Profile changes and public/private profile views."""
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import catalog, profiles
from ..models import EducationRecord, Experience, Profile, ProfileTag
from ..schemas import EducationIn, ExperienceIn, ProfileUpdate, TagsUpdate
from .checklist import generate_tasks
from .connections import connection_status
from .errors import ServiceError


def list_profiles(
    q: str | None,
    city: str | None,
    school_id: int | None,
    db: Session,
):
    return [ser.profile_card(p) for p in profiles.search(db, q, city, school_id)]


def get_profile(profile_id: int, db: Session, me: Profile | None):
    p = profiles.get(db, profile_id)
    if p is None:
        raise ServiceError(404, "Profile not found.")
    data = ser.profile_full(p, include_private=me is not None and me.id == p.id)
    data["connection"] = connection_status(db, me, p.id)
    return data


def update_me(body: ProfileUpdate, db: Session, me: Profile):
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(me, key, value.strip() if isinstance(value, str) else value)
    generate_tasks(db, me)
    db.commit()
    return ser.profile_full(me, include_private=True)


def update_tags(body: TagsUpdate, db: Session, me: Profile):
    tags = {t.slug: t for t in profiles.list_tags(db)}
    me.tags.clear()
    db.flush()
    seen = set()
    for item in body.tags:
        tag = tags.get(item.slug)
        if tag is None:
            raise ServiceError(422, f"Unknown tag: {item.slug}")
        if (item.slug, item.intent) in seen:
            continue
        seen.add((item.slug, item.intent))
        me.tags.append(ProfileTag(tag_id=tag.id, intent=item.intent))
    db.commit()
    db.refresh(me)
    return ser.profile_full(me, include_private=True)


def add_education(body: EducationIn, db: Session, me: Profile):
    if catalog.get_school(db, body.school_id) is None:
        raise ServiceError(422, "Unknown school. You can propose it in Contribute.")
    if body.status == "CURRENT":
        for e in me.education:
            if e.status == "CURRENT":
                e.status = "PAST"
    me.education.append(EducationRecord(**body.model_dump()))
    generate_tasks(db, me)
    db.expire(me, ["education"])
    db.commit()
    return ser.profile_full(me, include_private=True)


def delete_education(record_id: int, db: Session, me: Profile):
    record = profiles.get_education(db, record_id)
    if record is None or record.profile_id != me.id:
        raise ServiceError(404, "Not found.")
    profiles.delete_education(db, record)
    db.flush()
    db.expire(me, ["education"])
    generate_tasks(db, me)
    db.commit()
    return ser.profile_full(me, include_private=True)


def add_experience(body: ExperienceIn, db: Session, me: Profile):
    if catalog.get_company(db, body.company_id) is None:
        raise ServiceError(422, "Unknown company. You can propose it in Contribute.")
    me.experiences.append(Experience(**body.model_dump()))
    db.commit()
    return ser.profile_full(me, include_private=True)


def delete_experience(exp_id: int, db: Session, me: Profile):
    x = profiles.get_experience(db, exp_id)
    if x is None or x.profile_id != me.id:
        raise ServiceError(404, "Not found.")
    profiles.delete_experience(db, x)
    db.commit()
    db.refresh(me)
    return ser.profile_full(me, include_private=True)


def list_tags(db: Session):
    return [{"slug": t.slug, "label": t.label, "kind": t.kind} for t in profiles.list_tags(db)]
