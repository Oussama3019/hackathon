from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from ..models import EducationRecord, Experience, Profile, ProfileTag, Tag


def get(db: Session, profile_id: int) -> Profile | None:
    return db.get(Profile, profile_id)


def by_email(db: Session, email: str) -> Profile | None:
    return db.scalar(select(Profile).where(Profile.email == email))


def search(db: Session, q: str | None, city: str | None, school_id: int | None) -> list[Profile]:
    statement = select(Profile).where(Profile.role == "student")
    if q:
        like = f"%{q}%"
        statement = statement.where(or_(Profile.full_name.ilike(like), Profile.headline.ilike(like)))
    if city:
        statement = statement.where(Profile.city_current.ilike(city))
    if school_id:
        statement = statement.join(EducationRecord).where(EducationRecord.school_id == school_id)
    return list(db.scalars(statement.order_by(Profile.full_name)).unique())


def matching_candidates(db: Session) -> list[Profile]:
    statement = select(Profile).where(Profile.role == "student").options(
        selectinload(Profile.tags).selectinload(ProfileTag.tag),
        selectinload(Profile.education).selectinload(EducationRecord.school),
        selectinload(Profile.experiences).selectinload(Experience.company),
    )
    return list(db.scalars(statement))


def education_at_school(db: Session, school_id: int) -> list[EducationRecord]:
    return list(db.scalars(select(EducationRecord).where(EducationRecord.school_id == school_id)))


def get_education(db: Session, record_id: int) -> EducationRecord | None:
    return db.get(EducationRecord, record_id)


def delete_education(db: Session, record: EducationRecord) -> None:
    db.delete(record)


def get_experience(db: Session, experience_id: int) -> Experience | None:
    return db.get(Experience, experience_id)


def delete_experience(db: Session, experience: Experience) -> None:
    db.delete(experience)


def list_tags(db: Session) -> list[Tag]:
    return list(db.scalars(select(Tag).order_by(Tag.kind, Tag.label)))
