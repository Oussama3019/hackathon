"""RewardService: XP, Campus Coins, levels, badges and the Rewards Shop (spec §6–7).

Rules for genuine contribution:
- publishing or joining a quest pays nothing; only confirmed contributions pay;
- every payment has a `source_key`, unique per profile and currency: paying twice is impossible;
- a daily XP cap limits farming;
- balances are computed from the ledger on the server, never sent by the browser.
"""
import secrets
from datetime import date, datetime

from sqlalchemy.orm import Session

from ..dao import profiles as profile_dao
from ..dao import quests as dao
from ..models import PointTransaction, Profile, Quest, RewardRedemption
from .errors import ServiceError

# (XP, Campus Coins) — provisional values from the spec, to calibrate with real use.
REWARD_TABLE: dict[str, tuple[int, int, str]] = {
    "help": (40, 15, "Completed a help quest"),
    "housing": (60, 25, "Helped a student find housing"),
    "exchange": (15, 5, "Completed an exchange"),
    "attend": (20, 5, "Attended a social activity"),
    "organise": (30, 10, "Organised an activity that took place"),
    "contribution": (50, 15, "Verified challenge contribution"),
    "knowledge": (30, 10, "Published a knowledge contribution"),
    "handover": (30, 10, "Passed something on to a newcomer"),
}
DAILY_XP_CAP = 300

LEVELS = [
    (0, "Newcomer"), (100, "Explorer"), (250, "Local"), (450, "Guide"),
    (700, "Mentor"), (1000, "Pillar"), (1400, "Legend"),
]


def reward_key_for(quest: Quest, role: str) -> str | None:
    """Which reward a role earns on a quest. role: contributor | attendee | organiser."""
    if quest.category == "social":
        return "attend" if role == "attendee" else "organise"
    if quest.category == "challenge":
        return "contribution"
    if role != "contributor":
        return None
    if quest.category == "help_learn":
        return "help"
    return "housing" if quest.kind in ("housing", "roommate") else "exchange"


def preview(quest: Quest) -> dict:
    """The reward shown on the quest card (for the people who make it happen)."""
    role = "attendee" if quest.category == "social" else "contributor"
    key = reward_key_for(quest, role) or "exchange"
    xp, cc, label = REWARD_TABLE[key]
    who = {
        "social": "each attendee",
        "challenge": "each verified contribution",
    }.get(quest.category, "the student who helps" if quest.mode == "request" else "the organiser")
    return {"xp": xp, "coins": cc, "label": label, "who": who}


def award(db: Session, profile_id: int, key: str, source_key: str, quest_id: int | None = None) -> dict | None:
    """Pay a reward once. Returns what was paid (or None if already paid)."""
    xp, cc, label = REWARD_TABLE[key]
    if dao.transaction_exists(db, profile_id, "XP", source_key):
        return None
    today = datetime.combine(date.today(), datetime.min.time())
    room = max(0, DAILY_XP_CAP - dao.earned_since(db, profile_id, "XP", today))
    xp_paid = min(xp, room)
    reason = label if xp_paid == xp else f"{label} (daily limit reached)"
    dao.add(db, PointTransaction(profile_id=profile_id, currency="XP", amount=xp_paid, reason=reason,
                                 source_key=source_key, source_quest_id=quest_id))
    cc_paid = cc if xp_paid > 0 else 0
    dao.add(db, PointTransaction(profile_id=profile_id, currency="CC", amount=cc_paid, reason=reason,
                                 source_key=source_key, source_quest_id=quest_id))
    db.flush()
    return {"profile_id": profile_id, "xp": xp_paid, "coins": cc_paid, "reason": reason}


def level_for(xp: int) -> dict:
    index = 0
    for i, (threshold, _) in enumerate(LEVELS):
        if xp >= threshold:
            index = i
    floor, name = LEVELS[index]
    nxt = LEVELS[index + 1][0] if index + 1 < len(LEVELS) else None
    progress = 100 if nxt is None else round(100 * (xp - floor) / (nxt - floor))
    return {"level": index + 1, "name": name, "xp": xp, "next_at": nxt, "progress": progress}


