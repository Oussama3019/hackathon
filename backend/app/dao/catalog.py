from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from ..models import Company, Programme, School


def get_school(db: Session, school_id: int) -> School | None:
    return db.get(School, school_id)


def get_company(db: Session, company_id: int) -> Company | None:
    return db.get(Company, company_id)


def schools(db: Session) -> list[School]:
    return list(db.scalars(select(School)))


def schools_with_programmes(db: Session) -> list[School]:
    return list(db.scalars(select(School).options(selectinload(School.programmes))))


def search_schools(
    db: Session, q: str | None, city: str | None, country: str | None, school_type: str | None,
) -> list[School]:
    statement = select(School).options(selectinload(School.programmes))
    if q:
        like = f"%{q}%"
        statement = statement.where(or_(School.name.ilike(like), School.short_name.ilike(like), School.city.ilike(like)))
    if city:
        statement = statement.where(School.city.ilike(city))
    if country:
        statement = statement.where(School.country.ilike(country))
    if school_type:
        statement = statement.where(School.school_type == school_type)
    return list(db.scalars(statement.order_by(School.name)))


def programmes(db: Session, school_id: int | None = None, *, ordered: bool = False) -> list[Programme]:
    statement = select(Programme)
    if school_id is not None:
        statement = statement.where(Programme.school_id == school_id)
    if ordered:
        statement = statement.order_by(Programme.name)
    return list(db.scalars(statement))


def companies(db: Session, *, ordered: bool = False) -> list[Company]:
    statement = select(Company)
    if ordered:
        statement = statement.order_by(Company.name)
    return list(db.scalars(statement))


def add(db: Session, entry: School | Company | Programme) -> None:
    db.add(entry)
