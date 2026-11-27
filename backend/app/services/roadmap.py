"""Roadmap views and task updates."""
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import checklist as tasks, resources as guides
from ..models import Profile, UserTask, now
from ..schemas import TaskUpdate
from . import journey, matching
from .checklist import generate_tasks, progress
from .errors import ServiceError


CATEGORY_META = {
    "Academic": "🎓", "Housing": "🏠", "Administration": "📄", "Healthcare": "🩺",
    "Money": "💶", "Integration": "🎉", "City": "🚲", "Career": "💼", "Orientation": "🧭",
}


def _task_dict(db: Session, t: UserTask, me: Profile, with_helpers: bool) -> dict:
    tpl = t.template
    resources = guides.by_slugs(db, tpl.resource_slugs or [])
    data = {
        "id": t.id,
        "key": tpl.key,
        "title": tpl.title,
        "description": tpl.description,
        "category": tpl.category,
        "emoji": CATEGORY_META.get(tpl.category, "✅"),
        "status": t.status,
        "due_date": t.due_date.isoformat() if t.due_date else None,
        "need": tpl.need,
        "resources": [ser.resource_brief(r) for r in resources],
        "helpers": [],
        "quests": [],
        "handover_items": [],
        "knowledge": [],
        "ask": None,
        "link": None,
    }
    if with_helpers:
        # everything that gets this step done, in one place: quests, people, tips, guides
        data.update(journey.step_extras(db, me, tpl.key, matching.relevant_city(me)))
        if tpl.need:
            data["helpers"] = [
                {"profile": ser.profile_card(r["profile"]), "score": r["score"], "reasons": r["reasons"][:2]}
                for r in matching.recommend(db, me, tpl.need, limit=2)
            ]
    return data


def _roadmap(db: Session, me: Profile) -> dict:
    tasks = sorted(me.tasks, key=lambda t: (t.status == "done", t.template.sort_order))
    return {
        "progress": progress(me.tasks),
        "tasks": [_task_dict(db, t, me, with_helpers=t.status != "done") for t in tasks],
    }


def get_roadmap(db: Session, me: Profile):
    if not me.tasks:
        generate_tasks(db, me)
        db.commit()
    return _roadmap(db, me)


def regenerate(db: Session, me: Profile):
    result = generate_tasks(db, me)
    db.commit()
    return {**_roadmap(db, me), "changes": result}


def update_task(task_id: int, body: TaskUpdate, db: Session, me: Profile):
    task = tasks.get_task(db, task_id)
    if task is None or task.profile_id != me.id:
        raise ServiceError(404, "Task not found.")
    task.status = body.status
    task.completed_at = now() if body.status == "done" else None
    db.commit()
    db.refresh(me)
    return {"task": _task_dict(db, task, me, with_helpers=False), "progress": progress(me.tasks)}
