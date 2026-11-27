from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Profile
from ..schemas import EducationIn, ExperienceIn, ProfileUpdate, TagsUpdate
from ..security import get_current_user, get_optional_user
from ..services import profiles as service

router = APIRouter(prefix="/api", tags=["profiles"])


@router.get("/profiles")
def list_profiles(
    q: str | None = None,
    city: str | None = None,
    school_id: int | None = None,
    db: Session = Depends(get_db),
):
    return service.list_profiles(q=q, city=city, school_id=school_id, db=db)


@router.get("/profiles/{profile_id}")
def get_profile(profile_id: int, db: Session = Depends(get_db), me: Profile | None = Depends(get_optional_user)):
    return service.get_profile(profile_id=profile_id, db=db, me=me)


@router.patch("/profiles/me")
def update_me(body: ProfileUpdate, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.update_me(body=body, db=db, me=me)


@router.put("/profiles/me/tags")
def update_tags(body: TagsUpdate, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.update_tags(body=body, db=db, me=me)


@router.post("/profiles/me/education")
def add_education(body: EducationIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.add_education(body=body, db=db, me=me)


@router.delete("/profiles/me/education/{record_id}")
def delete_education(record_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.delete_education(record_id=record_id, db=db, me=me)


@router.post("/profiles/me/experiences")
def add_experience(body: ExperienceIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.add_experience(body=body, db=db, me=me)


@router.delete("/profiles/me/experiences/{exp_id}")
def delete_experience(exp_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.delete_experience(exp_id=exp_id, db=db, me=me)


@router.get("/tags")
def list_tags(db: Session = Depends(get_db)):
    return service.list_tags(db=db)
