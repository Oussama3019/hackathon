"""End-to-end API tests on a throw-away SQLite database seeded with the demo data."""
import os
import tempfile

_tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp.name}"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine, select  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

from app import bootstrap  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Profile, TaskTemplate, UserTask  # noqa: E402
from app.seed import reset_and_seed  # noqa: E402

PASSWORD = "rennes2026"


@pytest.fixture(scope="module")
def client():
    reset_and_seed()
    with TestClient(app) as c:
        yield c


def login(client, name):
    r = client.post("/api/auth/login", json={"email": f"{name}@demo.student", "password": PASSWORD})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_login_rejects_wrong_password(client):
    r = client.post("/api/auth/login", json={"email": "alex@demo.student", "password": "nope"})
    assert r.status_code == 401


def test_public_profile_hides_email(client):
    alex = login(client, "alex")
    me = client.get("/api/auth/me", headers=alex).json()
    sarah_id = client.get("/api/profiles?q=Sarah").json()[0]["id"]
    sarah = client.get(f"/api/profiles/{sarah_id}", headers=alex).json()
    assert "email" in me and "email" not in sarah and "password_hash" not in sarah


def test_housing_matching_ranks_sarah_first_with_reasons(client):
    r = client.get("/api/recommendations?need=housing", headers=login(client, "alex")).json()
    top = r["results"][0]
    assert top["profile"]["full_name"] == "Sarah Le Goff"
    assert any("Rennes" in reason for reason in top["reasons"])
    # Théo offers help with housing but lives in Paris: ranked below Sarah
    names = [x["profile"]["full_name"] for x in r["results"]]
    assert "Théo Garnier" not in names[:3]


def test_two_profiles_get_different_recommendations(client):
    alex = client.get("/api/recommendations?need=administration", headers=login(client, "alex")).json()
    mateo = client.get("/api/recommendations", headers=login(client, "mateo")).json()
    top = alex["results"][0]
    assert top["profile"]["full_name"] == "Yasmine Benali"
    # Her completed paperwork quest earned 40 XP. Her knowledge card earned a separate 30.
    assert top["quest_xp"] == 40
    assert "40 XP from completed quests." in top["reasons"]
    assert mateo["need"] == "internship"
    assert mateo["results"][0]["profile"]["full_name"] == "Chloé Rousseau"


def test_roadmap_is_personalised_and_regeneration_keeps_done_tasks(client):
    alex = login(client, "alex")
    tasks = client.get("/api/roadmap", headers=alex).json()["tasks"]
    keys = {t["key"] for t in tasks}
    assert {"find_accommodation", "visa_documents"} <= keys
    assert "internship_cv" not in keys

    mateo_keys = {t["key"] for t in client.get("/api/roadmap", headers=login(client, "mateo")).json()["tasks"]}
    assert "internship_cv" in mateo_keys and "visa_documents" not in mateo_keys  # EU student: no visa

    housing = next(t for t in tasks if t["key"] == "find_accommodation")
    r = client.patch(f"/api/roadmap/tasks/{housing['id']}", json={"status": "done"}, headers=alex).json()
    assert r["progress"]["done"] == 2

    # Alex finds a flat: the housing rule no longer matches but the done task is kept, no duplicates
    client.patch("/api/profiles/me", json={"housing_status": "found"}, headers=alex)
    again = client.post("/api/roadmap/regenerate", headers=alex).json()
    keys = [t["key"] for t in again["tasks"]]
    assert keys.count("find_accommodation") == 1
    assert len(keys) == len(set(keys))


def test_cannot_edit_someone_elses_task(client):
    alex_task = client.get("/api/roadmap", headers=login(client, "alex")).json()["tasks"][0]
    r = client.patch(f"/api/roadmap/tasks/{alex_task['id']}", json={"status": "done"}, headers=login(client, "mateo"))
    assert r.status_code == 404


def test_forum_answer_and_accept_flow(client):
    alex, sarah = login(client, "alex"), login(client, "sarah")
    q = client.post("/api/questions", headers=alex, json={
        "title": "Best neighbourhood near ENSAI?", "body": "I'd like to live close to the train station, any advice?",
        "category": "housing", "tags": ["ensai"], "city": "Rennes",
    }).json()
    assert q["status"] == "UNSOLVED"
    q = client.post(f"/api/questions/{q['id']}/answers", headers=sarah, json={"body": "Around the station is perfect for Ker Lann."}).json()
    answer_id = q["answers"][0]["id"]
    assert client.post(f"/api/questions/{q['id']}/accept/{answer_id}", headers=sarah).status_code == 403
    assert client.post(f"/api/answers/{answer_id}/vote", headers=sarah).status_code == 403  # own answer
    q = client.post(f"/api/questions/{q['id']}/accept/{answer_id}", headers=alex).json()
    assert q["status"] == "SOLVED" and q["answers"][0]["accepted"]


def test_empty_question_is_rejected(client):
    r = client.post("/api/questions", headers=login(client, "alex"),
                    json={"title": "          ", "body": " " * 30, "category": "housing"})
    assert r.status_code == 422


def test_connection_request_accept_and_message(client):
    alex, yasmine = login(client, "alex"), login(client, "yasmine")
    yasmine_id = client.get("/api/profiles?q=Yasmine").json()[0]["id"]
    c = client.post("/api/connections", headers=alex, json={"recipient_id": yasmine_id, "message": "Hi! CAF question."}).json()
    assert client.post("/api/connections", headers=alex, json={"recipient_id": yasmine_id, "message": "Again?"}).status_code == 409
    assert client.post(f"/api/connections/{c['id']}/respond", headers=alex, json={"accept": True}).status_code == 403
    assert client.post(f"/api/connections/{c['id']}/respond", headers=yasmine, json={"accept": True}).json()["status"] == "ACCEPTED"
    msgs = client.post(f"/api/connections/{c['id']}/messages", headers=yasmine, json={"body": "Sure!"}).json()["messages"]
    assert [m["body"] for m in msgs] == ["Hi! CAF question.", "Sure!"]


