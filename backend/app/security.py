"""FastAPI dependencies for bearer authentication and moderator access."""
from fastapi import Depends, Header
from sqlalchemy.orm import Session

from .database import get_db
from .models import Profile
from .services.auth import current_profile
from .services.errors import ServiceError


def get_current_user(
    authorization: str | None = Header(default=None), db: Session = Depends(get_db)
) -> Profile:
    profile = current_profile(db, authorization)
    if profile is None:
        raise ServiceError(401, "Please log in.")
    return profile


def get_optional_user(
    authorization: str | None = Header(default=None), db: Session = Depends(get_db)
) -> Profile | None:
    return current_profile(db, authorization)


def require_admin(user: Profile = Depends(get_current_user)) -> Profile:
    if user.role != "admin":
        raise ServiceError(403, "Moderators only.")
    return user
