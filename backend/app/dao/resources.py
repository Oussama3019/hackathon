from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Resource


def search(
    db: Session, kind: str | None, country: str | None, city: str | None,
    category: str | None, q: str | None,
) -> list[Resource]:
    statement = select(Resource)
    if kind:
        statement = statement.where(Resource.kind == kind)
    if country:
        statement = statement.where(Resource.country.ilike(country))
    if city:
        statement = statement.where(Resource.city.ilike(city) | Resource.city.is_(None))
    if category:
        statement = statement.where(Resource.category == category)
    if q:
        like = f"%{q}%"
        statement = statement.where(Resource.title.ilike(like) | Resource.summary.ilike(like))
    return list(db.scalars(statement.order_by(Resource.kind, Resource.title)))


def by_slug(db: Session, slug: str) -> Resource | None:
    return db.scalar(select(Resource).where(Resource.slug == slug))


def by_slugs(db: Session, slugs: list[str]) -> list[Resource]:
    return list(db.scalars(select(Resource).where(Resource.slug.in_(slugs)))) if slugs else []
