"""SQLAlchemy models.

Key design decision (see plan §5.3): a profile never stores a single `school_id`.
Schools attended / attending / targeted live in `education_records` with a status
PAST | CURRENT | TARGET.
"""
from datetime import date, datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


# --------------------------------------------------------------------------- profiles
class Profile(Base):
    __tablename__ = "profiles"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(200), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(300))
    role: Mapped[str] = mapped_column(String(20), default="student")  # student | admin

    full_name: Mapped[str] = mapped_column(String(120))
    headline: Mapped[str] = mapped_column(String(200), default="")
    bio: Mapped[str] = mapped_column(Text, default="")
    avatar_emoji: Mapped[str] = mapped_column(String(8), default="🙂")
    avatar_color: Mapped[str] = mapped_column(String(20), default="sun")

    origin_country: Mapped[str] = mapped_column(String(80), default="France")
    city_current: Mapped[str] = mapped_column(String(80), default="")
    city_destination: Mapped[str] = mapped_column(String(80), default="")
    languages: Mapped[list] = mapped_column(JSON, default=list)
    is_international: Mapped[bool] = mapped_column(Boolean, default=False)
    needs_visa: Mapped[bool] = mapped_column(Boolean, default=False)
    study_year: Mapped[str] = mapped_column(String(40), default="")

    # Situation fields used by the roadmap rule engine and the matching engine
    housing_status: Mapped[str] = mapped_column(String(20), default="not_needed")  # looking | found | not_needed
    arrival_stage: Mapped[str] = mapped_column(String(20), default="settled")  # before_arrival | just_arrived | settled
    internship_status: Mapped[str] = mapped_column(String(20), default="not_looking")  # looking | found | not_looking

    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    education: Mapped[list["EducationRecord"]] = relationship(
        back_populates="profile", cascade="all, delete-orphan", order_by="EducationRecord.start_year"
    )
    experiences: Mapped[list["Experience"]] = relationship(back_populates="profile", cascade="all, delete-orphan")
    tags: Mapped[list["ProfileTag"]] = relationship(back_populates="profile", cascade="all, delete-orphan")
    tasks: Mapped[list["UserTask"]] = relationship(back_populates="profile", cascade="all, delete-orphan")


class AuthSession(Base):
    __tablename__ = "auth_sessions"

    token: Mapped[str] = mapped_column(String(100), primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    profile: Mapped[Profile] = relationship()


# --------------------------------------------------------------------------- catalog
class School(Base):
    __tablename__ = "schools"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), index=True)
    short_name: Mapped[str] = mapped_column(String(40), default="")
    city: Mapped[str] = mapped_column(String(80), index=True)
    country: Mapped[str] = mapped_column(String(80), index=True)
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    website: Mapped[str] = mapped_column(String(300), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    school_type: Mapped[str] = mapped_column(String(40), default="university")
    fields: Mapped[list] = mapped_column(JSON, default=list)
    emoji: Mapped[str] = mapped_column(String(8), default="🏫")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    programmes: Mapped[list["Programme"]] = relationship(back_populates="school", cascade="all, delete-orphan")


class Programme(Base):
    __tablename__ = "programmes"

    id: Mapped[int] = mapped_column(primary_key=True)
    school_id: Mapped[int] = mapped_column(ForeignKey("schools.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(200))
    level: Mapped[str] = mapped_column(String(40))  # Bachelor | Master | Engineering | PhD
    field: Mapped[str] = mapped_column(String(80), default="")
    description: Mapped[str] = mapped_column(Text, default="")

    school: Mapped[School] = relationship(back_populates="programmes")


class Company(Base):
    __tablename__ = "companies"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), index=True)
    city: Mapped[str] = mapped_column(String(80))
    country: Mapped[str] = mapped_column(String(80))
    website: Mapped[str] = mapped_column(String(300), default="")
    sector: Mapped[str] = mapped_column(String(80), default="")
    description: Mapped[str] = mapped_column(Text, default="")


class EducationRecord(Base):
    __tablename__ = "education_records"

    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    school_id: Mapped[int] = mapped_column(ForeignKey("schools.id"))
    programme: Mapped[str] = mapped_column(String(200), default="")
    status: Mapped[str] = mapped_column(String(10))  # PAST | CURRENT | TARGET
    start_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    end_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # Verifying that a school exists != verifying that someone studied there.
    attendance_verified: Mapped[bool] = mapped_column(Boolean, default=False)

    profile: Mapped[Profile] = relationship(back_populates="education")
    school: Mapped[School] = relationship()


class Experience(Base):
    __tablename__ = "experiences"

    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    company_id: Mapped[int] = mapped_column(ForeignKey("companies.id"))
    title: Mapped[str] = mapped_column(String(200))
    kind: Mapped[str] = mapped_column(String(20), default="internship")  # internship | job | volunteer
    field: Mapped[str] = mapped_column(String(80), default="")
    year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    description: Mapped[str] = mapped_column(Text, default="")

    profile: Mapped[Profile] = relationship(back_populates="experiences")
    company: Mapped[Company] = relationship()


# --------------------------------------------------------------------------- tags
class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(60), unique=True)
    label: Mapped[str] = mapped_column(String(80))
    kind: Mapped[str] = mapped_column(String(20), default="skill")  # need | skill


