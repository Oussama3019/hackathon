"""QuestService + CompletionService (spec §2, §3, §10).

Lifecycle: OPEN → JOINED → (IN_PROGRESS) → AWAITING_CONFIRMATION → COMPLETED
           with CANCELLED, DISPUTED and EXPIRED (computed, never stored) on the side.

Who confirms what:
- the creator marks the quest as done and names who actually took part (`complete`);
- each named participant confirms (or disputes) (`confirm`);
- rewards are paid at confirmation time, once, to the people who made it happen:
    request quests → the participants who helped        offer quests → the creator
    social events  → each confirmed attendee + the organiser    challenges → each verified contribution
"""
from datetime import date, datetime, timedelta

from sqlalchemy.orm import Session

from .. import serializers as ser
from ..dao import quests as dao
from ..dao import profiles as profile_dao
from ..models import (
    Profile,
    Quest,
    QuestChainItem,
    QuestCompletion,
    QuestContribution,
    QuestParticipant,
    Report,
    now,
)
from ..schemas import (
    ChallengeIn,
    CompleteIn,
    ConfirmIn,
    ContributionIn,
    FindExchangeIn,
    HelpLearnIn,
    JoinIn,
    QuestStatusIn,
    ReportIn,
    ResolveIn,
    SocialIn,
)
from . import journey, rewards
from .errors import ServiceError

ACTIVE = ["OPEN", "JOINED", "IN_PROGRESS", "AWAITING_CONFIRMATION"]
JOINABLE = {"OPEN", "JOINED", "IN_PROGRESS"}
CATEGORIES = ["find_exchange", "social", "help_learn", "challenge"]


# =========================================================================== views
def relevant_city(p: Profile | None) -> str:
    if p is None:
        return ""
    return (p.city_destination if p.arrival_stage == "before_arrival" and p.city_destination else p.city_current) or ""


def effective_status(q: Quest) -> str:
    """EXPIRED is computed: an open quest whose date passed without anyone joining."""
    if q.status != "OPEN":
        return q.status
    today = date.today()
    if q.deadline and q.deadline < today:
        return "EXPIRED"
    if q.start_at and q.start_at < datetime.now() - timedelta(days=1):
        return "EXPIRED"
    return q.status


def _joined(q: Quest) -> list[QuestParticipant]:
    return [p for p in q.participants if p.status == "JOINED"]


def _my_role(q: Quest, me: Profile | None) -> str | None:
    if me is None:
        return None
    if q.creator_id == me.id:
        return "creator"
    for p in q.participants:
        if p.profile_id == me.id and p.status != "LEFT":
            return "participant" if p.status == "JOINED" else "waitlisted"
    return None


def _chain_ref(q: Quest) -> dict | None:
    if not q.chain_items:
        return None
    item = q.chain_items[0]
    return {"id": item.chain.id, "title": item.chain.title, "emoji": item.chain.emoji,
            "position": item.position, "total": len(item.chain.items)}


def quest_card(q: Quest, me: Profile | None = None) -> dict:
    joined = _joined(q)
    waitlist = [p for p in q.participants if p.status == "WAITLISTED"]
    spots_left = None if q.max_participants is None else max(0, q.max_participants - len(joined))
    return {
        "id": q.id,
        "category": q.category,
        "mode": q.mode,
        "kind": q.kind,
        "title": q.title,
        "excerpt": q.description[:160] + ("…" if len(q.description) > 160 else ""),
        "city": q.city,
        "area": q.area,
        "online": q.online,
        "visibility": q.visibility,
        "status": effective_status(q),
        "start_at": q.start_at.isoformat() if q.start_at else None,
        "deadline": q.deadline.isoformat() if q.deadline else None,
        "max_participants": q.max_participants,
        "price": q.price,
        "details": q.details or {},
        "sponsor": q.sponsor,
        "created_at": q.created_at.isoformat(),
        "completed_at": q.completed_at.isoformat() if q.completed_at else None,
        "creator": ser.profile_card(q.creator),
        "participants_count": len(joined),
        "waitlist_count": len(waitlist),
        "spots_left": spots_left,
        "participant_avatars": [ser.profile_card(p.profile) for p in joined[:5]],
        "reward": rewards.preview(q),
        "chain": _chain_ref(q),
        "my_role": _my_role(q, me),
    }


