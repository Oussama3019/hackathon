"""HandoverService: every semester, students leave the city others arrive in.

A student who leaves publishes a handover: their leaving date and what they pass on (their room, bike,
furniture, tips, contacts). A student who arrives is matched with the handovers of their city — same school
and a leaving date close to their arrival come first. They ask to take an item over; when the student who
leaves accepts, the item is theirs, a conversation opens between the two, and the one who passed it on
earns a small reward.
"""
from datetime import date, timedelta

from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import connections as connection_dao
from ..dao import handovers as dao
from ..models import Arrival, Connection, Handover, HandoverItem, HandoverRequest, Message, Profile, now
from ..schemas import ArrivalIn, HandoverIn, HandoverItemIn, HandoverRequestIn, HandoverUpdate
from . import rewards
from .errors import ServiceError

ARRIVING = ("before_arrival", "just_arrived")


# ------------------------------------------------------------------ views
def _school(s) -> dict | None:
    return {"id": s.id, "short_name": s.short_name, "emoji": s.emoji} if s else None


def item_dict(item: HandoverItem, me: Profile | None) -> dict:
    owner = item.handover.profile_id == (me.id if me else None)
    mine = next((r for r in item.requests if me and r.profile_id == me.id), None)
    data = {
        "id": item.id,
        "kind": item.kind,
        "title": item.title,
        "description": item.description,
        "price": item.price,
        "price_unit": item.price_unit,
        "status": item.status,
        "taken_by": ser.profile_card(item.taken_by) if item.taken_by else None,
        "requests_count": sum(r.status == "PENDING" for r in item.requests),
        "my_request": mine.status if mine else None,
    }
    if owner:  # only the student who leaves sees who asked, and what they said
        data["requests"] = [
            {"id": r.id, "profile": ser.profile_card(r.profile), "message": r.message, "status": r.status,
             "created_at": r.created_at.isoformat()}
            for r in item.requests
        ]
    return data


def handover_brief(h: Handover, me: Profile | None, match: dict | None = None) -> dict:
    available = [i for i in h.items if i.status == "AVAILABLE"]
    return {
        "id": h.id,
        "profile": ser.profile_card(h.profile),
        "city": h.city,
        "school": _school(h.school),
        "leaving_on": h.leaving_on.isoformat(),
        "heading_to": h.heading_to,
        "items_available": len(available),
        "items_total": len(h.items),
        "preview": [{"kind": i.kind, "title": i.title} for i in available[:4]],
        "mine": me is not None and h.profile_id == me.id,
        "match": match,
    }


def handover_full(h: Handover, me: Profile | None, match: dict | None = None) -> dict:
    return {**handover_brief(h, me, match), "note": h.note, "items": [item_dict(i, me) for i in h.items]}


# ------------------------------------------------------------------ matching
def _schools(me: Profile, status: str) -> set[int]:
    return {e.school_id for e in me.education if e.status == status}


def arrival_for(db: Session, me: Profile) -> dict | None:
    """Where and when I arrive: what I entered, otherwise guessed from my profile (no date then)."""
    saved = dao.arrival(db, me.id)
    if saved:
        return {"city": saved.city, "school": _school(saved.school), "arriving_on": saved.arriving_on.isoformat(),
                "saved": True}
    if me.arrival_stage in ARRIVING:
        current = next((e for e in me.education if e.status == "CURRENT"), None)
        return {"city": me.city_destination or me.city_current, "school": _school(current.school) if current else None,
                "arriving_on": None, "saved": False}
    return None


def _days(n: int) -> str:
    return f"{n} day{'s' if n != 1 else ''}"


def match(h: Handover, me: Profile, arrival: dict | None) -> dict:
    """An explainable score between 0 and 1.

    timing (0.45, the closer the leaving date to my arrival the better) + same school (0.30, or 0.10 for a
    school I'm aiming for later) + a room when I'm looking for housing (0.25, otherwise 0.10 for anything left).
    """
    score, reasons = 0.0, []
    if arrival and arrival["arriving_on"]:
        gap = (date.fromisoformat(arrival["arriving_on"]) - h.leaving_on).days
        score += 0.45 * max(0.0, 1 - abs(gap) / 30)
        if gap == 0:
            reasons.append("Leaves the day you arrive")
        elif 0 < gap <= 30:
            reasons.append(f"Leaves {_days(gap)} before you arrive")
        elif -30 <= gap < 0:
            reasons.append(f"Still there {_days(-gap)} after you arrive — you can meet")
        else:
            reasons.append(f"Leaves on {h.leaving_on.day} {h.leaving_on.strftime('%B')}")
    arrival_school = (arrival or {}).get("school") or {}
    if h.school_id and (h.school_id in _schools(me, "CURRENT") or h.school_id == arrival_school.get("id")):
        score += 0.3
        reasons.append(f"Also at {h.school.short_name}")
    elif h.school_id and h.school_id in _schools(me, "TARGET"):
        score += 0.1
        reasons.append(f"At {h.school.short_name}, where you're heading next")
    available = [i for i in h.items if i.status == "AVAILABLE"]
    if me.housing_status == "looking" and any(i.kind == "room" for i in available):
        score += 0.25
        reasons.append("Passes on a room — you're looking for housing")
    elif available:
        score += 0.1
    if available and len(reasons) < 3:
        reasons.append(f"{len(available)} thing{'s' if len(available) > 1 else ''} to pass on")
    return {"score": round(min(score, 1.0), 2), "percent": round(min(score, 1.0) * 100), "reasons": reasons}


