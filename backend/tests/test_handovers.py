"""Handover tests: matching leaving and arriving students, requests, acceptance, roadmap integration."""
import os
import tempfile

if "DATABASE_URL" not in os.environ:
    _tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    _tmp.close()
    os.environ["DATABASE_URL"] = f"sqlite:///{_tmp.name}"

from datetime import date, timedelta  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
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


def item(handover, kind):
    return next(i for i in handover["items"] if i["kind"] == kind)


def test_arriving_student_is_matched_with_the_student_who_leaves(client):
    alex = login(client, "alex")
    data = client.get("/api/handovers", headers=alex).json()
    assert data["city"] == "Rennes" and data["arrival"]["saved"] is True
    top = data["handovers"][0]
    assert top["profile"]["full_name"] == "Sarah Le Goff"
    assert top["match"]["reasons"][:3] == [
        "Leaves 2 days before you arrive", "Also at ENSAI", "Passes on a room — you're looking for housing"]
    assert top["match"]["percent"] == 97  # 2 days apart: almost full timing score
    others = [h["match"]["percent"] for h in data["handovers"][1:]]
    assert all(p < 60 for p in others)  # Yasmine leaves 20 days earlier, Chloé 3 weeks after
    best = client.get("/api/handovers/match", headers=alex).json()["handover"]
    assert best["id"] == top["id"] and len(best["items"]) == 6
    assert "requests" not in item(best, "bike")  # only Sarah sees who asked
    assert item(best, "bike")["requests_count"] == 1


def test_roadmap_steps_show_what_leaving_students_pass_on(client):
    alex = login(client, "alex")
    steps = {t["key"]: t for t in client.get("/api/roadmap", headers=alex).json()["tasks"]}
    room = steps["find_accommodation"]["handover_items"][0]
    assert room["kind"] == "room" and room["handover"]["profile"]["full_name"] == "Sarah Le Goff"
    assert steps["transport_card"]["handover_items"][0]["kind"] == "bike"
    assert steps["apply_caf"]["handover_items"][0]["title"] == "My CAF file, step by step"
    assert steps["bank_account"]["handover_items"] == []


def test_take_over_flow_opens_a_conversation_and_rewards_the_student_who_leaves(client):
    alex, sarah, hugo = login(client, "alex"), login(client, "sarah"), login(client, "hugo")
    handover = client.get("/api/handovers/match", headers=alex).json()["handover"]
    room, bike = item(handover, "room"), item(handover, "bike")

    r = client.post(f"/api/handover-items/{room['id']}/requests", headers=alex, json={"message": "I arrive on the 10th!"})
    assert r.status_code == 201 and item(r.json(), "room")["my_request"] == "PENDING"
    assert client.post(f"/api/handover-items/{room['id']}/requests", headers=alex, json={}).status_code == 409
    assert client.post(f"/api/handover-items/{room['id']}/requests", headers=sarah, json={}).status_code == 403
    client.post(f"/api/handover-items/{bike['id']}/requests", headers=alex, json={})

    mine = client.get("/api/handovers/mine", headers=sarah).json()
    assert mine["pending"] == 3  # Alex x2 + Hugo's bike request from the demo data
    request = item(mine["handover"], "room")["requests"][0]
    assert request["message"] == "I arrive on the 10th!"

    # only Sarah can answer
    assert client.post(f"/api/handover-requests/{request['id']}/accept", headers=hugo).status_code == 404
    done = client.post(f"/api/handover-requests/{request['id']}/accept", headers=sarah).json()
    assert item(done["handover"], "room")["status"] == "TAKEN"
    assert item(done["handover"], "room")["taken_by"]["full_name"] == "Alex Martin"
    assert done["earned"][0]["xp"] == 30
    assert client.post(f"/api/handover-requests/{request['id']}/accept", headers=sarah).status_code == 409

    # the two can now talk in the inbox
    accepted = client.get("/api/connections", headers=alex).json()["accepted"]
    assert any(c["id"] == done["connection_id"] for c in accepted)

    # giving the bike to Hugo declines Alex's request for it
    hugo_request = next(r for r in item(done["handover"], "bike")["requests"] if r["profile"]["full_name"].startswith("Hugo"))
    after = client.post(f"/api/handover-requests/{hugo_request['id']}/accept", headers=sarah).json()
    statuses = {r["profile"]["full_name"].split()[0]: r["status"] for r in item(after["handover"], "bike")["requests"]}
    assert statuses == {"Hugo": "ACCEPTED", "Alex": "DECLINED"}
    assert client.post(f"/api/handover-items/{bike['id']}/requests", headers=login(client, "mateo"), json={}).status_code == 409

    badges = client.get("/api/me/rewards", headers=sarah).json()["badges"]
    assert any(b["key"] == "passed_it_on" for b in badges)


def test_a_leaving_student_publishes_and_edits_a_handover(client):
    lina = login(client, "lina")
    soon = (date.today() + timedelta(days=30)).isoformat()
    body = {"city": "Rennes", "leaving_on": soon, "heading_to": "Québec", "note": "Bring a raincoat.",
            "items": [{"kind": "bike", "title": "Folding bike", "price": 50}]}
    assert client.post("/api/handovers", headers=lina, json={**body, "leaving_on": "2020-01-01"}).status_code == 422
    created = client.post("/api/handovers", headers=lina, json=body)
    assert created.status_code == 201 and created.json()["items_total"] == 1
    assert client.post("/api/handovers", headers=lina, json=body).status_code == 409

    added = client.post("/api/handovers/mine/items", headers=lina, json={"kind": "tips", "title": "Best bakeries"}).json()
    assert added["items_total"] == 2 and item(added, "tips")["price"] is None
    removed = client.delete(f"/api/handovers/mine/items/{item(added, 'bike')['id']}", headers=lina).json()
    assert removed["items_total"] == 1
    assert client.patch("/api/handovers/mine", headers=lina, json={"heading_to": "Montréal"}).json()["heading_to"] == "Montréal"


def test_an_arrival_date_changes_the_match(client):
    mateo = login(client, "mateo")
    before = client.get("/api/handovers", headers=mateo).json()
    assert all("before you arrive" not in " ".join(h["match"]["reasons"]) for h in before["handovers"])
    arriving = (date.today() + timedelta(days=26)).isoformat()  # Yasmine leaves 2 days before
    saved = client.put("/api/me/arrival", headers=mateo, json={"city": "Rennes", "arriving_on": arriving}).json()
    assert saved["saved"] is True and saved["arriving_on"] == arriving
    top = client.get("/api/handovers", headers=mateo).json()["handovers"][0]
    assert top["profile"]["full_name"] == "Yasmine Benali"
    assert top["match"]["reasons"][0] == "Leaves 2 days before you arrive"
