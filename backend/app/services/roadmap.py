"""Roadmap views and task updates: the steps, in A-to-Z order, grouped in phases (see phases.py)."""
from sqlalchemy.orm import Session

from .. import i18n
from .. import serializers as ser
from ..dao import checklist as tasks, resources as guides
from ..models import Profile, UserTask, now
from ..schemas import TaskUpdate
from . import journey, matching, phases
from .checklist import generate_tasks, progress
from .errors import ServiceError


CATEGORY_META = {
    "Academic": "🎓", "Housing": "🏠", "Administration": "📄", "Healthcare": "🩺",
    "Money": "💶", "Integration": "🎉", "City": "🚲", "Career": "💼", "Orientation": "🧭",
}


def _task_dict(db: Session, t: UserTask, me: Profile, with_helpers: bool, lang: str = "en") -> dict:
    tpl = t.template
    resources = guides.by_slugs(db, tpl.resource_slugs or [])
    title, description = i18n.task_text(tpl.key, tpl.title, tpl.description, lang)
    by_key = {x.template.key: x for x in me.tasks}
    data = {
        "id": t.id,
        "key": tpl.key,
        "title": title,
        "description": description,
        "category": tpl.category,  # English key (colours); category_label is what to display
        "category_label": i18n.category(tpl.category, lang),
        "phase": phases.phase_of(tpl.key),
        # steps that come before this one; information, not a lock
        "after": [{**p, "title": i18n.task_text(p["key"], p["title"], "", lang)[0]}
                  for p in phases.prerequisites(t, by_key)],
        "emoji": CATEGORY_META.get(tpl.category, "✅"),
        "status": t.status,
        "due_date": t.due_date.isoformat() if t.due_date else None,
        "need": tpl.need,
        "resources": [ser.resource_brief(r) for r in resources],
        "helpers": [],
        "ask": None,
        "link": None,
    }
    if with_helpers:
        # everything that gets this step done, in one place: guides, people, the forum
        data.update(journey.step_extras(db, me, tpl.key, matching.relevant_city(me)))
        if tpl.need:
            data["helpers"] = [
                {"profile": ser.profile_card(r["profile"]), "score": r["score"], "reasons": r["reasons"][:2]}
                for r in matching.recommend(db, me, tpl.need, limit=2, lang=lang)
            ]
    return data


def _roadmap(db: Session, me: Profile, lang: str = "en") -> dict:
    tasks = sorted(me.tasks, key=phases.order_key)  # A to Z: phase by phase, then the rule order
    return {
        "progress": progress(me.tasks),
        "phases": phases.summary(tasks),
        "tasks": [_task_dict(db, t, me, with_helpers=t.status != "done", lang=lang) for t in tasks],
    }


def get_roadmap(db: Session, me: Profile, lang: str = "en"):
    if not me.tasks:
        generate_tasks(db, me)
        db.commit()
    return _roadmap(db, me, lang)


def regenerate(db: Session, me: Profile, lang: str = "en"):
    result = generate_tasks(db, me)
    db.commit()
    return {**_roadmap(db, me, lang), "changes": result}


def update_task(task_id: int, body: TaskUpdate, db: Session, me: Profile, lang: str = "en"):
    task = tasks.get_task(db, task_id)
    if task is None or task.profile_id != me.id:
        raise ServiceError(404, "Task not found.")
    task.status = body.status
    task.completed_at = now() if body.status == "done" else None
    db.commit()
    db.refresh(me)
    return {
        "task": _task_dict(db, task, me, with_helpers=False, lang=lang),
        "progress": progress(me.tasks),
        "phases": phases.summary(sorted(me.tasks, key=phases.order_key)),
    }