def _city_handovers(db: Session, me: Profile, city: str | None) -> list[Handover]:
    if not city:
        return []
    return [h for h in dao.in_city(db, city, date.today() - timedelta(days=3)) if h.profile_id != me.id]


def for_me(db: Session, me: Profile, city: str | None = None) -> dict:
    """The handovers of my city, best match first."""
    arrival = arrival_for(db, me)
    city = city or (arrival["city"] if arrival else me.city_current)
    ranked = [(h, match(h, me, arrival)) for h in _city_handovers(db, me, city)]
    ranked.sort(key=lambda x: (-x[1]["score"], x[0].leaving_on))
    return {"city": city, "arrival": arrival, "handovers": [handover_brief(h, me, m) for h, m in ranked]}


def best_match(db: Session, me: Profile) -> dict | None:
    """The one handover to put in front of an arriving student (home page)."""
    arrival = arrival_for(db, me)
    if arrival is None:
        return None
    ranked = [(h, match(h, me, arrival)) for h in _city_handovers(db, me, arrival["city"])]
    ranked = [x for x in ranked if any(i.status == "AVAILABLE" for i in x[0].items)]
    if not ranked:
        return None
    h, m = max(ranked, key=lambda x: (x[1]["score"], -x[0].leaving_on.toordinal()))
    return handover_full(h, me, m)


def items_for_step(db: Session, me: Profile, kinds: list[str], words: list[str] | None = None,
                   limit: int = 2) -> list[dict]:
    """Available items of these kinds (and, if given, mentioning one of `words`) from handovers in my city.
    Shown inside roadmap steps."""
    arrival = arrival_for(db, me)
    if arrival is None:
        return []
    ranked = sorted(((h, match(h, me, arrival)) for h in _city_handovers(db, me, arrival["city"])),
                    key=lambda x: -x[1]["score"])
    found = []
    for h, _ in ranked:
        for item in h.items:
            text = f"{item.title} {item.description}".lower()
            if item.kind in kinds and item.status == "AVAILABLE" and (not words or any(w in text for w in words)):
                found.append({**item_dict(item, me), "handover": handover_brief(h, me)})
    return found[:limit]


# ------------------------------------------------------------------ reading
def get(handover_id: int, db: Session, me: Profile) -> dict:
    h = dao.get(db, handover_id)
    if h is None:
        raise ServiceError(404, "Handover not found.")
    return handover_full(h, me, None if h.profile_id == me.id else match(h, me, arrival_for(db, me)))


def mine(db: Session, me: Profile) -> dict:
    h = dao.for_profile(db, me.id)
    requests = []
    for r in dao.requests_by(db, me.id):
        item = r.item
        requests.append({"id": r.id, "status": r.status, "item": {"id": item.id, "kind": item.kind, "title": item.title},
                         "handover": handover_brief(item.handover, me)})
    return {
        "handover": handover_full(h, me) if h else None,
        "pending": sum(r.status == "PENDING" for i in (h.items if h else []) for r in i.requests),
        "arrival": arrival_for(db, me),
        "my_requests": requests,
    }


# ------------------------------------------------------------------ writing: the student who leaves
def _item(handover: Handover, body: HandoverItemIn) -> HandoverItem:
    return HandoverItem(handover=handover, kind=body.kind, title=body.title.strip(), description=body.description.strip(),
                        price=body.price, price_unit=body.price_unit if body.price else "")


def create(body: HandoverIn, db: Session, me: Profile) -> dict:
    if dao.for_profile(db, me.id):
        raise ServiceError(409, "You already have a handover — add items to it instead.")
    if body.leaving_on < date.today() - timedelta(days=1):
        raise ServiceError(422, "Your leaving date is in the past.")
    h = Handover(profile_id=me.id, city=body.city.strip(), school_id=body.school_id, leaving_on=body.leaving_on,
                 heading_to=body.heading_to.strip(), note=body.note.strip())
    dao.add(db, h)
    for item in body.items:
        dao.add(db, _item(h, item))
    db.commit()
    return handover_full(dao.get(db, h.id), me)


