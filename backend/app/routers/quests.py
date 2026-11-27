from fastapi import APIRouter, Body, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Profile
from ..schemas import (
    ChainIn,
    ChainQuestIn,
    CompleteIn,
    ConfirmIn,
    ContributionIn,
    JoinIn,
    KnowledgeIn,
    KnowledgeTipIn,
    QuestIn,
    QuestStatusIn,
    ReportIn,
    ResolveIn,
)
from ..security import get_current_user, get_optional_user, require_admin
from ..services import chains, knowledge, quests, rewards

router = APIRouter(prefix="/api", tags=["quests"])


# ------------------------------------------------------------------ quests
@router.get("/quests")
def list_quests(
    category: str | None = None, kind: str | None = None, q: str | None = None, city: str | None = None,
    scope: str | None = None, status: str | None = None,
    db: Session = Depends(get_db), me: Profile | None = Depends(get_optional_user),
):
    return quests.board(db, me, category, kind, q, city, scope, status)


@router.get("/quests/directory")
def quest_directory(db: Session = Depends(get_db)):
    return quests.directory(db)


@router.get("/quests/mine")
def my_quests(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.my_quests(db, me)


@router.post("/quests", status_code=201)
def create_quest(body: QuestIn = Body(...), db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.create(body, db, me)


@router.get("/quests/{quest_id}")
def get_quest(quest_id: int, db: Session = Depends(get_db), me: Profile | None = Depends(get_optional_user)):
    return quests.get_quest(quest_id, db, me)


@router.post("/quests/{quest_id}/join")
def join_quest(quest_id: int, body: JoinIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.join(quest_id, body, db, me)


@router.post("/quests/{quest_id}/leave")
def leave_quest(quest_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.leave(quest_id, db, me)


@router.patch("/quests/{quest_id}/status")
def quest_status(quest_id: int, body: QuestStatusIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.set_status(quest_id, body, db, me)


@router.post("/quests/{quest_id}/complete")
def complete_quest(quest_id: int, body: CompleteIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.complete(quest_id, body, db, me)


@router.post("/quests/{quest_id}/confirm")
def confirm_quest(quest_id: int, body: ConfirmIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.confirm(quest_id, body, db, me)


@router.post("/quests/{quest_id}/contributions", status_code=201)
def add_contribution(quest_id: int, body: ContributionIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.contribute(quest_id, body, db, me)


@router.post("/quests/{quest_id}/contributions/{contribution_id}/verify")
def verify_contribution(quest_id: int, contribution_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.review_contribution(quest_id, contribution_id, True, db, me)


@router.post("/quests/{quest_id}/contributions/{contribution_id}/reject")
def reject_contribution(quest_id: int, contribution_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.review_contribution(quest_id, contribution_id, False, db, me)


# ------------------------------------------------------------------ knowledge
@router.post("/quests/{quest_id}/knowledge", status_code=201)
def write_knowledge(quest_id: int, body: KnowledgeIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return knowledge.write(quest_id, body, db, me)


@router.get("/knowledge")
def list_knowledge(
    city: str | None = None, category: str | None = None, kind: str | None = None, q: str | None = None,
    db: Session = Depends(get_db),
):
    return knowledge.search(city, category, kind, q, db)


@router.get("/knowledge/{card_id}")
def get_knowledge(card_id: int, db: Session = Depends(get_db)):
    return knowledge.get(card_id, db)


@router.post("/knowledge/{card_id}/tips")
def add_knowledge_tip(card_id: int, body: KnowledgeTipIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return knowledge.add_tip(card_id, body, db, me)


# ------------------------------------------------------------------ chains
@router.get("/chains")
def list_chains(db: Session = Depends(get_db)):
    return chains.list_chains(db)


@router.post("/chains", status_code=201)
def create_chain(body: ChainIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return chains.create(body, db, me)


@router.get("/chains/{chain_id}")
def get_chain(chain_id: int, db: Session = Depends(get_db), me: Profile | None = Depends(get_optional_user)):
    return chains.get_chain(chain_id, db, me)


@router.post("/chains/{chain_id}/quests")
def add_chain_quest(chain_id: int, body: ChainQuestIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return chains.add_quest(chain_id, body, db, me)


# ------------------------------------------------------------------ rewards
@router.get("/me/rewards")
def my_rewards(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return rewards.wallet(db, me)


@router.get("/profiles/{profile_id}/progress")
def profile_progress(profile_id: int, db: Session = Depends(get_db)):
    return rewards.public_progress(db, profile_id)


@router.get("/rewards")
def list_rewards(db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return rewards.list_rewards(db, me)


@router.post("/rewards/{reward_id}/redeem")
def redeem_reward(reward_id: int, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return rewards.redeem(reward_id, db, me)


# ------------------------------------------------------------------ trust & moderation
@router.post("/reports", status_code=201)
def report(body: ReportIn, db: Session = Depends(get_db), me: Profile = Depends(get_current_user)):
    return quests.report(body, db, me)


@router.get("/admin/quests/attention")
def needs_attention(db: Session = Depends(get_db), admin: Profile = Depends(require_admin)):
    return quests.attention(db, admin)


@router.post("/admin/quests/{quest_id}/resolve")
def resolve_dispute(quest_id: int, body: ResolveIn, db: Session = Depends(get_db), admin: Profile = Depends(require_admin)):
    return quests.resolve(quest_id, body, db, admin)


@router.post("/admin/reports/{report_id}/close")
def close_report(report_id: int, db: Session = Depends(get_db), admin: Profile = Depends(require_admin)):
    return quests.close_report(report_id, db, admin)
