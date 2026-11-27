"""Quest System tests: lifecycle, genuine-contribution rewards, chains, knowledge and the shop."""
import os
import tempfile

if "DATABASE_URL" not in os.environ:
    _tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    _tmp.close()
    os.environ["DATABASE_URL"] = f"sqlite:///{_tmp.name}"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.seed import reset_and_seed  # noqa: E402

PASSWORD = "rennes2026"
HOUSING_REQUEST = {
    "category": "find_exchange", "mode": "request", "kind": "housing",
    "title": "Looking for a room in Rennes from January",
    "description": "Incoming ENSAI student, budget around 450 euros, near the station or metro line a.",
    "city": "Rennes", "area": "Gare / Villejean", "price": 450, "move_in": "2027-01-04",
}


@pytest.fixture(scope="module")
def client():
    reset_and_seed()
    with TestClient(app) as c:
        yield c


def login(client, name):
    r = client.post("/api/auth/login", json={"email": f"{name}@demo.student", "password": PASSWORD})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['token']}"}


def wallet(client, headers):
    return client.get("/api/me/rewards", headers=headers).json()


def test_board_lists_the_four_categories(client):
    board = client.get("/api/quests", headers=login(client, "alex")).json()
    assert board["city"] == "Rennes"
    assert {q["category"] for q in board["quests"]} == {"find_exchange", "social", "help_learn", "challenge"}
    assert all(q["status"] != "COMPLETED" for q in board["quests"])  # active quests by default
    directory = client.get("/api/quests/directory").json()
    assert directory["find_exchange"]["kinds"]["housing"] >= 1


def test_each_category_has_its_own_form(client):
    alex = login(client, "alex")
    # a social activity needs a date and a capacity
    r = client.post("/api/quests", headers=alex, json={
        "category": "social", "kind": "coffee", "title": "Coffee after class", "city": "Rennes",
        "description": "Anyone up for a coffee near Sainte-Anne after class?"})
    assert r.status_code == 422
    # a housing quest cannot carry a social field
    r = client.post("/api/quests", headers=alex, json={**HOUSING_REQUEST, "kind": "coffee"})
    assert r.status_code == 422


def test_full_lifecycle_rewards_only_confirmed_contributions(client):
    alex, sarah = login(client, "alex"), login(client, "sarah")
    before = wallet(client, sarah)
    sarah_xp = before["level"]["xp"]
    before_matching_xp = before["quest_xp"]

    quest = client.post("/api/quests", headers=alex, json=HOUSING_REQUEST).json()
    assert quest["status"] == "OPEN" and quest["reward"]["xp"] == 60

    # publishing pays nothing; completing without participants is refused
    assert wallet(client, alex)["level"]["xp"] == 20
    assert client.post(f"/api/quests/{quest['id']}/complete", headers=alex, json={}).status_code == 409

    joined = client.post(f"/api/quests/{quest['id']}/join", headers=sarah, json={"message": "I can help!"}).json()
    assert joined["status"] == "JOINED" and joined["my_role"] == "participant"
    assert wallet(client, sarah)["level"]["xp"] == sarah_xp  # joining pays nothing either

    # only the creator can mark it done
    assert client.post(f"/api/quests/{quest['id']}/complete", headers=sarah, json={}).status_code == 403
    done = client.post(f"/api/quests/{quest['id']}/complete", headers=alex, json={}).json()
    assert done["quest"]["status"] == "AWAITING_CONFIRMATION"
    assert wallet(client, sarah)["quest_xp"] == before_matching_xp

    confirmed = client.post(f"/api/quests/{quest['id']}/confirm", headers=sarah, json={"confirm": True}).json()
    assert confirmed["quest"]["status"] == "COMPLETED"
    assert confirmed["earned"] == [{"profile_id": confirmed["earned"][0]["profile_id"], "xp": 60, "coins": 25,
                                    "reason": "Helped a student find housing"}]
    # idempotent: confirming again never pays twice
    assert client.post(f"/api/quests/{quest['id']}/confirm", headers=sarah, json={"confirm": True}).status_code == 409
    assert wallet(client, sarah)["level"]["xp"] == sarah_xp + 60
    match = client.get("/api/recommendations?need=housing", headers=alex).json()["results"][0]
    assert match["profile"]["full_name"] == "Sarah Le Goff"
    assert match["quest_xp"] == before_matching_xp + 60
    assert wallet(client, alex)["level"]["xp"] == 20  # the student who received help is not paid


