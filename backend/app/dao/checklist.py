from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import TaskTemplate, UserTask


def templates(db: Session) -> list[TaskTemplate]:
    return list(db.scalars(select(TaskTemplate)))


def get_task(db: Session, task_id: int) -> UserTask | None:
    return db.get(UserTask, task_id)


def add_task(db: Session, task: UserTask) -> None:
    db.add(task)


def delete_task(db: Session, task: UserTask) -> None:
    db.delete(task)


def task_by_key(db: Session, profile_id: int, key: str) -> UserTask | None:
    statement = (
        select(UserTask)
        .join(TaskTemplate, TaskTemplate.id == UserTask.template_id)
        .where(UserTask.profile_id == profile_id, TaskTemplate.key == key)
    )
    return db.scalar(statement)