def _steps(q: Quest) -> list[dict]:
    status = effective_status(q)
    order = ["OPEN", "JOINED", "AWAITING_CONFIRMATION", "COMPLETED"]
    reached = order.index(status) if status in order else (1 if status == "IN_PROGRESS" else -1)
    labels = [("OPEN", "Published"), ("JOINED", "Joined"), ("AWAITING_CONFIRMATION", "Confirming"),
              ("COMPLETED", "Rewarded")]
    if q.category == "challenge":
        labels = [("OPEN", "Published"), ("JOINED", "Contributions"), ("AWAITING_CONFIRMATION", "Verified"),
                  ("COMPLETED", "Delivered")]
    return [{"key": k, "label": label, "done": i <= reached} for i, (k, label) in enumerate(labels)]


def quest_full(db: Session, q: Quest, me: Profile | None) -> dict:
    from . import knowledge  # local import: knowledge depends on this module

    role = _my_role(q, me)
    status = effective_status(q)
    my_completion = next((c for c in q.completions if me and c.participant_id == me.id), None)
    is_creator = role == "creator"
    confirmed_ids = {c.participant_id for c in q.completions if c.confirmation_status == "CONFIRMED"}
    verified_ids = {c.participant_id for c in q.contributions if c.status == "VERIFIED"}
    card = dao.card_for_quest(db, q.id)
    took_part = me is not None and (is_creator or me.id in confirmed_ids or me.id in verified_ids)
    data = {
        **quest_card(q, me),
        "description": q.description,
        "participants": [
            {
                "profile": ser.profile_card(p.profile),
                "status": p.status,
                "joined_at": p.joined_at.isoformat(),
                # a join message is only shown to the creator and to its author
                "message": p.message if me and (is_creator or p.profile_id == me.id) else "",
            }
            for p in q.participants if p.status != "LEFT"
        ],
        "completions": [
            {"profile": ser.profile_card(c.participant), "status": c.confirmation_status}
            for c in q.completions
        ],
        "contributions": [
            {"id": c.id, "profile": ser.profile_card(c.participant), "role": c.role,
             "description": c.description, "status": c.status}
            for c in q.contributions
        ],
        "steps": _steps(q),
        "roadmap_step": journey.step_for(q, journey.my_steps(me), me),
        "knowledge_card": knowledge.card_brief(card) if card else None,
        "related_knowledge": [knowledge.card_brief(c) for c in knowledge.related(db, q)],
        "can": {
            "join": me is not None and role is None and status in JOINABLE,
            "leave": role in ("participant", "waitlisted") and status in JOINABLE,
            "complete": is_creator and (
                (q.category == "challenge" and status not in ("COMPLETED", "CANCELLED") and bool(verified_ids))
                or (q.category != "challenge" and status in ("JOINED", "IN_PROGRESS"))
            ),
            "confirm": my_completion is not None and my_completion.confirmation_status == "PENDING",
            "cancel": is_creator and status not in ("COMPLETED", "CANCELLED"),
            "contribute": q.category == "challenge" and role == "participant" and status in JOINABLE,
            "verify": is_creator and q.category == "challenge",
            "write_knowledge": status == "COMPLETED" and took_part and card is None,
            "add_tip": status == "COMPLETED" and took_part and card is not None
            and all(c.profile_id != me.id for c in card.contributors),
            "report": me is not None and not is_creator,
        },
    }
    return data


# =========================================================================== board
def _visible(q: Quest, me: Profile | None) -> bool:
    if q.visibility == "public":
        return True
    if me is None:
        return False
    return _my_role(q, me) is not None or relevant_city(me).lower() == q.city.lower()


