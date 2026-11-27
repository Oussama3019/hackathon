"""Schema creation and transactional loading of the demo database."""
from sqlalchemy.orm import Session

from .dao import demo
from .database import Base, SessionLocal
from .models import now
from .services.auth import DEMO_PASSWORD, hash_password
from .services.checklist import generate_tasks

DEMO_FIXTURES = ("01_catalog.sql", "02_profiles.sql", "03_roadmap_and_resources.sql", "04_community.sql", "06_quests.sql",
                 "07_handovers.sql")


def seed(db: Session) -> None:
    seeded_at = now()
    values = {"seeded_at": seeded_at, "password_hash": hash_password(DEMO_PASSWORD)}
    for filename in DEMO_FIXTURES:
        demo.load_sql(db, filename, values, seeded_at)
    for student in demo.students(db):
        generate_tasks(db, student)
    demo.load_sql(db, "05_roadmap_progress.sql", values, seeded_at)


def _prepare_database(*, reset: bool) -> None:
    with SessionLocal.begin() as db:
        connection = db.connection()
        # Serialize schema creation and fixture loading across app processes.
        if connection.dialect.name == "sqlite":
            connection.exec_driver_sql("BEGIN IMMEDIATE")
        elif connection.dialect.name == "postgresql":
            connection.exec_driver_sql("SELECT pg_advisory_xact_lock(748125930)")
        if reset:
            Base.metadata.drop_all(connection)
        Base.metadata.create_all(connection)
        if not demo.has_profiles(db):
            seed(db)


def initialize_database() -> None:
    _prepare_database(reset=False)


def reset_and_seed() -> None:
    _prepare_database(reset=True)
