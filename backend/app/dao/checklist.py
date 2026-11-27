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
