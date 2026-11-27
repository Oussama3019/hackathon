"""Resource and guide views."""
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import resources as guides
from .errors import ServiceError


def list_resources(
    kind: str | None,
    country: str | None,
    city: str | None,
    category: str | None,
    q: str | None,
    db: Session,
):
    return [ser.resource_brief(r) for r in guides.search(db, kind, country, city, category, q)]


def get_resource(slug: str, db: Session):
    r = guides.by_slug(db, slug)
    if r is None:
        raise ServiceError(404, "Resource not found.")
    return ser.resource_full(r)
