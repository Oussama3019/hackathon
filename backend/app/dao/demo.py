"""Execute the trusted SQL fixture files against the current transaction."""
from datetime import date, datetime, timedelta
from pathlib import Path
from sqlite3 import complete_statement

from sqlalchemy import Date, DateTime, bindparam, select, text
from sqlalchemy.orm import Session

from ..models import Profile

DEMO_SQL_DIR = Path(__file__).resolve().parents[2] / "database" / "demo"


def has_profiles(db: Session) -> bool:
    return db.scalar(select(Profile.id).limit(1)) is not None


def students(db: Session) -> list[Profile]:
    return list(db.scalars(select(Profile).where(Profile.role == "student").order_by(Profile.id)))


def load_sql(db: Session, filename: str, values: dict, seeded_at: datetime) -> None:
    """Use scalar RETURNING results as named parameters in later statements."""
    path = DEMO_SQL_DIR / filename
    lines: list[str] = []
    capture = None
    for line in path.read_text(encoding="utf-8").splitlines(keepends=True):
        if not lines and line.startswith("-- capture: "):
            capture = line.removeprefix("-- capture: ").strip()
            continue
        if not lines and (not line.strip() or line.lstrip().startswith("--")):
            continue
        lines.append(line)
        if not line.rstrip().endswith(";"):
            continue
        sql = "".join(lines)
        if not complete_statement(sql):
            continue
        statement = text(sql)
        parameters = {}
        for key in statement.compile().params:
            if key.startswith("hours_ago_"):
                hours = int(key.removeprefix("hours_ago_"))
                values[key] = seeded_at - timedelta(hours=hours)
            elif key.startswith("hours_ahead_"):
                hours = int(key.removeprefix("hours_ahead_"))
                values[key] = seeded_at + timedelta(hours=hours)
            elif key.startswith("at_day_ago_"):
                # at_day_ago_4_h19 -> 4 days ago at 19:00
                days, hour = key.removeprefix("at_day_ago_").split("_h")
                day = seeded_at.date() - timedelta(days=int(days))
                values[key] = datetime(day.year, day.month, day.day, int(hour))
            elif key.startswith("at_day_"):
                # at_day_2_h10 -> in 2 days at 10:00 (round times for demo events)
                days, hour = key.removeprefix("at_day_").split("_h")
                day = seeded_at.date() + timedelta(days=int(days))
                values[key] = datetime(day.year, day.month, day.day, int(hour))
            elif key.startswith("days_ahead_"):
                values[key] = (seeded_at + timedelta(days=int(key.removeprefix("days_ahead_")))).date()
            elif key.startswith("days_ago_"):
                values[key] = (seeded_at - timedelta(days=int(key.removeprefix("days_ago_")))).date()
            value = values[key]
            if isinstance(value, datetime):
                statement = statement.bindparams(bindparam(key, type_=DateTime()))
            elif isinstance(value, date):
                statement = statement.bindparams(bindparam(key, type_=Date()))
            parameters[key] = value
        result = db.execute(statement, parameters)
        if capture:
            values[capture] = result.scalar_one()
        lines.clear()
        capture = None
    if lines or capture:
        raise ValueError(f"Incomplete SQL fixture in {path.name}")
