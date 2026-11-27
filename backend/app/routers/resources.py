from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..database import get_db
from ..models import Resource

router = APIRouter(prefix="/api/resources", tags=["resources"])


@router.get("")
def list_resources(
    kind: str | None = None,
    country: str | None = None,
    city: str | None = None,
    category: str | None = None,
    q: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Resource)
    if kind:
        query = query.filter(Resource.kind == kind)
    if country:
        query = query.filter(Resource.country.ilike(country))
    if city:
        # city-specific resources + national ones (city is NULL)
        query = query.filter((Resource.city.ilike(city)) | (Resource.city.is_(None)))
    if category:
        query = query.filter(Resource.category == category)
    if q:
        like = f"%{q}%"
        query = query.filter(Resource.title.ilike(like) | Resource.summary.ilike(like))
    return [ser.resource_brief(r) for r in query.order_by(Resource.kind, Resource.title)]


@router.get("/{slug}")
def get_resource(slug: str, db: Session = Depends(get_db)):
    r = db.query(Resource).filter_by(slug=slug).first()
    if r is None:
        raise HTTPException(404, "Resource not found.")
    return ser.resource_full(r)