def _my_handover(db: Session, me: Profile) -> Handover:
    h = dao.for_profile(db, me.id)
    if h is None:
        raise ServiceError(404, "You have no handover yet.")
    return h


def update(body: HandoverUpdate, db: Session, me: Profile) -> dict:
    h = _my_handover(db, me)
    for field in ("leaving_on", "heading_to", "note"):
        value = getattr(body, field)
        if value is not None:
            setattr(h, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    return handover_full(dao.get(db, h.id), me)


def add_item(body: HandoverItemIn, db: Session, me: Profile) -> dict:
    h = _my_handover(db, me)
    dao.add(db, _item(h, body))
    db.commit()
    return handover_full(dao.get(db, h.id), me)


def remove_item(item_id: int, db: Session, me: Profile) -> dict:
    h = _my_handover(db, me)
    item = next((i for i in h.items if i.id == item_id), None)
    if item is None:
        raise ServiceError(404, "Item not found.")
    if item.status == "TAKEN":
        raise ServiceError(409, "This item has already been passed on.")
    h.items.remove(item)
    db.commit()
    return handover_full(dao.get(db, h.id), me)


def answer(request_id: int, accept: bool, db: Session, me: Profile) -> dict:
    """Accept (or decline) someone who asked to take an item over."""
    r = dao.get_request(db, request_id)
    if r is None or r.item.handover.profile_id != me.id:
        raise ServiceError(404, "Request not found.")
    if r.status != "PENDING":
        raise ServiceError(409, "Already answered.")
    item, earned, connection_id = r.item, [], None
    if not accept:
        r.status = "DECLINED"
    else:
        if item.status != "AVAILABLE":
            raise ServiceError(409, "This item has already been passed on.")
        r.status, item.status, item.taken_by_id = "ACCEPTED", "TAKEN", r.profile_id
        for other in item.requests:
            if other is not r and other.status == "PENDING":
                other.status = "DECLINED"
        connection_id = _open_conversation(db, me, r)
        paid = rewards.award(db, me.id, "handover", f"handover:{item.id}")
        earned = [paid] if paid else []
    db.commit()
    return {"handover": handover_full(dao.get(db, item.handover_id), me), "earned": earned, "connection_id": connection_id}


def _open_conversation(db: Session, me: Profile, r: HandoverRequest) -> int:
    """Accepting a request connects the two students so they can organise the handover in the inbox.
    The conversation starts with what they said to each other."""
    c = connection_dao.active_between(db, me.id, r.profile_id)
    if c is None:
        c = Connection(requester_id=r.profile_id, recipient_id=me.id,
                       message=r.message or f"About your handover: {r.item.title}", status="ACCEPTED", responded_at=now())
        connection_dao.add(db, c)
        db.flush()
    elif c.status == "PENDING":
        c.status, c.responded_at = "ACCEPTED", now()
    opener = f"About “{r.item.title}”: {r.message}" if r.message else f"I'd love to take over “{r.item.title}”."
    db.add(Message(connection_id=c.id, sender_id=r.profile_id, body=opener))
    db.add(Message(connection_id=c.id, sender_id=me.id,
                   body=f"It's yours! Let's organise the handover of “{r.item.title}” here."))
    return c.id


# ------------------------------------------------------------------ writing: the student who arrives
def request_item(item_id: int, body: HandoverRequestIn, db: Session, me: Profile) -> dict:
    item = dao.get_item(db, item_id)
    if item is None:
        raise ServiceError(404, "Item not found.")
    if item.handover.profile_id == me.id:
        raise ServiceError(403, "This is your own handover.")
    if item.status != "AVAILABLE":
        raise ServiceError(409, "Someone already took this over.")
    if any(r.profile_id == me.id for r in item.requests):
        raise ServiceError(409, "You already asked for this.")
    dao.add(db, HandoverRequest(item=item, profile_id=me.id, message=body.message.strip()))
    db.commit()
    h = dao.get(db, item.handover_id)
    return handover_full(h, me, match(h, me, arrival_for(db, me)))


def set_arrival(body: ArrivalIn, db: Session, me: Profile) -> dict:
    a = dao.arrival(db, me.id)
    if a is None:
        a = Arrival(profile_id=me.id, city=body.city.strip(), school_id=body.school_id, arriving_on=body.arriving_on)
        dao.add(db, a)
    else:
        a.city, a.school_id, a.arriving_on = body.city.strip(), body.school_id, body.arriving_on
    db.commit()
    return arrival_for(db, me)
