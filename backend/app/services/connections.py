"""Contact requests, conversations and their access rules."""
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import connections as contacts, profiles
from ..models import Connection, Message, Profile, now
from ..schemas import ConnectionIn, ConnectionResponse, MessageIn
from .errors import ServiceError


def _conn_dict(c: Connection, me: Profile) -> dict:
    other = c.recipient if c.requester_id == me.id else c.requester
    last = c.messages[-1] if c.messages else None
    return {
        "id": c.id,
        "status": c.status,
        "outgoing": c.requester_id == me.id,
        "message": c.message,
        "need": c.need,
        "created_at": c.created_at.isoformat(),
        "other": ser.profile_card(other),
        "last_message": {"body": last.body, "mine": last.sender_id == me.id, "created_at": last.created_at.isoformat()}
        if last else None,
    }


def connection_status(db: Session, me: Profile | None, other_id: int) -> dict | None:
    if me is None or me.id == other_id:
        return None
    connection = contacts.latest_between(db, me.id, other_id)
    if connection is None:
        return None
    return {"id": connection.id, "status": connection.status, "outgoing": connection.requester_id == me.id}


def _mine(db: Session, cid: int, me: Profile) -> Connection:
    c = contacts.get(db, cid)
    if c is None or me.id not in (c.requester_id, c.recipient_id):
        raise ServiceError(404, "Connection not found.")
    return c


def list_connections(db: Session, me: Profile):
    rows = contacts.for_profile(db, me.id)
    data = [_conn_dict(c, me) for c in rows]
    return {
        "incoming": [c for c in data if c["status"] == "PENDING" and not c["outgoing"]],
        "outgoing": [c for c in data if c["status"] == "PENDING" and c["outgoing"]],
        "accepted": [c for c in data if c["status"] == "ACCEPTED"],
    }


def request_connection(body: ConnectionIn, db: Session, me: Profile):
    if body.recipient_id == me.id:
        raise ServiceError(422, "You cannot connect with yourself.")
    other = profiles.get(db, body.recipient_id)
    if other is None:
        raise ServiceError(404, "Profile not found.")
    existing = contacts.active_between(db, me.id, other.id)
    if existing:
        raise ServiceError(409, "You already have a request or a connection with this student.")
    c = Connection(requester_id=me.id, recipient_id=other.id, message=body.message.strip(), need=body.need)
    contacts.add(db, c)
    db.commit()
    db.refresh(c)
    return _conn_dict(c, me)


def respond(cid: int, body: ConnectionResponse, db: Session, me: Profile):
    c = _mine(db, cid, me)
    if c.recipient_id != me.id:
        raise ServiceError(403, "Only the recipient can answer this request.")
    if c.status != "PENDING":
        raise ServiceError(409, "This request was already answered.")
    c.status = "ACCEPTED" if body.accept else "DECLINED"
    c.responded_at = now()
    if body.accept and c.message:
        # the request message becomes the first message of the conversation
        contacts.add_message(db, Message(connection_id=c.id, sender_id=c.requester_id, body=c.message, created_at=c.created_at))
    db.commit()
    db.refresh(c)
    return _conn_dict(c, me)


def get_messages(cid: int, db: Session, me: Profile):
    c = _mine(db, cid, me)
    if c.status != "ACCEPTED":
        raise ServiceError(403, "The conversation opens once the request is accepted.")
    return {
        "connection": _conn_dict(c, me),
        "messages": [
            {"id": m.id, "body": m.body, "mine": m.sender_id == me.id, "created_at": m.created_at.isoformat()}
            for m in c.messages
        ],
    }


def send_message(cid: int, body: MessageIn, db: Session, me: Profile):
    c = _mine(db, cid, me)
    if c.status != "ACCEPTED":
        raise ServiceError(403, "The conversation opens once the request is accepted.")
    text = body.body.strip()
    if not text:
        raise ServiceError(422, "Empty message.")
    contacts.add_message(db, Message(connection_id=c.id, sender_id=me.id, body=text))
    db.commit()
    db.refresh(c)
    return get_messages(cid, db, me)
