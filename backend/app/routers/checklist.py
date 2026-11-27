from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..database import get_db
from ..models import Profile, Resource, UserTask, now
from ..schemas import TaskUpdate
from ..security import get_current_user
from ..services import matching
from ..services.checklist import generate_tasks, progress

router = APIRouter(prefix="/api/roadmap", tags=["roadmap"])

CATEGORY_META = {
    "Academic": "🎓", "Housing": "🏠", "Administration": "📄", "Healthcare": "🩺",
    "Money": "💶", "Integration": "🎉", "City": "🚲", "Career": "💼", "Orientation": "🧭",
}


def _task_dict(db: Session, t: UserTask, me: Profile, with_helpers: bool) -> dict:
    tpl = t.template
    resources = db.query(Resource).filter(Resource.slug.in_(tpl.resource_slugs or [])).all() if tpl.resource_slugs else []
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
    }
    if with_helpers and tpl.need:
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


@router.get("")
def get_roadmap(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    if not me.tasks:
        generate_tasks(db, me)
    return _roadmap(db, me)


@router.post("/regenerate")
def regenerate(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    result = generate_tasks(db, me)
    return {**_roadmap(db, me), "changes": result}


@router.patch("/tasks/{task_id}")
def update_task(task_id: int, body: TaskUpdate, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    task = db.get(UserTask, task_id)
    if task is None or task.profile_id != me.id:
        raise HTTPException(404, "Task not found.")
    task.status = body.status
    task.completed_at = now() if body.status == "done" else None
    db.commit()
    db.refresh(me)
    return {"task": _task_dict(db, task, me, with_helpers=False), "progress": progress(me.tasks)}
