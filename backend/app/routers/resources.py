from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..services import resources as service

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
    return service.list_resources(kind=kind, country=country, city=city, category=category, q=q, db=db)


@router.get("/{slug}")
def get_resource(slug: str, db: Session = Depends(get_db)):
    return service.get_resource(slug=slug, db=db)
