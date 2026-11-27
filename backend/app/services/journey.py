"""The journey: roadmap steps and quests are one thing.

Each roadmap step (task template key) says which quests help with it. The roadmap uses this to show,
inside every step, the open quests that can get it done and a pre-filled "ask the community" quest.
A quest posted from a step remembers it (`quest.details["step"]`): posting moves the step to
"in progress", and when the quest is completed the step is ticked for its creator.
"""
from sqlalchemy.orm import Session

from ..dao import checklist as task_dao
from ..dao import quests as quest_dao
from ..models import Profile, Quest, now
from .errors import ServiceError

# step key -> quests that help (category, kind or None = any kind), words that make a knowledge card
# relevant ("tips"), what a student who leaves can pass on for it ("handover"), and the quest to post
# when stuck ("ask")
STEPS: dict[str, dict] = {
    "confirm_admission": {
        "match": [("help_learn", "orientation"), ("help_learn", "studies")],
        "ask": {"category": "help_learn", "mode": "request", "kind": "orientation",
                "title": "Questions about enrolling at my school"},
    },
    "pay_cvec": {
        "match": [("help_learn", "paperwork")],
        "ask": {"category": "help_learn", "mode": "request", "kind": "paperwork",
                "title": "Can someone walk me through the CVEC payment?"},
    },
    "visa_documents": {
        "match": [("help_learn", "paperwork")],
        "ask": {"category": "help_learn", "mode": "request", "kind": "paperwork",
                "title": "Can someone check my student visa file?"},
    },
    "validate_visa": {
        "match": [("help_learn", "paperwork")],
        "ask": {"category": "help_learn", "mode": "request", "kind": "paperwork",
                "title": "Help validating my long-stay visa online"},
    },
    "find_accommodation": {
        "match": [("find_exchange", "housing"), ("find_exchange", "roommate")],
        "handover": {"kinds": ["room"]},
        "tips": ["room", "flat", "housing", "landlord"],
        "ask": {"category": "find_exchange", "mode": "request", "kind": "housing",
                "title": "Looking for a room in Rennes"},
    },
    "health_insurance": {
        "match": [("help_learn", "paperwork")],
        "ask": {"category": "help_learn", "mode": "request", "kind": "paperwork",
                "title": "Help registering for French health insurance"},
    },
    "bank_account": {
        "match": [("help_learn", "paperwork")],
        "ask": {"category": "help_learn", "mode": "request", "kind": "paperwork",
                "title": "Which bank account should I open as a student?"},
    },
    "apply_caf": {
        "match": [("help_learn", "paperwork")],
        "tips": ["caf"],
        "handover": {"kinds": ["tips"], "words": ["caf"]},
        "ask": {"category": "help_learn", "mode": "request", "kind": "paperwork",
                "title": "Can someone help me with my CAF application?"},
    },
    "transport_card": {
        "match": [("find_exchange", "bike")],
        "handover": {"kinds": ["bike"]},
        "ask": {"category": "find_exchange", "mode": "request", "kind": "bike",
                "title": "Looking for a second-hand bike"},
    },
    "student_associations": {
        "match": [("social", None)],
        "handover": {"kinds": ["contacts"], "words": ["club", "association", "friends"]},
        "ask": {"category": "social", "mode": "event", "kind": "coffee",
                "title": "Coffee to meet other new students"},
    },
    "internship_cv": {
        "match": [("help_learn", "cv")],
        "ask": {"category": "help_learn", "mode": "request", "kind": "cv",
                "title": "Can someone review my CV for French recruiters?"},
    },
    "internship_apply": {
        "match": [("help_learn", "cv")],
        "handover": {"kinds": ["contacts"], "words": ["intern"]},
        "ask": {"category": "help_learn", "mode": "request", "kind": "cv",
                "title": "Tips for my internship applications"},
    },
    "explore_target": {
        "match": [("help_learn", "orientation"), ("help_learn", "studies")],
        "ask": {"category": "help_learn", "mode": "request", "kind": "orientation",
                "title": "Talk to a student from my target school"},
        "link": {"to": "/explore", "label": "Open the schools map"},
    },
}

OPEN_STATUSES = ["OPEN", "JOINED", "IN_PROGRESS", "AWAITING_CONFIRMATION"]


