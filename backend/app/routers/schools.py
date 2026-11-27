from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..services import catalog as service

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
    return service.list_schools(
        q=q, city=city, country=country, field=field, level=level, school_type=school_type, db=db,
    )


@router.get("/schools/facets")
def facets(db: Session = Depends(get_db)):
    return service.facets(db=db)


@router.get("/schools/{school_id}")
def get_school(school_id: int, db: Session = Depends(get_db)):
    return service.get_school(school_id=school_id, db=db)


@router.get("/programmes")
def list_programmes(school_id: int | None = None, db: Session = Depends(get_db)):
    return service.list_programmes(school_id=school_id, db=db)


@router.get("/companies")
def list_companies(db: Session = Depends(get_db)):
    return service.list_companies(db=db)
