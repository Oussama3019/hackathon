from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session

from .. import serializers as ser
from ..database import get_db
from ..models import Connection, Message, Profile, now
from ..schemas import ConnectionIn, ConnectionResponse, MessageIn
from ..security import get_current_user

router = APIRouter(prefix="/api/connections", tags=["connections"])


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


def _mine(db: Session, cid: int, me: Profile) -> Connection:
    c = db.get(Connection, cid)
    if c is None or me.id not in (c.requester_id, c.recipient_id):
        raise HTTPException(404, "Connection not found.")
    return c


@router.get("")
def list_connections(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    rows = (
        db.query(Connection)
        .filter(or_(Connection.requester_id == me.id, Connection.recipient_id == me.id))
        .order_by(Connection.created_at.desc())
        .all()
    )
    data = [_conn_dict(c, me) for c in rows]
    return {
        "incoming": [c for c in data if c["status"] == "PENDING" and not c["outgoing"]],
        "outgoing": [c for c in data if c["status"] == "PENDING" and c["outgoing"]],
        "accepted": [c for c in data if c["status"] == "ACCEPTED"],
    }


@router.post("", status_code=201)
def request_connection(body: ConnectionIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    if body.recipient_id == me.id:
        raise HTTPException(422, "You cannot connect with yourself.")
    other = db.get(Profile, body.recipient_id)
    if other is None:
        raise HTTPException(404, "Profile not found.")
    existing = (
        db.query(Connection)
        .filter(
            or_(
                (Connection.requester_id == me.id) & (Connection.recipient_id == other.id),
                (Connection.requester_id == other.id) & (Connection.recipient_id == me.id),
            ),
            Connection.status.in_(["PENDING", "ACCEPTED"]),
        )
        .first()
    )
    if existing:
        raise HTTPException(409, "You already have a request or a connection with this student.")
    c = Connection(requester_id=me.id, recipient_id=other.id, message=body.message.strip(), need=body.need)
    db.add(c)
    db.commit()
    db.refresh(c)
    return _conn_dict(c, me)


@router.post("/{cid}/respond")
def respond(cid: int, body: ConnectionResponse, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    c = _mine(db, cid, me)
    if c.recipient_id != me.id:
        raise HTTPException(403, "Only the recipient can answer this request.")
    if c.status != "PENDING":
        raise HTTPException(409, "This request was already answered.")
    c.status = "ACCEPTED" if body.accept else "DECLINED"
    c.responded_at = now()
    if body.accept and c.message:
        # the request message becomes the first message of the conversation
        db.add(Message(connection_id=c.id, sender_id=c.requester_id, body=c.message, created_at=c.created_at))
    db.commit()
    db.refresh(c)
    return _conn_dict(c, me)


@router.get("/{cid}/messages")
def get_messages(cid: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    c = _mine(db, cid, me)
    if c.status != "ACCEPTED":
        raise HTTPException(403, "The conversation opens once the request is accepted.")
    return {
        "connection": _conn_dict(c, me),
        "messages": [
            {"id": m.id, "body": m.body, "mine": m.sender_id == me.id, "created_at": m.created_at.isoformat()}
            for m in c.messages
        ],
    }


@router.post("/{cid}/messages", status_code=201)
def send_message(cid: int, body: MessageIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    c = _mine(db, cid, me)
    if c.status != "ACCEPTED":
        raise HTTPException(403, "The conversation opens once the request is accepted.")
    text = body.body.strip()
    if not text:
        raise HTTPException(422, "Empty message.")
    db.add(Message(connection_id=c.id, sender_id=me.id, body=text))
    db.commit()
    db.refresh(c)
    return get_messages(cid, db, me)
