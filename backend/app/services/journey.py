"""The journey: roadmap steps, and how quests relate to them.

Each roadmap step (task template key) says which quests help with it. The roadmap uses this to show,
inside every step, the open quests that can get it done and a pre-filled "ask the community" quest.
A quest posted from a step remembers it (`quest.details["step"]`): posting moves the step to
"in progress", and when the quest is completed the step is ticked for its creator.
"""
from sqlalchemy.orm import Session

from .. import i18n
from ..dao import checklist as task_dao
from ..models import Profile, Quest, now
from .errors import ServiceError

# step key -> quests that help with it (category, kind or None = any kind): used on the Quests page to label
# flyers with "your step", and by quests posted from a step
STEPS: dict[str, dict] = {
    "confirm_admission": {
        "match": [("help_learn", "orientation"), ("help_learn", "studies")],
    },
    "pay_cvec": {
        "match": [("help_learn", "paperwork")],
    },
    "visa_documents": {
        "match": [("help_learn", "paperwork")],
    },
    "validate_visa": {
        "match": [("help_learn", "paperwork")],
    },
    "find_accommodation": {
        "match": [("find_exchange", "housing"), ("find_exchange", "roommate")],
    },
    "health_insurance": {
        "match": [("help_learn", "paperwork")],
    },
    "bank_account": {
        "match": [("help_learn", "paperwork")],
    },
    "apply_caf": {
        "match": [("help_learn", "paperwork")],
    },
    "transport_card": {
        "match": [("find_exchange", "bike")],
    },
    "student_associations": {
        "match": [("social", None)],
    },
    "internship_cv": {
        "match": [("help_learn", "cv")],
    },
    "internship_apply": {
        "match": [("help_learn", "cv")],
    },
    "explore_target": {
        "match": [("help_learn", "orientation"), ("help_learn", "studies")],
        "link": {"to": "/explore", "label": "Open the schools map"},
    },
}

# While settling in, a stuck student asks the Q&A forum (quests come later, once settled):
# step key -> forum category + pre-filled question title.
FORUM_ASK: dict[str, dict] = {
    "confirm_admission": {"category": "academic", "title": "Questions about enrolling at my school"},
    "pay_cvec": {"category": "administration", "title": "How do I pay the CVEC as a new student?"},
    "visa_documents": {"category": "administration", "title": "Which documents did you need for your student visa?"},
    "validate_visa": {"category": "administration", "title": "How do I validate my long-stay visa online?"},
    "find_accommodation": {"category": "housing", "title": "Looking for a room in Rennes — where should I search?"},
    "health_insurance": {"category": "administration", "title": "How do I register for French health insurance?"},
    "bank_account": {"category": "administration", "title": "Which bank account should I open as a student?"},
    "apply_caf": {"category": "administration", "title": "Can someone help me with my CAF application?"},
    "transport_card": {"category": "student_life", "title": "Bus card or bike: how do you get around Rennes?"},
    "student_associations": {"category": "student_life", "title": "Which student associations should I join?"},
    "internship_cv": {"category": "internship", "title": "Can someone review my CV for French recruiters?"},
    "internship_apply": {"category": "internship", "title": "Where do Rennes students find internships?"},
    "explore_target": {"category": "academic", "title": "Is anyone studying at the school I'm aiming for?"},
}



def _helps(quest: Quest, key: str) -> bool:
    return any(quest.category == c and (k is None or quest.kind == k) for c, k in STEPS.get(key, {}).get("match", []))


def step_extras(db: Session, me: Profile, key: str, city: str) -> dict:
    """What a roadmap step shows besides guides and helpers: the forum question to ask, an extra link.
    Quests are not shown inside steps: they come after settling in (see the Quests page)."""
    return {"ask": FORUM_ASK.get(key), "link": STEPS.get(key, {}).get("link")}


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
    lang = i18n.current_lang()
    return [{"key": t.template.key, "title": i18n.task_text(t.template.key, t.template.title, "", lang)[0], "status": t.status}
            for t in tasks]


def step_for(quest: Quest, steps: list[dict], me: Profile | None) -> dict | None:
    """Which of my roadmap steps this quest belongs to: the step I posted it from,
    otherwise the first open step it helps with."""
    if me is None:
        return None
    posted_from = (quest.details or {}).get("step")
    if quest.creator_id == me.id and posted_from:
        return next((s for s in steps if s["key"] == posted_from), None)
    return next((s for s in steps if s["status"] != "done" and _helps(quest, s["key"])), None)
