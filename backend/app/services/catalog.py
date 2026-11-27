"""School search, facets and catalog views."""
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import catalog, profiles, questions
from .errors import ServiceError


def list_schools(
    q: str | None,
    city: str | None,
    country: str | None,
    field: str | None,
    level: str | None,
    school_type: str | None,
    db: Session,
):
    schools = catalog.search_schools(db, q, city, country, school_type)
    if field:
        f = field.lower()
        schools = [s for s in schools if any(f in x.lower() for x in (s.fields or []))
                   or any(f in p.field.lower() for p in s.programmes)]
    if level:
        schools = [s for s in schools if any(p.level == level for p in s.programmes)]
    return [ser.school_full(s) for s in schools]


def facets(db: Session):
    schools = catalog.schools_with_programmes(db)
    return {
        "countries": sorted({s.country for s in schools}),
        "cities": sorted({s.city for s in schools}),
        "fields": sorted({f for s in schools for f in (s.fields or [])}),
        "levels": sorted({p.level for s in schools for p in s.programmes}),
        "types": sorted({s.school_type for s in schools}),
    }


def get_school(school_id: int, db: Session):
    s = catalog.get_school(db, school_id)
    if s is None:
        raise ServiceError(404, "School not found.")
    records = profiles.education_at_school(db, s.id)
    students = {"CURRENT": [], "PAST": [], "TARGET": []}
    for r in records:
        if r.profile.role == "student":
            students[r.status].append({**ser.profile_card(r.profile), "programme": r.programme})
    school_questions = questions.search(db, school_id=s.id)
    return {
        **ser.school_full(s),
        "programmes": [ser.programme(p) for p in sorted(s.programmes, key=lambda p: (p.level, p.name))],
        "students": students,
        "questions": [ser.question_brief(q) for q in school_questions],
    }


def list_programmes(school_id: int | None, db: Session):
    return [ser.programme(p) for p in catalog.programmes(db, school_id or None, ordered=True)]


def list_companies(db: Session):
    return [ser.company(c) for c in catalog.companies(db, ordered=True)]