def _relevance(q: Quest, me: Profile | None) -> float:
    """Local, upcoming and fresh first — not the most popular (spec §2.1)."""
    score = 0.0
    if me and relevant_city(me).lower() == q.city.lower():
        score += 3
    when = q.start_at or (datetime.combine(q.deadline, datetime.min.time()) if q.deadline else None)
    if when and datetime.now() <= when <= datetime.now() + timedelta(days=14):
        score += 2
    if q.created_at >= datetime.now() - timedelta(days=7):
        score += 1
    if q.sponsor:
        score -= 0.5  # sponsored quests never outrank community ones
    return score


def board(
    db: Session, me: Profile | None, category: str | None, kind: str | None, q: str | None,
    city: str | None, scope: str | None, status: str | None,
) -> dict:
    statuses = {"done": ["COMPLETED"], "all": None}.get(status or "active", ACTIVE)
    mine_id = me.id if me and scope == "mine" else None
    quests = dao.search(db, category=category, kind=kind, q=q, city=city, statuses=statuses)
    if mine_id:
        quests = [x for x in quests if _my_role(x, me) is not None]
    quests = [x for x in quests if _visible(x, me)]
    if status in (None, "active"):
        quests = [x for x in quests if effective_status(x) != "EXPIRED"]
    if scope == "nearby" and me:
        quests = [x for x in quests if x.city.lower() == relevant_city(me).lower()]
    if scope == "chains":
        quests = [x for x in quests if x.chain_items]
    if scope == "upcoming":
        quests = [x for x in quests if (x.start_at and x.start_at >= datetime.now())
                  or (x.deadline and x.deadline >= date.today())]
        quests.sort(key=lambda x: x.start_at or datetime.combine(x.deadline, datetime.min.time()))
    elif scope == "recent":
        quests.sort(key=lambda x: x.created_at, reverse=True)
    steps = journey.my_steps(me)
    on_my_road = {x.id: journey.step_for(x, steps, me) for x in quests}
    if scope not in ("upcoming", "recent"):
        # "for you": quests that move one of my roadmap steps forward come first
        quests.sort(key=lambda x: (_relevance(x, me) + (2 if on_my_road[x.id] else 0), x.created_at), reverse=True)
    return {"city": relevant_city(me),
            "quests": [{**quest_card(x, me), "for_step": on_my_road[x.id]} for x in quests]}


def directory(db: Session) -> dict:
    """Craigslist-style index: every category with its kinds and how many quests are open."""
    counts: dict[str, dict[str, int]] = {c: {} for c in CATEGORIES}
    for category, kind, n in dao.counts_by_kind(db, ACTIVE):
        counts.setdefault(category, {})[kind] = n
    return {c: {"total": sum(k.values()), "kinds": k} for c, k in counts.items()}


def get_quest(quest_id: int, db: Session, me: Profile | None) -> dict:
    q = _load(db, quest_id)
    if not _visible(q, me):
        raise ServiceError(404, "Quest not found.")
    return quest_full(db, q, me)


def _load(db: Session, quest_id: int) -> Quest:
    q = dao.get(db, quest_id)
    if q is None:
        raise ServiceError(404, "Quest not found.")
    return q


