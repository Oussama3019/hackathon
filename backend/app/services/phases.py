"""The roadmap from A to Z: four phases in order, and the steps that must come before others.

Phases follow the real order of an arrival:
  before      — Before you leave       (admission, visa file, CVEC, finding a place)
  arrival     — Arrival week           (validate the visa, bank, health insurance, transport)
  first_month — First month            (CAF, student life)
  settled     — Settled in             (internship, the next school)

`AFTER` lists prerequisites: e.g. you validate your visa after preparing it, and you apply for the CAF once
you have a place and a bank account. A step whose prerequisites are not done is shown as "after: …" — it is
information, not a lock: students can still tick steps in any order.
"""
from ..models import UserTask

PHASES = ["before", "arrival", "first_month", "settled"]

PHASE_OF = {
    "confirm_admission": "before",
    "visa_documents": "before",
    "pay_cvec": "before",
    "find_accommodation": "before",
    "validate_visa": "arrival",
    "bank_account": "arrival",
    "health_insurance": "arrival",
    "transport_card": "arrival",
    "apply_caf": "first_month",
    "student_associations": "first_month",
    "internship_cv": "settled",
    "internship_apply": "settled",
    "explore_target": "settled",
}

AFTER = {
    "visa_documents": ["confirm_admission"],
    "pay_cvec": ["confirm_admission"],
    "validate_visa": ["visa_documents"],
    "bank_account": ["find_accommodation"],
    "apply_caf": ["find_accommodation", "bank_account"],
    "internship_apply": ["internship_cv"],
}


def phase_of(key: str) -> str:
    return PHASE_OF.get(key, "settled")


def prerequisites(task: UserTask, by_key: dict[str, UserTask]) -> list[dict]:
    """The steps (present in this student's roadmap) that come before this one."""
    return [
        {"key": k, "title": by_key[k].template.title, "done": by_key[k].status == "done"}
        for k in AFTER.get(task.template.key, []) if k in by_key
    ]


def order_key(task: UserTask) -> tuple[int, int]:
    return PHASES.index(phase_of(task.template.key)), task.template.sort_order


def summary(tasks: list[UserTask]) -> list[dict]:
    """One entry per phase that has steps: counts and status (done / current / upcoming)."""
    out, current_found = [], False
    for key in PHASES:
        steps = [t for t in tasks if phase_of(t.template.key) == key]
        if not steps:
            continue
        done = sum(t.status == "done" for t in steps)
        if done == len(steps):
            status = "done"
        elif not current_found:
            status, current_found = "current", True
        else:
            status = "upcoming"
        out.append({"key": key, "total": len(steps), "done": done, "status": status})
    return out