def reputation(db: Session, profile_id: int) -> dict:
    """Public progression: level, verified activity and badges (no coin balance)."""
    xp = dao.balance(db, profile_id, "XP")
    paid = dao.rewarded_transactions(db, profile_id)
    by_kind: dict[str, int] = {}
    for t in paid:
        kind = t.source_key.split(":")[0]
        by_kind[kind] = by_kind.get(kind, 0) + 1
    helped = (by_kind.get("help", 0) + by_kind.get("housing", 0) + by_kind.get("exchange", 0)
              + by_kind.get("handover", 0))
    knowledge = dao.cards_by_contributor(db, profile_id)
    stats = {
        "quests_completed": len({t.source_quest_id for t in paid if t.source_quest_id}),
        "students_helped": helped,
        "events": by_kind.get("attend", 0) + by_kind.get("organise", 0),
        "contributions": by_kind.get("contribution", 0),
        "knowledge_cards": knowledge,
    }
    badges = []
    if helped >= 2:
        badges.append({"key": "reliable_helper", "label": "Reliable Helper", "emoji": "🤝"})
    if by_kind.get("organise", 0) >= 1:
        badges.append({"key": "community_builder", "label": "Community Builder", "emoji": "🏗️"})
    if by_kind.get("housing", 0) >= 1:
        badges.append({"key": "housing_contributor", "label": "Housing Contributor", "emoji": "🏠"})
    if by_kind.get("help", 0) >= 2:
        badges.append({"key": "study_mentor", "label": "Study Mentor", "emoji": "🎓"})
    if knowledge >= 1:
        badges.append({"key": "city_guide", "label": "City Guide", "emoji": "🗺️"})
    if by_kind.get("handover", 0) >= 1:
        badges.append({"key": "passed_it_on", "label": "Passed It On", "emoji": "🔁"})
    total = sum(stats.values())
    return {
        "level": level_for(xp),
        "quest_xp": dao.completed_quest_xp(db, profile_id).get(profile_id, 0),
        "stats": stats,
        "badges": badges,
        # avoid a misleading reliability score based on one or two interactions
        "track_record": "new" if total < 3 else "established",
    }


def wallet(db: Session, me: Profile) -> dict:
    return {
        **reputation(db, me.id),
        "coins": dao.balance(db, me.id, "CC"),
        "history": [
            {"currency": t.currency, "amount": t.amount, "reason": t.reason,
             "quest_id": t.source_quest_id, "created_at": t.created_at.isoformat()}
            for t in dao.transactions(db, me.id)
            if t.amount != 0
        ],
        "redemptions": [_redemption(r) for r in dao.redemptions(db, me.id)],
        "daily_xp_cap": DAILY_XP_CAP,
    }


def public_progress(db: Session, profile_id: int) -> dict:
    if profile_dao.get(db, profile_id) is None:
        raise ServiceError(404, "Profile not found.")
    return reputation(db, profile_id)


# ------------------------------------------------------------------ shop
def _reward(r, coins: int | None = None) -> dict:
    expired = r.expiry_date is not None and r.expiry_date < date.today()
    return {
        "id": r.id, "partner_name": r.partner_name, "title": r.title, "description": r.description,
        "emoji": r.emoji, "coin_cost": r.coin_cost, "stock": r.stock, "conditions": r.conditions,
        "expiry_date": r.expiry_date.isoformat() if r.expiry_date else None,
        "available": r.active and r.stock > 0 and not expired,
        "affordable": coins is not None and coins >= r.coin_cost,
    }


def _redemption(x: RewardRedemption) -> dict:
    return {
        "id": x.id, "code": x.redemption_code, "status": x.status, "redeemed_at": x.redeemed_at.isoformat(),
        "reward": {"id": x.reward.id, "title": x.reward.title, "partner_name": x.reward.partner_name,
                   "emoji": x.reward.emoji, "conditions": x.reward.conditions},
    }


def list_rewards(db: Session, me: Profile) -> dict:
    coins = dao.balance(db, me.id, "CC")
    return {"coins": coins, "rewards": [_reward(r, coins) for r in dao.rewards(db)]}


def redeem(reward_id: int, db: Session, me: Profile) -> dict:
    reward = dao.get_reward(db, reward_id)
    if reward is None or not reward.active:
        raise ServiceError(404, "Reward not found.")
    if reward.expiry_date and reward.expiry_date < date.today():
        raise ServiceError(409, "This offer has expired.")
    if reward.stock <= 0:
        raise ServiceError(409, "Sold out.")
    coins = dao.balance(db, me.id, "CC")
    if coins < reward.coin_cost:
        raise ServiceError(409, f"You need {reward.coin_cost - coins} more Campus Coins.")
    code = f"DEMO-{secrets.token_hex(3).upper()}"
    redemption = RewardRedemption(profile_id=me.id, reward_id=reward.id, redemption_code=code)
    dao.add(db, redemption)
    db.flush()
    reward.stock -= 1
    dao.add(db, PointTransaction(profile_id=me.id, currency="CC", amount=-reward.coin_cost,
                                 reason=f"Redeemed: {reward.title}", source_key=f"redeem:{redemption.id}"))
    db.commit()
    db.refresh(redemption)
    return {"redemption": _redemption(redemption), "coins": dao.balance(db, me.id, "CC")}

