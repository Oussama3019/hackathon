from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Profile
from ..schemas import ConnectionIn, ConnectionResponse, MessageIn
from ..security import get_current_user
from ..services import connections as service

router = APIRouter(prefix="/api/connections", tags=["connections"])


@router.get("")
def list_connections(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.list_connections(db=db, me=me)


@router.post("", status_code=201)
def request_connection(body: ConnectionIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.request_connection(body=body, db=db, me=me)


@router.post("/{cid}/respond")
def respond(cid: int, body: ConnectionResponse, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.respond(cid=cid, body=body, db=db, me=me)


@router.get("/{cid}/messages")
def get_messages(cid: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.get_messages(cid=cid, db=db, me=me)


@router.post("/{cid}/messages", status_code=201)
def send_message(cid: int, body: MessageIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return service.send_message(cid=cid, body=body, db=db, me=me)
