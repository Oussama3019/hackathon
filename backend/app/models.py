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


# =========================================================================== QUEST SYSTEM
# Four quest categories (what students do) + three mechanics (chains, knowledge, rewards).
# See docs/QUESTS.md.
class Quest(Base):
    __tablename__ = "quests"

    id: Mapped[int] = mapped_column(primary_key=True)
    creator_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"), index=True)
    category: Mapped[str] = mapped_column(String(20), index=True)  # find_exchange | social | help_learn | challenge
    mode: Mapped[str] = mapped_column(String(20))  # request | offer | event | challenge
    kind: Mapped[str] = mapped_column(String(30))  # housing, furniture, coffee, tutoring, guide…
    title: Mapped[str] = mapped_column(String(140))
    description: Mapped[str] = mapped_column(Text)
    city: Mapped[str] = mapped_column(String(80), index=True)
    area: Mapped[str] = mapped_column(String(120), default="")  # approximate location, never an address
    online: Mapped[bool] = mapped_column(Boolean, default=False)
    visibility: Mapped[str] = mapped_column(String(10), default="public")  # public | city
    status: Mapped[str] = mapped_column(String(30), default="OPEN", index=True)
    start_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    deadline: Mapped[date | None] = mapped_column(Date, nullable=True)
    max_participants: Mapped[int | None] = mapped_column(Integer, nullable=True)
    price: Mapped[float | None] = mapped_column(Float, nullable=True)  # price (offer) or budget (request), EUR
    details: Mapped[dict] = mapped_column(JSON, default=dict)  # validated category-specific fields
    sponsor: Mapped[str | None] = mapped_column(String(120), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    creator: Mapped[Profile] = relationship()
    participants: Mapped[list["QuestParticipant"]] = relationship(
        back_populates="quest", cascade="all, delete-orphan", order_by="QuestParticipant.joined_at"
    )
    completions: Mapped[list["QuestCompletion"]] = relationship(cascade="all, delete-orphan")
    contributions: Mapped[list["QuestContribution"]] = relationship(
        cascade="all, delete-orphan", order_by="QuestContribution.created_at"
    )
    chain_items: Mapped[list["QuestChainItem"]] = relationship(back_populates="quest")


class QuestParticipant(Base):
    __tablename__ = "quest_participants"
    __table_args__ = (UniqueConstraint("quest_id", "profile_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    quest_id: Mapped[int] = mapped_column(ForeignKey("quests.id", ondelete="CASCADE"), index=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(20), default="JOINED")  # JOINED | WAITLISTED | LEFT
    message: Mapped[str] = mapped_column(Text, default="")
    joined_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    quest: Mapped[Quest] = relationship(back_populates="participants")
    profile: Mapped[Profile] = relationship()


class QuestCompletion(Base):
    """A confirmation expected from one participant after the creator marks the quest as done."""

    __tablename__ = "quest_completions"
    __table_args__ = (UniqueConstraint("quest_id", "participant_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    quest_id: Mapped[int] = mapped_column(ForeignKey("quests.id", ondelete="CASCADE"), index=True)
    participant_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"))
    confirmation_status: Mapped[str] = mapped_column(String(20), default="PENDING")  # PENDING | CONFIRMED | DISPUTED
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    participant: Mapped[Profile] = relationship()


class QuestContribution(Base):
    """One participant's piece of work in a collective challenge, verified by the organiser."""

    __tablename__ = "quest_contributions"

    id: Mapped[int] = mapped_column(primary_key=True)
    quest_id: Mapped[int] = mapped_column(ForeignKey("quests.id", ondelete="CASCADE"), index=True)
    participant_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"))
    role: Mapped[str] = mapped_column(String(120), default="")  # which expected contribution it covers
    description: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="SUBMITTED")  # SUBMITTED | VERIFIED | REJECTED
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    participant: Mapped[Profile] = relationship()


class QuestChain(Base):
    __tablename__ = "quest_chains"

    id: Mapped[int] = mapped_column(primary_key=True)
    creator_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"))
    title: Mapped[str] = mapped_column(String(140))
    description: Mapped[str] = mapped_column(Text, default="")
    city: Mapped[str] = mapped_column(String(80), default="")
    emoji: Mapped[str] = mapped_column(String(8), default="🧭")
    status: Mapped[str] = mapped_column(String(20), default="ACTIVE")  # ACTIVE | COMPLETED | ARCHIVED
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    creator: Mapped[Profile] = relationship()
    items: Mapped[list["QuestChainItem"]] = relationship(
        back_populates="chain", cascade="all, delete-orphan", order_by="QuestChainItem.position"
    )


class QuestChainItem(Base):
    __tablename__ = "quest_chain_items"
    __table_args__ = (UniqueConstraint("chain_id", "quest_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    chain_id: Mapped[int] = mapped_column(ForeignKey("quest_chains.id", ondelete="CASCADE"), index=True)
    quest_id: Mapped[int] = mapped_column(ForeignKey("quests.id", ondelete="CASCADE"))
    position: Mapped[int] = mapped_column(Integer)
    prerequisite_item_id: Mapped[int | None] = mapped_column(ForeignKey("quest_chain_items.id"), nullable=True)

    chain: Mapped[QuestChain] = relationship(back_populates="items")
    quest: Mapped[Quest] = relationship(back_populates="chain_items")


class KnowledgeCard(Base):
    __tablename__ = "knowledge_cards"

    id: Mapped[int] = mapped_column(primary_key=True)
    source_quest_id: Mapped[int | None] = mapped_column(ForeignKey("quests.id"), unique=True, nullable=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"))
    title: Mapped[str] = mapped_column(String(160))
    summary: Mapped[str] = mapped_column(Text)
    # {"duration", "difficulties": [], "advice": [], "documents": [], "websites": [{label, url}],
    #  "tips": [{profile_id, name, text}]}
    content: Mapped[dict] = mapped_column(JSON, default=dict)
    city: Mapped[str] = mapped_column(String(80), index=True)
    category: Mapped[str] = mapped_column(String(20))
    kind: Mapped[str] = mapped_column(String(30), default="")
    school_id: Mapped[int | None] = mapped_column(ForeignKey("schools.id"), nullable=True)
    publication_status: Mapped[str] = mapped_column(String(20), default="PUBLISHED")  # PUBLISHED | HIDDEN
    published_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    last_reviewed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    author: Mapped[Profile] = relationship()
    source_quest: Mapped[Quest | None] = relationship()
    contributors: Mapped[list["KnowledgeContributor"]] = relationship(cascade="all, delete-orphan")


class KnowledgeContributor(Base):
    __tablename__ = "knowledge_contributors"
    __table_args__ = (UniqueConstraint("card_id", "profile_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    card_id: Mapped[int] = mapped_column(ForeignKey("knowledge_cards.id", ondelete="CASCADE"))
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"))

    profile: Mapped[Profile] = relationship()


class PointTransaction(Base):
    """Append-only ledger: balances are always SUM(amount); the browser never sends a balance."""

    __tablename__ = "point_transactions"
    # source_key makes rewards idempotent: one contribution can never pay twice
    __table_args__ = (UniqueConstraint("profile_id", "currency", "source_key"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    currency: Mapped[str] = mapped_column(String(4))  # XP | CC
    amount: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(String(200))
    source_key: Mapped[str] = mapped_column(String(80))
    source_quest_id: Mapped[int | None] = mapped_column(ForeignKey("quests.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class Reward(Base):
    __tablename__ = "rewards"

    id: Mapped[int] = mapped_column(primary_key=True)
    partner_name: Mapped[str] = mapped_column(String(120))
    title: Mapped[str] = mapped_column(String(140))
    description: Mapped[str] = mapped_column(Text, default="")
    emoji: Mapped[str] = mapped_column(String(8), default="🎁")
    coin_cost: Mapped[int] = mapped_column(Integer)
    stock: Mapped[int] = mapped_column(Integer, default=0)
    expiry_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    conditions: Mapped[str] = mapped_column(Text, default="")
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class RewardRedemption(Base):
    __tablename__ = "reward_redemptions"

    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    reward_id: Mapped[int] = mapped_column(ForeignKey("rewards.id"))
    redemption_code: Mapped[str] = mapped_column(String(40), unique=True)
    status: Mapped[str] = mapped_column(String(20), default="ISSUED")  # ISSUED | USED | EXPIRED
    redeemed_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    reward: Mapped[Reward] = relationship()


class Report(Base):
    __tablename__ = "reports"

    id: Mapped[int] = mapped_column(primary_key=True)
    reporter_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"))
    target_type: Mapped[str] = mapped_column(String(20))  # quest | profile | knowledge
    target_id: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="OPEN")  # OPEN | CLOSED
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    reporter: Mapped[Profile] = relationship()


# =============================================================================
# HANDOVER — students who leave pass their life on to students who arrive
# (room, bike, furniture, tips, contacts). All in new tables, so an existing
# database only needs `create_all` (run at startup), not a migration.
# =============================================================================
class Arrival(Base):
    """When and where a student arrives (used to match them with students who leave)."""
    __tablename__ = "arrivals"

    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), unique=True)
    city: Mapped[str] = mapped_column(String(80))
    school_id: Mapped[int | None] = mapped_column(ForeignKey("schools.id"), nullable=True)
    arriving_on: Mapped[date] = mapped_column(Date)

    school: Mapped[School | None] = relationship()


class Handover(Base):
    """A student who leaves a city, and everything they pass on."""
    __tablename__ = "handovers"

    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), unique=True)
    city: Mapped[str] = mapped_column(String(80), index=True)
    school_id: Mapped[int | None] = mapped_column(ForeignKey("schools.id"), nullable=True)
    leaving_on: Mapped[date] = mapped_column(Date)
    heading_to: Mapped[str] = mapped_column(String(120), default="")
    note: Mapped[str] = mapped_column(Text, default="")  # "what I wish I'd known"
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    profile: Mapped[Profile] = relationship()
    school: Mapped[School | None] = relationship()
    items: Mapped[list["HandoverItem"]] = relationship(
        back_populates="handover", cascade="all, delete-orphan", order_by="HandoverItem.id"
    )


class HandoverItem(Base):
    __tablename__ = "handover_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    handover_id: Mapped[int] = mapped_column(ForeignKey("handovers.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(20))  # room | furniture | bike | kitchen | books | tips | contacts | other
    title: Mapped[str] = mapped_column(String(140))
    description: Mapped[str] = mapped_column(Text, default="")
    price: Mapped[int | None] = mapped_column(Integer, nullable=True)  # euros; None = free
    price_unit: Mapped[str] = mapped_column(String(20), default="")  # "" | "month"
    status: Mapped[str] = mapped_column(String(20), default="AVAILABLE")  # AVAILABLE | TAKEN
    taken_by_id: Mapped[int | None] = mapped_column(ForeignKey("profiles.id"), nullable=True)

    handover: Mapped[Handover] = relationship(back_populates="items")
    taken_by: Mapped[Profile | None] = relationship()
    requests: Mapped[list["HandoverRequest"]] = relationship(
        back_populates="item", cascade="all, delete-orphan", order_by="HandoverRequest.created_at"
    )


class HandoverRequest(Base):
    """An arriving student asks to take over an item."""
    __tablename__ = "handover_requests"
    __table_args__ = (UniqueConstraint("item_id", "profile_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("handover_items.id", ondelete="CASCADE"), index=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    message: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(20), default="PENDING")  # PENDING | ACCEPTED | DECLINED
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)

    item: Mapped[HandoverItem] = relationship(back_populates="requests")
    profile: Mapped[Profile] = relationship()
