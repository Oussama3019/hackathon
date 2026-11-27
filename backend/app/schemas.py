"""Pydantic input schemas (validation of everything the browser sends)."""
from typing import Literal

from pydantic import BaseModel, Field, HttpUrl, field_validator

Intent = Literal["CAN_HELP", "SEEKING", "INTERESTED_IN"]
EduStatus = Literal["PAST", "CURRENT", "TARGET"]
TaskStatus = Literal["todo", "in_progress", "done"]
Need = Literal["housing", "administration", "orientation", "internship", "student_life"]


class LoginIn(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=1, max_length=200)


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    headline: str | None = Field(default=None, max_length=200)
    bio: str | None = Field(default=None, max_length=2000)
    avatar_emoji: str | None = Field(default=None, max_length=8)
    avatar_color: Literal["sun", "tomato", "mint", "lilac", "sky", "pink"] | None = None
    origin_country: str | None = Field(default=None, max_length=80)
    city_current: str | None = Field(default=None, max_length=80)
    city_destination: str | None = Field(default=None, max_length=80)
    languages: list[str] | None = None
    is_international: bool | None = None
    needs_visa: bool | None = None
    study_year: str | None = Field(default=None, max_length=40)
    housing_status: Literal["looking", "found", "not_needed"] | None = None
    arrival_stage: Literal["before_arrival", "just_arrived", "settled"] | None = None
    internship_status: Literal["looking", "found", "not_looking"] | None = None


class TagIn(BaseModel):
    slug: str = Field(min_length=1, max_length=60)
    intent: Intent


class TagsUpdate(BaseModel):
    tags: list[TagIn] = Field(max_length=60)


class EducationIn(BaseModel):
    school_id: int
    programme: str = Field(default="", max_length=200)
    status: EduStatus
    start_year: int | None = Field(default=None, ge=1950, le=2100)
    end_year: int | None = Field(default=None, ge=1950, le=2100)


class ExperienceIn(BaseModel):
    company_id: int
    title: str = Field(min_length=2, max_length=200)
    kind: Literal["internship", "job", "volunteer"] = "internship"
    field: str = Field(default="", max_length=80)
    year: int | None = Field(default=None, ge=1950, le=2100)
    description: str = Field(default="", max_length=2000)


class TaskUpdate(BaseModel):
    status: TaskStatus


class QuestionIn(BaseModel):
    title: str = Field(min_length=10, max_length=200)
    body: str = Field(min_length=20, max_length=5000)
    category: Literal["housing", "administration", "academic", "internship", "student_life"]
    tags: list[str] = Field(default_factory=list, max_length=6)
    city: str | None = Field(default=None, max_length=80)
    school_id: int | None = None

    @field_validator("title", "body")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("must not be empty")
        return v.strip()


class AnswerIn(BaseModel):
    body: str = Field(min_length=10, max_length=5000)
    source_url: HttpUrl | None = None

    @field_validator("body")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("must not be empty")
        return v.strip()


class ConnectionIn(BaseModel):
    recipient_id: int
    message: str = Field(min_length=5, max_length=1000)
    need: Need | None = None


class ConnectionResponse(BaseModel):
    accept: bool


class MessageIn(BaseModel):
    body: str = Field(min_length=1, max_length=2000)


class SourceIn(BaseModel):
    url: HttpUrl
    label: str = Field(default="", max_length=120)


class SubmissionIn(BaseModel):
    kind: Literal["school", "company", "programme"]
    name: str = Field(min_length=2, max_length=200)
    city: str = Field(default="", max_length=80)
    country: str = Field(default="", max_length=80)
    website: HttpUrl | None = None
    description: str = Field(default="", max_length=2000)
    # school-specific
    school_type: str | None = Field(default=None, max_length=40)
    fields: list[str] = Field(default_factory=list, max_length=10)
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    # company-specific
    sector: str | None = Field(default=None, max_length=80)
    # programme-specific
    school_id: int | None = None
    level: Literal["Bachelor", "Master", "Engineering", "PhD", "Other"] | None = None
    sources: list[SourceIn] = Field(min_length=1, max_length=5)


class ReviewIn(BaseModel):
    note: str = Field(default="", max_length=1000)
