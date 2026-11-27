from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Profile
from ..schemas import ArrivalIn, HandoverIn, HandoverItemIn, HandoverRequestIn, HandoverUpdate
from ..security import get_current_user
from ..services import handovers

router = APIRouter(prefix="/api", tags=["handovers"])


@router.get("/handovers")
def list_handovers(city: str | None = None, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    """Handovers of my city (or `city`), best match first."""
    return handovers.for_me(db, me, city)


@router.get("/handovers/match")
def best_match(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return {"handover": handovers.best_match(db, me)}


@router.get("/handovers/mine")
def my_handover(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return handovers.mine(db, me)


@router.post("/handovers", status_code=201)
def create_handover(body: HandoverIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return handovers.create(body, db, me)


@router.patch("/handovers/mine")
def update_handover(body: HandoverUpdate, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return handovers.update(body, db, me)


@router.post("/handovers/mine/items", status_code=201)
def add_item(body: HandoverItemIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return handovers.add_item(body, db, me)


@router.delete("/handovers/mine/items/{item_id}")
def remove_item(item_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return handovers.remove_item(item_id, db, me)


@router.get("/handovers/{handover_id}")
def get_handover(handover_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return handovers.get(handover_id, db, me)


@router.post("/handover-items/{item_id}/requests", status_code=201)
def request_item(item_id: int, body: HandoverRequestIn, db: Session = Depends(get_db),
                 me: Profile = Depends(get_current_user)):
    return handovers.request_item(item_id, body, db, me)


@router.post("/handover-requests/{request_id}/accept")
def accept_request(request_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return handovers.answer(request_id, True, db, me)


@router.post("/handover-requests/{request_id}/decline")
def decline_request(request_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return handovers.answer(request_id, False, db, me)


@router.put("/me/arrival")
def set_arrival(body: ArrivalIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return handovers.set_arrival(body, db, me)