def _helps(quest: Quest, key: str) -> bool:
    return any(quest.category == c and (k is None or quest.kind == k) for c, k in STEPS.get(key, {}).get("match", []))


def quests_for_step(db: Session, me: Profile, key: str, limit: int = 3) -> list[dict]:
    """Open quests that help with this step: the student's own quests first, then local ones."""
    from . import quests as quest_service  # local import: quests imports this module

    if key not in STEPS:
        return []
    city = quest_service.relevant_city(me).lower()
    found: dict[int, Quest] = {}
    for category, kind in STEPS[key]["match"]:
        for q in quest_dao.search(db, category=category, kind=kind, statuses=OPEN_STATUSES):
            if quest_service.effective_status(q) == "EXPIRED" or not quest_service._visible(q, me):
                continue
            if q.city.lower() != city and not q.online and q.creator_id != me.id:
                continue
            found[q.id] = q
    ranked = sorted(found.values(), key=lambda q: (
        q.creator_id != me.id,  # my own quest for this step first
        (q.details or {}).get("step") != key,
        -quest_service._relevance(q, me),
    ))
    return [quest_service.quest_card(q, me) for q in ranked[:limit]]


def knowledge_for_step(db: Session, key: str, city: str) -> list[dict]:
    """A tip card from students who did it — only when the card is really about this step."""
    from .knowledge import card_brief

    words = STEPS.get(key, {}).get("tips", [])
    cards = []
    for category, kind in STEPS.get(key, {}).get("match", []):
        cards += [c for c in quest_dao.search_cards(db, category=category, kind=kind)
                  if c not in cards and any(w in f"{c.title} {c.summary}".lower() for w in words)]
    cards.sort(key=lambda c: c.city.lower() != (city or "").lower())
    return [card_brief(c) for c in cards[:1]]


def step_extras(db: Session, me: Profile, key: str, city: str) -> dict:
    from . import handovers  # local import: keeps journey importable from quests

    meta = STEPS.get(key, {})
    passed_on = meta.get("handover")
    return {
        # what students who leave pass on for this step (shown first: it is the most concrete help)
        "handover_items": handovers.items_for_step(db, me, passed_on["kinds"], passed_on.get("words"))
        if passed_on else [],
        "quests": quests_for_step(db, me, key),
        "knowledge": knowledge_for_step(db, key, city),
        "ask": {**meta["ask"], "step": key} if "ask" in meta else None,
        "link": meta.get("link"),
    }


# ------------------------------------------------------------------ quest <-> step
def attach_step(db: Session, me: Profile, quest: Quest, key: str) -> None:
    """Called when a quest is posted from a roadmap step: remember it and start the step."""
    task = task_dao.task_by_key(db, me.id, key)
    if task is None:
        raise ServiceError(404, "This step is not on your roadmap.")
    quest.details = {**(quest.details or {}), "step": key}
    if task.status == "todo":
        task.status = "in_progress"


def complete_step(db: Session, quest: Quest) -> dict | None:
    """The quest is completed: tick the step it was posted from, for its creator."""
    key = (quest.details or {}).get("step")
    if not key:
        return None
    task = task_dao.task_by_key(db, quest.creator_id, key)
    if task is None or task.status == "done":
        return None
    task.status, task.completed_at = "done", now()
    return {"key": key, "title": task.template.title}


def my_steps(me: Profile | None) -> list[dict]:
    """The student's roadmap steps, in roadmap order (loaded once per request)."""
    if me is None:
        return []
    tasks = sorted(me.tasks, key=lambda t: t.template.sort_order)
    return [{"key": t.template.key, "title": t.template.title, "status": t.status} for t in tasks]


def step_for(quest: Quest, steps: list[dict], me: Profile | None) -> dict | None:
    """Which of my roadmap steps this quest belongs to: the step I posted it from,
    otherwise the first open step it helps with."""
    if me is None:
        return None
    posted_from = (quest.details or {}).get("step")
    if quest.creator_id == me.id and posted_from:
        return next((s for s in steps if s["key"] == posted_from), None)
    return next((s for s in steps if s["status"] != "done" and _helps(quest, s["key"])), None)