# =========================================================================== create
def create(body: FindExchangeIn | SocialIn | HelpLearnIn | ChallengeIn, db: Session, me: Profile) -> dict:
    base = dict(creator_id=me.id, category=body.category, kind=body.kind, title=body.title,
                description=body.description, city=body.city, area=body.area.strip(), visibility=body.visibility)
    if isinstance(body, FindExchangeIn):
        quest = Quest(**base, mode=body.mode, price=body.price, deadline=body.available_until,
                      details={k: v for k, v in {
                          "move_in": body.move_in.isoformat() if body.move_in else None,
                          "condition": body.condition}.items() if v})
    elif isinstance(body, SocialIn):
        if body.start_at < datetime.now() - timedelta(hours=1):
            raise ServiceError(422, "The activity must start in the future.")
        quest = Quest(**base, mode="event", start_at=body.start_at, max_participants=body.max_participants,
                      online=body.online, details={"level": body.level} if body.level else {})
    elif isinstance(body, HelpLearnIn):
        quest = Quest(**base, mode=body.mode, online=body.online, deadline=body.deadline,
                      max_participants=body.max_participants,
                      details={k: v for k, v in {"skills": [s.strip() for s in body.skills if s.strip()],
                                                 "exchange": body.exchange.strip()}.items() if v})
    else:
        if body.deadline < date.today():
            raise ServiceError(422, "The deadline must be in the future.")
        quest = Quest(**base, mode="challenge", deadline=body.deadline, max_participants=body.max_participants,
                      details={"objective": body.objective,
                               "expected_contributions": [c.strip() for c in body.expected_contributions if c.strip()],
                               "completion_criteria": body.completion_criteria})
    dao.add(db, quest)
    db.flush()
    if body.chain_id is not None:
        attach_to_chain(db, quest, body.chain_id, me)
    if body.step:
        journey.attach_step(db, me, quest, body.step)
    db.commit()
    db.refresh(quest)
    return quest_full(db, quest, me)


def attach_to_chain(db: Session, quest: Quest, chain_id: int, me: Profile) -> None:
    chain = dao.get_chain(db, chain_id)
    if chain is None or chain.status != "ACTIVE":
        raise ServiceError(404, "Quest chain not found.")
    if any(i.quest_id == quest.id for i in chain.items):
        raise ServiceError(409, "This quest is already in the chain.")
    if chain.creator_id != me.id and quest.creator_id != me.id:
        raise ServiceError(403, "You can only add your own quests to a community chain.")
    position = max((i.position for i in chain.items), default=0) + 1
    dao.add(db, QuestChainItem(chain_id=chain.id, quest_id=quest.id, position=position))
    db.flush()


# =========================================================================== participation
def join(quest_id: int, body: JoinIn, db: Session, me: Profile) -> dict:
    q = _load(db, quest_id)
    if q.creator_id == me.id:
        raise ServiceError(422, "You created this quest.")
    if effective_status(q) not in JOINABLE:
        raise ServiceError(409, "This quest is not open any more.")
    existing = next((p for p in q.participants if p.profile_id == me.id), None)
    if existing and existing.status != "LEFT":
        raise ServiceError(409, "You already joined this quest.")
    full = q.max_participants is not None and len(_joined(q)) >= q.max_participants
    status = "WAITLISTED" if full else "JOINED"
    if existing:
        existing.status, existing.message, existing.joined_at = status, body.message.strip(), now()
    else:
        q.participants.append(QuestParticipant(profile_id=me.id, status=status, message=body.message.strip()))
    if status == "JOINED" and q.status == "OPEN":
        q.status = "JOINED"
    db.commit()
    db.refresh(q)
    return quest_full(db, q, me)


def leave(quest_id: int, db: Session, me: Profile) -> dict:
    q = _load(db, quest_id)
    mine = next((p for p in q.participants if p.profile_id == me.id and p.status != "LEFT"), None)
    if mine is None:
        raise ServiceError(404, "You are not part of this quest.")
    if q.status not in JOINABLE:
        raise ServiceError(409, "You can't leave a quest that is being confirmed or is closed.")
    was_joined = mine.status == "JOINED"
    mine.status = "LEFT"
    if was_joined:
        waiting = next((p for p in q.participants if p.status == "WAITLISTED"), None)
        if waiting:
            waiting.status = "JOINED"  # first on the waiting list gets the spot
    db.flush()
    if not _joined(q) and q.status == "JOINED":
        q.status = "OPEN"
    db.commit()
    db.refresh(q)
    return quest_full(db, q, me)


