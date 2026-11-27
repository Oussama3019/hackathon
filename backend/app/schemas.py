"""Pydantic input schemas (validation of everything the browser sends)."""
from datetime import date, datetime
from typing import Annotated, Literal, Union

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


# =========================================================================== QUEST SYSTEM
# One form per category (spec §2.2): FastAPI picks the right model from "category".
class _QuestBase(BaseModel):
    title: str = Field(min_length=6, max_length=140)
    description: str = Field(min_length=15, max_length=3000)
    city: str = Field(min_length=2, max_length=80)
    area: str = Field(default="", max_length=120)  # neighbourhood only, never an address
    visibility: Literal["public", "city"] = "public"
    chain_id: int | None = None
    step: str | None = Field(default=None, max_length=60)  # roadmap step this quest was posted from

    @field_validator("title", "description", "city")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("must not be empty")
        return v.strip()


class FindExchangeIn(_QuestBase):
    category: Literal["find_exchange"]
    mode: Literal["request", "offer"]
    kind: Literal["housing", "roommate", "furniture", "books", "bike", "services", "other"]
    price: float | None = Field(default=None, ge=0, le=100000)  # price if offer, budget if request
    move_in: date | None = None  # housing / roommate
    condition: Literal["new", "good", "fair"] | None = None  # items
    available_until: date | None = None


class SocialIn(_QuestBase):
    category: Literal["social"]
    kind: Literal["coffee", "sport", "games", "culture", "explore", "study", "other"]
    start_at: datetime
    max_participants: int = Field(ge=2, le=200)
    online: bool = False
    level: str = Field(default="", max_length=80)  # optional skill level / requirements


class HelpLearnIn(_QuestBase):
    category: Literal["help_learn"]
    mode: Literal["request", "offer"]
    kind: Literal["paperwork", "moving", "cv", "tutoring", "studies", "orientation", "other"]
    online: bool = False
    deadline: date | None = None
    skills: list[str] = Field(default_factory=list, max_length=8)
    exchange: str = Field(default="", max_length=200)  # optional expected contribution in return
    max_participants: int | None = Field(default=None, ge=1, le=50)


class ChallengeIn(_QuestBase):
    category: Literal["challenge"]
    kind: Literal["guide", "event", "database", "tournament", "other"] = "guide"
    objective: str = Field(min_length=10, max_length=300)
    deadline: date
    expected_contributions: list[str] = Field(min_length=1, max_length=12)
    completion_criteria: str = Field(min_length=5, max_length=300)
    max_participants: int | None = Field(default=None, ge=2, le=200)


QuestIn = Annotated[Union[FindExchangeIn, SocialIn, HelpLearnIn, ChallengeIn], Field(discriminator="category")]


class JoinIn(BaseModel):
    message: str = Field(default="", max_length=500)


class QuestStatusIn(BaseModel):
    status: Literal["IN_PROGRESS", "CANCELLED"]


class CompleteIn(BaseModel):
    # who actually took part / helped; empty = every joined participant
    participant_ids: list[int] = Field(default_factory=list, max_length=200)


class ConfirmIn(BaseModel):
    confirm: bool = True


class ContributionIn(BaseModel):
    role: str = Field(default="", max_length=120)
    description: str = Field(min_length=10, max_length=2000)


class ChainIn(BaseModel):
    title: str = Field(min_length=6, max_length=140)
    description: str = Field(default="", max_length=2000)
    city: str = Field(default="", max_length=80)
    emoji: str = Field(default="🧭", max_length=8)


class ChainQuestIn(BaseModel):
    quest_id: int


class LinkIn(BaseModel):
    label: str = Field(min_length=2, max_length=120)
    url: HttpUrl


class KnowledgeIn(BaseModel):
    title: str = Field(min_length=10, max_length=160)
    summary: str = Field(min_length=20, max_length=1500)
    duration: str = Field(default="", max_length=120)
    advice: list[str] = Field(default_factory=list, max_length=10)
    difficulties: list[str] = Field(default_factory=list, max_length=10)
    documents: list[str] = Field(default_factory=list, max_length=10)
    websites: list[LinkIn] = Field(default_factory=list, max_length=10)


class KnowledgeTipIn(BaseModel):
    text: str = Field(min_length=10, max_length=600)


class ReportIn(BaseModel):
    target_type: Literal["quest", "profile", "knowledge"]
    target_id: int
    reason: str = Field(min_length=5, max_length=1000)


class ResolveIn(BaseModel):
    action: Literal["complete", "cancel"]
    note: str = Field(default="", max_length=1000)


# =============================================================================
# HANDOVER
# =============================================================================
ItemKind = Literal["room", "furniture", "bike", "kitchen", "books", "tips", "contacts", "other"]


class ArrivalIn(BaseModel):
    city: str = Field(min_length=2, max_length=80)
    school_id: int | None = None
    arriving_on: date


class HandoverItemIn(BaseModel):
    kind: ItemKind
    title: str = Field(min_length=3, max_length=140)
    description: str = Field(default="", max_length=1500)
    price: int | None = Field(default=None, ge=0, le=5000)  # None = free
    price_unit: Literal["", "month"] = ""


class HandoverIn(BaseModel):
    city: str = Field(min_length=2, max_length=80)
    school_id: int | None = None
    leaving_on: date
    heading_to: str = Field(default="", max_length=120)
    note: str = Field(default="", max_length=3000)
    items: list[HandoverItemIn] = Field(default_factory=list, max_length=30)


class HandoverUpdate(BaseModel):
    leaving_on: date | None = None
    heading_to: str | None = Field(default=None, max_length=120)
    note: str | None = Field(default=None, max_length=3000)


class HandoverRequestIn(BaseModel):
    message: str = Field(default="", max_length=1000)