class ProfileTag(Base):
    __tablename__ = "profile_tags"
    __table_args__ = (UniqueConstraint("profile_id", "tag_id", "intent"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    tag_id: Mapped[int] = mapped_column(ForeignKey("tags.id", ondelete="CASCADE"))
    intent: Mapped[str] = mapped_column(String(20))  # CAN_HELP | SEEKING | INTERESTED_IN

    profile: Mapped[Profile] = relationship(back_populates="tags")
    tag: Mapped[Tag] = relationship()


# --------------------------------------------------------------------------- roadmap
class TaskTemplate(Base):
    __tablename__ = "task_templates"

    id: Mapped[int] = mapped_column(primary_key=True)
    key: Mapped[str] = mapped_column(String(60), unique=True)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(40))
    # Rule: every key must match. Values are lists of accepted values.
    # e.g. {"housing_status": ["looking"], "is_international": [true]}
    conditions: Mapped[dict] = mapped_column(JSON, default=dict)
    need: Mapped[str | None] = mapped_column(String(40), nullable=True)  # matching need used for helpers
    resource_slugs: Mapped[list] = mapped_column(JSON, default=list)
    sort_order: Mapped[int] = mapped_column(Integer, default=100)
    due_in_days: Mapped[int | None] = mapped_column(Integer, nullable=True)


class UserTask(Base):
    __tablename__ = "user_tasks"
    __table_args__ = (UniqueConstraint("profile_id", "template_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    template_id: Mapped[int] = mapped_column(ForeignKey("task_templates.id"))
    status: Mapped[str] = mapped_column(String(20), default="todo")  # todo | in_progress | done
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    profile: Mapped[Profile] = relationship(back_populates="tasks")
    template: Mapped[TaskTemplate] = relationship()


# --------------------------------------------------------------------------- resources
class Resource(Base):
    __tablename__ = "resources"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True)
    kind: Mapped[str] = mapped_column(String(20))  # city_guide | admin_guide | housing
    title: Mapped[str] = mapped_column(String(200))
    summary: Mapped[str] = mapped_column(Text)
    emoji: Mapped[str] = mapped_column(String(8), default="📘")
    country: Mapped[str] = mapped_column(String(80), default="France")
    city: Mapped[str | None] = mapped_column(String(80), nullable=True)
    category: Mapped[str] = mapped_column(String(40))
    sections: Mapped[list] = mapped_column(JSON, default=list)  # [{title, body, items: []}]
    steps: Mapped[list] = mapped_column(JSON, default=list)
    documents: Mapped[list] = mapped_column(JSON, default=list)
    links: Mapped[list] = mapped_column(JSON, default=list)  # [{label, url}]
    last_verified: Mapped[date | None] = mapped_column(Date, nullable=True)


# --------------------------------------------------------------------------- community
class Question(Base):
    __tablename__ = "questions"

    id: Mapped[int] = mapped_column(primary_key=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"))
    title: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(40))
    tags: Mapped[list] = mapped_column(JSON, default=list)
    city: Mapped[str | None] = mapped_column(String(80), nullable=True)
    school_id: Mapped[int | None] = mapped_column(ForeignKey("schools.id"), nullable=True)
    accepted_answer_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    author: Mapped[Profile] = relationship()
    school: Mapped[School | None] = relationship()
    answers: Mapped[list["Answer"]] = relationship(back_populates="question", cascade="all, delete-orphan")


class Answer(Base):
    __tablename__ = "answers"

    id: Mapped[int] = mapped_column(primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"))
    body: Mapped[str] = mapped_column(Text)
    source_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    question: Mapped[Question] = relationship(back_populates="answers")
    author: Mapped[Profile] = relationship()
    votes: Mapped[list["Vote"]] = relationship(cascade="all, delete-orphan")


class Vote(Base):
    __tablename__ = "votes"
    __table_args__ = (UniqueConstraint("answer_id", "profile_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    answer_id: Mapped[int] = mapped_column(ForeignKey("answers.id", ondelete="CASCADE"))
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"))


class Connection(Base):
    __tablename__ = "connections"

    id: Mapped[int] = mapped_column(primary_key=True)
    requester_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"))
    recipient_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"))
    message: Mapped[str] = mapped_column(Text, default="")
    need: Mapped[str | None] = mapped_column(String(40), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="PENDING")  # PENDING | ACCEPTED | DECLINED
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    responded_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    requester: Mapped[Profile] = relationship(foreign_keys=[requester_id])
    recipient: Mapped[Profile] = relationship(foreign_keys=[recipient_id])
    messages: Mapped[list["Message"]] = relationship(
        cascade="all, delete-orphan", order_by="Message.created_at"
    )


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    connection_id: Mapped[int] = mapped_column(ForeignKey("connections.id", ondelete="CASCADE"), index=True)
    sender_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"))
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


# --------------------------------------------------------------------------- contributions
class Submission(Base):
    __tablename__ = "submissions"

    id: Mapped[int] = mapped_column(primary_key=True)
    submitter_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"))
    kind: Mapped[str] = mapped_column(String(20))  # school | company | programme
    payload: Mapped[dict] = mapped_column(JSON)
    status: Mapped[str] = mapped_column(String(20), default="PENDING")  # PENDING | APPROVED | REJECTED
    review_note: Mapped[str] = mapped_column(Text, default="")
    reviewer_id: Mapped[int | None] = mapped_column(ForeignKey("profiles.id"), nullable=True)
    created_entity_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    submitter: Mapped[Profile] = relationship(foreign_keys=[submitter_id])
    sources: Mapped[list["SubmissionSource"]] = relationship(cascade="all, delete-orphan")


class SubmissionSource(Base):
    __tablename__ = "submission_sources"

    id: Mapped[int] = mapped_column(primary_key=True)
    submission_id: Mapped[int] = mapped_column(ForeignKey("submissions.id", ondelete="CASCADE"))
    url: Mapped[str] = mapped_column(String(400))
    label: Mapped[str] = mapped_column(String(120), default="")
