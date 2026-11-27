"""Roadmap rule engine (plan §3.1.B).

No generative AI: each task template carries simple conditions on the profile.
Generation is idempotent:
  - a template that matches and has no task yet -> task created
  - a template that matches and already has a task -> kept as is (status preserved)
  - a template that no longer matches -> its task is removed, UNLESS it is done
"""
from datetime import date, timedelta

from sqlalchemy.orm import Session

from ..dao import checklist as tasks
from ..models import Profile, TaskTemplate, UserTask


def _facts(p: Profile) -> dict:
    statuses = {e.status for e in p.education}
    return {
        "housing_status": p.housing_status,
        "arrival_stage": p.arrival_stage,
        "internship_status": p.internship_status,
        "is_international": p.is_international,
        "needs_visa": p.needs_visa,
        "has_current_school": "CURRENT" in statuses,
        "has_target_school": "TARGET" in statuses,
        "city": (p.city_destination if p.arrival_stage == "before_arrival" else p.city_current) or "",
    }


def matches(template: TaskTemplate, profile: Profile) -> bool:
    facts = _facts(profile)
    for key, accepted in (template.conditions or {}).items():
        value = facts.get(key)
        if isinstance(value, str):
            if value.lower() not in [str(a).lower() for a in accepted]:
                return False
        elif value not in accepted:
            return False
    return True


def generate_tasks(db: Session, profile: Profile) -> dict:
    """Synchronize tasks within the caller's transaction."""
    templates = tasks.templates(db)
    existing = {t.template_id: t for t in profile.tasks}
    added, removed = 0, 0
    for tpl in templates:
        task = existing.get(tpl.id)
        if matches(tpl, profile):
            if task is None:
                due = date.today() + timedelta(days=tpl.due_in_days) if tpl.due_in_days else None
                tasks.add_task(db, UserTask(profile_id=profile.id, template_id=tpl.id, due_date=due))
                added += 1
        elif task is not None and task.status != "done":
            tasks.delete_task(db, task)
            removed += 1
    db.flush()
    db.expire(profile, ["tasks"])
    return {"added": added, "removed": removed}


def progress(tasks: list[UserTask]) -> dict:
    total = len(tasks)
    done = sum(1 for t in tasks if t.status == "done")
    in_progress = sum(1 for t in tasks if t.status == "in_progress")
    return {
        "total": total,
        "done": done,
        "in_progress": in_progress,
        "percent": round(100 * done / total) if total else 0,
    }
