from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session, selectinload

from .. import serializers as ser
from ..database import get_db
from ..models import Company, EducationRecord, Programme, Question, School

router = APIRouter(prefix="/api", tags=["explore"])


@router.get("/schools")
def list_schools(
    q: str | None = None,
    city: str | None = None,
    country: str | None = None,
    field: str | None = None,
    level: str | None = None,
    school_type: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(School).options(selectinload(School.programmes))
    if q:
        like = f"%{q}%"
        query = query.filter(or_(School.name.ilike(like), School.short_name.ilike(like), School.city.ilike(like)))
    if city:
        query = query.filter(School.city.ilike(city))
    if country:
        query = query.filter(School.country.ilike(country))
    if school_type:
        query = query.filter(School.school_type == school_type)
    schools = query.order_by(School.name).all()
    if field:
        f = field.lower()
        schools = [s for s in schools if any(f in x.lower() for x in (s.fields or []))
                   or any(f in p.field.lower() for p in s.programmes)]
    if level:
        schools = [s for s in schools if any(p.level == level for p in s.programmes)]
    return [ser.school_full(s) for s in schools]


@router.get("/schools/facets")
def facets(db: Session = Depends(get_db)):
    schools = db.query(School).options(selectinload(School.programmes)).all()
    return {
        "countries": sorted({s.country for s in schools}),
        "cities": sorted({s.city for s in schools}),
        "fields": sorted({f for s in schools for f in (s.fields or [])}),
        "levels": sorted({p.level for s in schools for p in s.programmes}),
        "types": sorted({s.school_type for s in schools}),
    }


@router.get("/schools/{school_id}")
def get_school(school_id: int, db: Session = Depends(get_db)):
    s = db.get(School, school_id)
    if s is None:
        raise HTTPException(404, "School not found.")
    records = db.query(EducationRecord).filter(EducationRecord.school_id == s.id).all()
    students = {"CURRENT": [], "PAST": [], "TARGET": []}
    for r in records:
        if r.profile.role == "student":
            students[r.status].append({**ser.profile_card(r.profile), "programme": r.programme})
    questions = db.query(Question).filter(Question.school_id == s.id).order_by(Question.created_at.desc()).all()
    return {
        **ser.school_full(s),
        "programmes": [ser.programme(p) for p in sorted(s.programmes, key=lambda p: (p.level, p.name))],
        "students": students,
        "questions": [ser.question_brief(q) for q in questions],
    }


@router.get("/programmes")
def list_programmes(school_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(Programme)
    if school_id:
        query = query.filter(Programme.school_id == school_id)
    return [ser.programme(p) for p in query.order_by(Programme.name)]


@router.get("/companies")
def list_companies(db: Session = Depends(get_db)):
    return [ser.company(c) for c in db.query(Company).order_by(Company.name)]