def test_quest_to_knowledge_and_tips(client):
    alex, sarah, hugo = login(client, "alex"), login(client, "sarah"), login(client, "hugo")
    mine = client.get("/api/quests?scope=mine&status=done", headers=alex).json()["quests"]
    quest = next(q for q in mine if q["title"] == HOUSING_REQUEST["title"])
    card_in = {"title": "Finding a room in Rennes from abroad",
               "summary": "How I found a room from Montréal with a local student's help.",
               "advice": ["Ask a local student to visit for you"],
               "websites": [{"label": "DossierFacile", "url": "https://www.dossierfacile.logement.gouv.fr"}]}
    assert client.post(f"/api/quests/{quest['id']}/knowledge", headers=hugo, json=card_in).status_code == 403
    r = client.post(f"/api/quests/{quest['id']}/knowledge", headers=alex, json=card_in)
    assert r.status_code == 201 and r.json()["earned"][0]["xp"] == 30
    card = r.json()["card"]
    assert card["official"][0]["url"].startswith("https://")
    assert client.post(f"/api/quests/{quest['id']}/knowledge", headers=alex, json=card_in).status_code == 409

    tip = client.post(f"/api/knowledge/{card['id']}/tips", headers=sarah,
                      json={"text": "Always check the walk to the metro."}).json()
    assert len(tip["card"]["contributors"]) == 2 and tip["earned"][0]["xp"] == 30
    assert client.post(f"/api/knowledge/{card['id']}/tips", headers=sarah,
                       json={"text": "Another tip to farm XP twice."}).status_code == 409
    # the card is recommended to anyone looking at a similar quest
    assert any(c["id"] == card["id"] for c in client.get("/api/knowledge?category=find_exchange").json())


def test_chain_progress_and_social_waitlist(client):
    chain = client.get("/api/chains").json()[0]
    assert chain["title"] == "Your first month in Rennes"
    assert chain["progress"] == {"done": 2, "total": 4, "percent": 50}
    detail = client.get(f"/api/chains/{chain['id']}").json()
    welcome = next(i["quest"] for i in detail["items"] if i["position"] == detail["next_position"])
    assert welcome["category"] == "social"

    alex = login(client, "alex")
    assert client.post(f"/api/quests/{welcome['id']}/join", headers=alex, json={}).json()["my_role"] == "participant"
    # fill the event: the next people go to the waiting list
    names = ["sarah", "yasmine", "chloe", "hugo", "theo"]
    roles = [client.post(f"/api/quests/{welcome['id']}/join", headers=login(client, n), json={}).json()["my_role"]
             for n in names]
    assert roles[-1] == "waitlisted"
    # someone leaves: the first person waiting gets the spot
    client.post(f"/api/quests/{welcome['id']}/leave", headers=alex)
    theo = client.get(f"/api/quests/{welcome['id']}", headers=login(client, "theo")).json()
    assert theo["my_role"] == "participant"


def test_dispute_goes_to_moderation_without_rewards(client):
    mateo, chloe, admin = login(client, "mateo"), login(client, "chloe"), login(client, "camille")
    cv = next(q for q in client.get("/api/quests?kind=cv", headers=mateo).json()["quests"])
    chloe_xp = wallet(client, chloe)["level"]["xp"]
    client.post(f"/api/quests/{cv['id']}/complete", headers=mateo, json={})
    r = client.post(f"/api/quests/{cv['id']}/confirm", headers=chloe, json={"confirm": False}).json()
    assert r["quest"]["status"] == "DISPUTED" and r["earned"] == []
    assert wallet(client, chloe)["level"]["xp"] == chloe_xp
    assert client.get("/api/admin/quests/attention", headers=mateo).status_code == 403
    disputed = client.get("/api/admin/quests/attention", headers=admin).json()["disputed"]
    assert any(q["id"] == cv["id"] for q in disputed)
    assert client.post(f"/api/admin/quests/{cv['id']}/resolve", headers=admin,
                       json={"action": "complete"}).json()["status"] == "COMPLETED"
    assert wallet(client, chloe)["level"]["xp"] == chloe_xp + 40