def test_submission_moderation_flow(client):
    alex, admin = login(client, "alex"), login(client, "camille")
    sub = client.post("/api/submissions", headers=alex, json={
        "kind": "school", "name": "ESIR", "city": "Rennes", "country": "France",
        "website": "https://esir.univ-rennes.fr", "lat": 48.1157, "lng": -1.6383,
        "sources": [{"url": "https://esir.univ-rennes.fr", "label": "Official website"}],
    }).json()
    assert sub["status"] == "PENDING"
    assert client.get("/api/admin/submissions", headers=alex).status_code == 403
    assert client.post(f"/api/admin/submissions/{sub['id']}/approve", headers=alex, json={}).status_code == 403
    approved = client.post(f"/api/admin/submissions/{sub['id']}/approve", headers=admin, json={"note": "ok"}).json()
    assert approved["status"] == "APPROVED"
    assert any(s["name"] == "ESIR" for s in client.get("/api/schools?city=Rennes").json())


def test_duplicate_detection(client):
    pending = client.get("/api/admin/submissions", headers=login(client, "camille")).json()
    insa = next(s for s in pending if s["payload"]["name"] == "INSA de Rennes")
    assert insa["duplicates"] and insa["duplicates"][0]["name"] == "INSA Rennes"


def test_submission_requires_a_valid_source(client):
    r = client.post("/api/submissions", headers=login(client, "alex"), json={
        "kind": "company", "name": "X", "city": "Rennes", "country": "France", "website": "https://x.example",
        "sources": [{"url": "not-a-url"}],
    })
    assert r.status_code == 422



def test_startup_loads_sql_demo_once(tmp_path, monkeypatch):
    filename = (tmp_path / "startup.db").as_posix()
    engine = create_engine(f"sqlite:///{filename}")
    sessions = sessionmaker(bind=engine)
    monkeypatch.setattr(bootstrap, "SessionLocal", sessions)
    alex_query = select(Profile).where(Profile.email == "alex@demo.student")
    admission_query = (
        select(UserTask)
        .join(Profile)
        .join(TaskTemplate)
        .where(Profile.email == "alex@demo.student", TaskTemplate.key == "confirm_admission")
    )
    try:
        with TestClient(app):
            pass
        with sessions.begin() as db:
            alex = db.scalars(alex_query).one()
            admission = db.scalars(admission_query).one()
            assert admission.status == "done"
            alex.headline = "Updated after first startup"
            admission.status = "todo"

        with TestClient(app):
            pass
        with sessions() as db:
            assert db.scalars(alex_query).one().headline == "Updated after first startup"
            assert db.scalars(admission_query).one().status == "todo"
    finally:
        engine.dispose()


def test_roadmap_runs_from_a_to_z_in_phases(client):
    alex = login(client, "alex")
    data = client.get("/api/roadmap", headers=alex).json()
    order = ["before", "arrival", "first_month", "settled"]
    keys = [p["key"] for p in data["phases"]]
    assert keys == sorted(keys, key=order.index)  # phases come in order
    assert [t["phase"] for t in data["tasks"]] == sorted((t["phase"] for t in data["tasks"]), key=order.index)
    assert data["phases"][0]["key"] == "before" and data["phases"][0]["status"] == "current"
    caf = next(t for t in data["tasks"] if t["key"] == "apply_caf")
    assert {a["key"] for a in caf["after"]} == {"find_accommodation", "bank_account"}

    fr = client.get("/api/roadmap", headers={**alex, "X-Lang": "fr"}).json()
    caf_fr = next(t for t in fr["tasks"] if t["key"] == "apply_caf")
    assert caf_fr["title"] == "Demander l’aide au logement (CAF)" and caf_fr["category_label"] == "Argent"
    assert caf_fr["category"] == "Money"  # the key stays English


def test_matching_reasons_and_demo_blurbs_follow_the_language(client):
    alex = login(client, "alex")
    en = client.get("/api/recommendations?need=housing", headers=alex).json()["results"][0]
    fr = client.get("/api/recommendations?need=housing", headers={**alex, "X-Lang": "fr"}).json()["results"][0]
    assert en["profile"]["id"] == fr["profile"]["id"]
    assert "Lives in Rennes." in en["reasons"] and "Vit à Rennes." in fr["reasons"]
    blurbs = client.get("/api/auth/demo-accounts", headers={"X-Lang": "fr"}).json()["accounts"]
    assert blurbs[0]["blurb"].startswith("Futur étudiant")
    # an unknown language falls back to English
    assert client.get("/api/auth/demo-accounts", headers={"X-Lang": "de"}).json()["accounts"][0]["blurb"].startswith("Incoming")


def test_quest_pages_name_the_roadmap_step_in_the_request_language(client):
    from app.i18n import TASKS_FR

    mateo = login(client, "mateo")
    board = client.get("/api/quests", headers=mateo).json()["quests"]
    labelled = next(q for q in board if q.get("for_step"))  # a quest that helps with one of Mateo's steps
    key = labelled["for_step"]["key"]
    fr_board = client.get("/api/quests", headers={**mateo, "X-Lang": "fr"}).json()["quests"]
    assert next(q for q in fr_board if q["id"] == labelled["id"])["for_step"]["title"] == TASKS_FR[key][0]
    fr_page = client.get(f"/api/quests/{labelled['id']}", headers={**mateo, "X-Lang": "fr"}).json()
    assert fr_page["roadmap_step"]["title"] == TASKS_FR[key][0]