def set_status(quest_id: int, body: QuestStatusIn, db: Session, me: Profile) -> dict:
    q = _load(db, quest_id)
    if q.creator_id != me.id:
        raise ServiceError(403, "Only the creator can change the status.")
    if q.status in ("COMPLETED", "CANCELLED"):
        raise ServiceError(409, "This quest is already closed.")
    if body.status == "IN_PROGRESS" and q.status != "JOINED":
        raise ServiceError(409, "A quest starts once someone has joined.")
    q.status = body.status
    db.commit()
    db.refresh(q)
    return quest_full(db, q, me)


# =========================================================================== completion
def complete(quest_id: int, body: CompleteIn, db: Session, me: Profile) -> dict:
    q = _load(db, quest_id)
    if q.creator_id != me.id:
        raise ServiceError(403, "Only the creator can mark the quest as done.")
    if q.category == "challenge":
        if q.status in ("COMPLETED", "CANCELLED"):
            raise ServiceError(409, "This challenge is already closed.")
        if not any(c.status == "VERIFIED" for c in q.contributions):
            raise ServiceError(409, "Verify at least one contribution before closing the challenge.")
        q.status, q.completed_at = "COMPLETED", now()
        db.commit()
        db.refresh(q)
        return {"quest": quest_full(db, q, me), "earned": []}
    if q.status not in ("JOINED", "IN_PROGRESS"):
        raise ServiceError(409, "Nobody has joined this quest yet." if q.status == "OPEN" else "This quest can't be completed now.")
    joined_ids = [p.profile_id for p in _joined(q)]
    selected = body.participant_ids or joined_ids
    if not selected or any(pid not in joined_ids for pid in selected):
        raise ServiceError(422, "Pick participants who actually joined the quest.")
    for pid in dict.fromkeys(selected):
        q.completions.append(QuestCompletion(participant_id=pid))
    q.status = "AWAITING_CONFIRMATION"
    db.commit()
    db.refresh(q)
    return {"quest": quest_full(db, q, me), "earned": []}


def _participant_reward_key(q: Quest) -> str | None:
    if q.category == "social":
        return rewards.reward_key_for(q, "attendee")
    if q.mode == "request":
        return rewards.reward_key_for(q, "contributor")
    return None  # offer: the participant received help, the creator is rewarded


def _finalise(db: Session, q: Quest) -> list[dict]:
    """All confirmations received: close the quest and pay the creator if they made it happen."""
    q.status, q.completed_at = "COMPLETED", now()
    journey.complete_step(db, q)  # the roadmap step it was posted from is now done
    paid = []
    if q.category == "social" and any(c.confirmation_status == "CONFIRMED" for c in q.completions):
        paid.append(rewards.award(db, q.creator_id, "organise", f"organise:{q.id}", q.id))
    elif q.mode == "offer":
        key = rewards.reward_key_for(q, "contributor")
        paid.append(rewards.award(db, q.creator_id, key, f"{key}:{q.id}", q.id))
    return [p for p in paid if p]


def confirm(quest_id: int, body: ConfirmIn, db: Session, me: Profile) -> dict:
    q = _load(db, quest_id)
    mine = next((c for c in q.completions if c.participant_id == me.id), None)
    if mine is None:
        raise ServiceError(404, "There is nothing for you to confirm on this quest.")
    if mine.confirmation_status != "PENDING" or q.status != "AWAITING_CONFIRMATION":
        raise ServiceError(409, "Already answered.")
    earned = []
    if not body.confirm:
        mine.confirmation_status = "DISPUTED"
        q.status = "DISPUTED"  # goes to moderation, nobody is paid meanwhile
    else:
        mine.confirmation_status, mine.confirmed_at = "CONFIRMED", now()
        key = _participant_reward_key(q)
        if key:
            earned.append(rewards.award(db, me.id, key, f"{key}:{q.id}", q.id))
        db.flush()
        if all(c.confirmation_status == "CONFIRMED" for c in q.completions):
            earned += [p for p in _finalise(db, q) if p["profile_id"] == me.id]
    db.commit()
    db.refresh(q)
    return {"quest": quest_full(db, q, me), "earned": [e for e in earned if e]}


