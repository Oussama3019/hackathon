"""Contextual matching (plan §3.1.C).

    S(u, v | b) = sum_k  w_k(b) * s_k(u, v)

Each signal s_k is in [0, 1] and comes with a human-readable reason, so the UI can
always explain *why* a profile is recommended. The score is an illustrative relevance
score, not a probability.
"""
from dataclasses import dataclass

from sqlalchemy.orm import Session, selectinload

from ..models import Answer, EducationRecord, Experience, Profile, ProfileTag, Question

NEEDS = {
    "housing": {"label": "Housing", "emoji": "🏠", "question_category": "housing"},
    "administration": {"label": "Paperwork", "emoji": "📄", "question_category": "administration"},
    "orientation": {"label": "Orientation", "emoji": "🧭", "question_category": "academic"},
    "internship": {"label": "Internship", "emoji": "💼", "question_category": "internship"},
    "student_life": {"label": "Student life", "emoji": "🎉", "question_category": "student_life"},
}

# Weights per need: what matters depends on what the student is looking for.
WEIGHTS: dict[str, dict[str, float]] = {
    "housing": {"can_help": 0.30, "same_city": 0.25, "housing_exp": 0.20,
                "same_school": 0.10, "interests": 0.05, "community": 0.10},
    "administration": {"can_help": 0.30, "admin_exp": 0.25, "same_origin": 0.15,
                       "same_city": 0.10, "same_school": 0.05, "community": 0.15},
    "orientation": {"can_help": 0.25, "target_school": 0.40, "interests": 0.20, "community": 0.15},
    "internship": {"can_help": 0.25, "internship_exp": 0.35, "interests": 0.25,
                   "same_school": 0.05, "community": 0.10},
    "student_life": {"can_help": 0.20, "same_school": 0.30, "same_city": 0.20,
                     "interests": 0.20, "community": 0.10},
}

MIN_SCORE = 0.25


@dataclass
class Signal:
    value: float
    reason: str


def _tags(p: Profile, intent: str) -> set[str]:
    return {t.tag.slug for t in p.tags if t.intent == intent}


def _schools(p: Profile, *statuses: str) -> dict[int, str]:
    return {e.school_id: (e.school.short_name or e.school.name) for e in p.education if e.status in statuses}


def relevant_city(p: Profile) -> str:
    """The city that matters for the student: destination before arrival, else current city."""
    if p.arrival_stage == "before_arrival" and p.city_destination:
        return p.city_destination
    return p.city_current


def _signals(u: Profile, v: Profile, need: str, accepted_counts: dict[int, int]) -> dict[str, Signal]:
    s: dict[str, Signal] = {}
    label = NEEDS[need]["label"].lower()

    if need in _tags(v, "CAN_HELP"):
        s["can_help"] = Signal(1.0, f"Offers help with {label}.")

    city_u = relevant_city(u)
    if city_u and v.city_current and v.city_current.lower() == city_u.lower():
        s["same_city"] = Signal(1.0, f"Lives in {v.city_current}.")

    shared = set(_schools(u, "CURRENT", "TARGET")) & set(_schools(v, "CURRENT", "PAST"))
    if shared:
        names = ", ".join(_schools(v, "CURRENT", "PAST")[i] for i in shared)
        s["same_school"] = Signal(1.0, f"Same school: {names}.")

    targets = _schools(u, "TARGET")
    v_attended = _schools(v, "CURRENT", "PAST")
    hit = set(targets) & set(v_attended)
    if hit:
        names = ", ".join(targets[i] for i in hit)
        s["target_school"] = Signal(1.0, f"Studies or studied at {names}, a school you are aiming for.")

    interests_u = _tags(u, "INTERESTED_IN") | _tags(u, "CAN_HELP")
    interests_v = _tags(v, "INTERESTED_IN") | _tags(v, "CAN_HELP")
    interests_u -= set(NEEDS)
    interests_v -= set(NEEDS)
    common = interests_u & interests_v
    if common:
        jaccard = len(common) / len(interests_u | interests_v)
        names = ", ".join(sorted(common)[:3]).replace("-", " ")
        s["interests"] = Signal(min(1.0, jaccard * 2), f"Shared interests: {names}.")

    if v.housing_status == "found" and city_u and v.city_current.lower() == city_u.lower():
        s["housing_exp"] = Signal(1.0, f"Already found student accommodation in {v.city_current}.")

    if v.is_international and v.arrival_stage == "settled":
        s["admin_exp"] = Signal(1.0, "Already went through the French paperwork as an international student.")

    if u.is_international and v.origin_country and v.origin_country == u.origin_country:
        s["same_origin"] = Signal(1.0, f"Also came from {v.origin_country}.")

    internships = [x for x in v.experiences if x.kind == "internship"]
    if internships:
        same_city = [x for x in internships if x.company.city.lower() == (u.city_destination or u.city_current).lower()]
        value = min(1.0, 0.6 + 0.2 * len(internships) + (0.2 if same_city else 0))
        where = f" at {internships[0].company.name}" if internships else ""
        s["internship_exp"] = Signal(value, f"Did an internship{where}.")

    answers = accepted_counts.get(v.id, 0)
    if answers:
        plural = "s" if answers > 1 else ""
        s["community"] = Signal(min(1.0, answers / 2), f"{answers} accepted answer{plural} on {label} questions.")

    return s


def _accepted_counts(db: Session, need: str) -> dict[int, int]:
    category = NEEDS[need]["question_category"]
    rows = (
        db.query(Answer.author_id)
        .join(Question, Question.accepted_answer_id == Answer.id)
        .filter(Question.category == category)
        .all()
    )
    counts: dict[int, int] = {}
    for (author_id,) in rows:
        counts[author_id] = counts.get(author_id, 0) + 1
    return counts


def _load_profiles(db: Session):
    return (
        db.query(Profile)
        .options(
            selectinload(Profile.tags).selectinload(ProfileTag.tag),
            selectinload(Profile.education).selectinload(EducationRecord.school),
            selectinload(Profile.experiences).selectinload(Experience.company),
        )
        .filter(Profile.role == "student")
        .all()
    )


def score(u: Profile, v: Profile, need: str, accepted_counts: dict[int, int]) -> tuple[float, list[str]]:
    weights = WEIGHTS[need]
    signals = _signals(u, v, need, accepted_counts)
    total = 0.0
    contributions = []
    for key, w in weights.items():
        sig = signals.get(key)
        if sig:
            total += w * sig.value
            contributions.append((w * sig.value, sig.reason))
    contributions.sort(key=lambda c: -c[0])
    return round(total, 3), [reason for _, reason in contributions]


def recommend(db: Session, user: Profile, need: str, limit: int = 6) -> list[dict]:
    if need not in WEIGHTS:
        raise ValueError(f"Unknown need: {need}")
    accepted = _accepted_counts(db, need)
    results = []
    for v in _load_profiles(db):
        if v.id == user.id:
            continue
        total, reasons = score(user, v, need, accepted)
        if total < MIN_SCORE:
            continue
        results.append({"profile_id": v.id, "score": total, "reasons": reasons, "profile": v})
    results.sort(key=lambda r: -r["score"])
    return results[:limit]


def primary_need(user: Profile) -> str:
    seeking = [t.tag.slug for t in user.tags if t.intent == "SEEKING" and t.tag.slug in NEEDS]
    if user.housing_status == "looking":
        return "housing"
    if user.internship_status == "looking":
        return "internship"
    return seeking[0] if seeking else "student_life"