def test_challenge_rewards_verified_contributions_only(client):
    ines, hugo = login(client, "ines"), login(client, "hugo")
    guide = next(q for q in client.get("/api/quests?category=challenge", headers=ines).json()["quests"])
    detail = client.get(f"/api/quests/{guide['id']}", headers=ines).json()
    pending = next(c for c in detail["contributions"] if c["status"] == "SUBMITTED")
    hugo_xp = wallet(client, hugo)["level"]["xp"]
    assert client.post(f"/api/quests/{guide['id']}/contributions/{pending['id']}/verify",
                       headers=hugo).status_code == 403
    client.post(f"/api/quests/{guide['id']}/contributions/{pending['id']}/verify", headers=ines)
    assert wallet(client, hugo)["level"]["xp"] == hugo_xp + 50


def test_rewards_shop_checks_the_balance_on_the_server(client):
    alex = login(client, "alex")
    shop = client.get("/api/rewards", headers=alex).json()
    coffee = next(r for r in shop["rewards"] if r["coin_cost"] == 15)
    sold_out = next(r for r in shop["rewards"] if r["stock"] == 0)
    assert client.post(f"/api/rewards/{sold_out['id']}/redeem", headers=alex).status_code == 409
    coins = shop["coins"]
    r = client.post(f"/api/rewards/{coffee['id']}/redeem", headers=alex).json()
    assert r["redemption"]["code"].startswith("DEMO-") and r["coins"] == coins - 15
    expensive = next(x for x in shop["rewards"] if x["coin_cost"] > r["coins"] and x["stock"] > 0)
    assert client.post(f"/api/rewards/{expensive['id']}/redeem", headers=alex).status_code == 409


def test_public_progress_shows_badges_but_not_coins(client):
    sarah_id = client.get("/api/profiles?q=Sarah").json()[0]["id"]
    progress = client.get(f"/api/profiles/{sarah_id}/progress").json()
    assert "coins" not in progress
    assert {"housing_contributor", "community_builder"} <= {b["key"] for b in progress["badges"]}


def test_roadmap_steps_and_quests_are_one_journey(client):
    """A quest posted from a roadmap step starts the step, shows inside it, and ticks it when completed."""
    mateo, sarah = login(client, "mateo"), login(client, "sarah")

    def step(key):
        return next(t for t in client.get("/api/roadmap", headers=mateo).json()["tasks"] if t["key"] == key)

    cv = step("internship_cv")
    assert cv["status"] == "todo" and cv["ask"]["category"] == "help_learn" and cv["ask"]["step"] == "internship_cv"
    assert all(q["category"] == "help_learn" and q["kind"] == "cv" for q in cv["quests"])

    # a step that is not on your roadmap cannot be attached
    body = {"category": "help_learn", "mode": "request", "kind": "cv", "title": "Can someone review my CV please?",
            "description": "Two pages, I am applying for data internships in Rennes.", "city": "Rennes"}
    assert client.post("/api/quests", headers=mateo, json={**body, "step": "find_accommodation"}).status_code == 404

    quest = client.post("/api/quests", headers=mateo, json={**body, "step": "internship_cv"}).json()
    assert quest["roadmap_step"] == {"key": "internship_cv", "title": cv["title"], "status": "in_progress"}
    cv = step("internship_cv")
    assert cv["status"] == "in_progress" and cv["quests"][0]["id"] == quest["id"]  # my own quest first

    client.post(f"/api/quests/{quest['id']}/join", headers=sarah, json={})
    client.post(f"/api/quests/{quest['id']}/complete", headers=mateo, json={})
    client.post(f"/api/quests/{quest['id']}/confirm", headers=sarah, json={"confirm": True})
    assert step("internship_cv")["status"] == "done"