# =========================================================================== challenges
def contribute(quest_id: int, body: ContributionIn, db: Session, me: Profile) -> dict:
    q = _load(db, quest_id)
    if q.category != "challenge":
        raise ServiceError(422, "Contributions are for collective challenges.")
    if _my_role(q, me) != "participant":
        raise ServiceError(403, "Join the challenge first.")
    if effective_status(q) not in JOINABLE:
        raise ServiceError(409, "This challenge is closed.")
    q.contributions.append(QuestContribution(participant_id=me.id, role=body.role.strip(),
                                             description=body.description.strip()))
    db.commit()
    db.refresh(q)
    return quest_full(db, q, me)


def review_contribution(quest_id: int, contribution_id: int, accept: bool, db: Session, me: Profile) -> dict:
    q = _load(db, quest_id)
    if q.creator_id != me.id:
        raise ServiceError(403, "Only the organiser verifies contributions.")
    c = next((x for x in q.contributions if x.id == contribution_id), None)
    if c is None:
        raise ServiceError(404, "Contribution not found.")
    if c.status != "SUBMITTED":
        raise ServiceError(409, "Already reviewed.")
    c.status, c.verified_at = ("VERIFIED", now()) if accept else ("REJECTED", None)
    if accept:
        rewards.award(db, c.participant_id, "contribution", f"contribution:{c.id}", q.id)
    db.commit()
    db.refresh(q)
    return quest_full(db, q, me)


# =========================================================================== mine
def my_quests(db: Session, me: Profile) -> dict:
    created = dao.search(db, creator_id=me.id)
    joined = dao.search(db, participant_id=me.id)
    to_confirm = [q for q in joined if any(c.participant_id == me.id and c.confirmation_status == "PENDING"
                                           for c in q.completions)]
    return {
        "to_confirm": [quest_card(q, me) for q in to_confirm],
        "created": [quest_card(q, me) for q in created],
        "joined": [quest_card(q, me) for q in joined],
    }


# =========================================================================== reports & disputes
def report(body: ReportIn, db: Session, me: Profile) -> dict:
    exists = {
        "quest": lambda: dao.get(db, body.target_id),
        "profile": lambda: profile_dao.get(db, body.target_id),
        "knowledge": lambda: dao.get_card(db, body.target_id),
    }[body.target_type]()
    if exists is None:
        raise ServiceError(404, "Nothing to report here.")
    dao.add(db, Report(reporter_id=me.id, target_type=body.target_type, target_id=body.target_id,
                       reason=body.reason.strip()))
    db.commit()
    return {"ok": True}


def attention(db: Session, admin: Profile) -> dict:
    return {
        "disputed": [
            {**quest_card(q, admin),
             "completions": [{"profile": ser.profile_card(c.participant), "status": c.confirmation_status}
                             for c in q.completions]}
            for q in dao.disputed(db)
        ],
        "reports": [
            {"id": r.id, "target_type": r.target_type, "target_id": r.target_id, "reason": r.reason,
             "created_at": r.created_at.isoformat(), "reporter": ser.profile_card(r.reporter)}
            for r in dao.open_reports(db)
        ],
    }


def resolve(quest_id: int, body: ResolveIn, db: Session, admin: Profile) -> dict:
    q = _load(db, quest_id)
    if q.status != "DISPUTED":
        raise ServiceError(409, "This quest is not disputed.")
    if body.action == "cancel":
        q.status = "CANCELLED"
    else:
        key = _participant_reward_key(q)
        for c in q.completions:
            if c.confirmation_status != "CONFIRMED":
                c.confirmation_status, c.confirmed_at = "CONFIRMED", now()
            if key:
                rewards.award(db, c.participant_id, key, f"{key}:{q.id}", q.id)
        db.flush()
        _finalise(db, q)
    db.commit()
    return {"ok": True, "status": q.status}


def close_report(report_id: int, db: Session, admin: Profile) -> dict:
    r = dao.get_report(db, report_id)
    if r is None:
        raise ServiceError(404, "Report not found.")
    r.status = "CLOSED"
    db.commit()
    return {"ok": True}
