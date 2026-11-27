"""Community contributions: duplicate detection and approval (plan §3.5)."""
import re
import unicodedata
from difflib import SequenceMatcher
from urllib.parse import urlparse

from sqlalchemy.orm import Session

from ..models import Company, Programme, School, Submission

STOPWORDS = {"de", "la", "le", "les", "du", "des", "d", "l", "of", "the", "and", "et", "a"}
DUPLICATE_THRESHOLD = 0.78

# Fallback coordinates when a school is submitted without a map pin.
CITY_COORDS = {
    "rennes": (48.1147, -1.6794),
    "bruz": (48.0247, -1.7458),
    "paris": (48.8566, 2.3522),
    "nantes": (47.2184, -1.5536),
    "brest": (48.3904, -4.4861),
    "lyon": (45.7640, 4.8357),
}


def normalize(name: str) -> str:
    text = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    words = re.findall(r"[a-z0-9]+", text)
    return " ".join(w for w in words if w not in STOPWORDS)


def domain(url: str | None) -> str:
    if not url:
        return ""
    host = urlparse(url).netloc.lower()
    return host[4:] if host.startswith("www.") else host


def similarity(a: str, b: str) -> float:
    na, nb = normalize(a), normalize(b)
    if not na or not nb:
        return 0.0
    if na == nb:
        return 1.0
    return SequenceMatcher(None, na, nb).ratio()


def find_duplicates(db: Session, sub: Submission) -> list[dict]:
    """Look for likely duplicates in the catalog AND in other pending submissions."""
    name = sub.payload.get("name", "")
    site = domain(sub.payload.get("website"))
    candidates: list[tuple[str, int, str, str | None, str]] = []
    if sub.kind == "school":
        candidates = [("school", s.id, s.name, s.website, s.city) for s in db.query(School).all()]
    elif sub.kind == "company":
        candidates = [("company", c.id, c.name, c.website, c.city) for c in db.query(Company).all()]
    elif sub.kind == "programme":
        candidates = [
            ("programme", p.id, p.name, None, p.school.name)
            for p in db.query(Programme).filter(Programme.school_id == sub.payload.get("school_id")).all()
        ]
    pending = (
        db.query(Submission)
        .filter(Submission.kind == sub.kind, Submission.status == "PENDING", Submission.id != sub.id)
        .all()
    )
    candidates += [
        ("submission", p.id, p.payload.get("name", ""), p.payload.get("website"), p.payload.get("city", ""))
        for p in pending
    ]

    results = []
    for kind, cid, cname, csite, ccity in candidates:
        ratio = similarity(name, cname)
        same_site = bool(site) and site == domain(csite)
        if ratio >= DUPLICATE_THRESHOLD or same_site:
            reason = "Same website" if same_site else f"Similar name ({round(ratio * 100)}%)"
            results.append({"kind": kind, "id": cid, "name": cname, "city": ccity, "reason": reason,
                            "similarity": round(max(ratio, 1.0 if same_site else 0), 2)})
    results.sort(key=lambda r: -r["similarity"])
    return results


def apply_submission(db: Session, sub: Submission) -> int:
    """Create the catalog entry for an approved submission. Returns the new entity id."""
    p = sub.payload
    if sub.kind == "school":
        lat, lng = p.get("lat"), p.get("lng")
        if lat is None or lng is None:
            lat, lng = CITY_COORDS.get(p.get("city", "").strip().lower(), CITY_COORDS["rennes"])
        entity = School(
            name=p["name"], city=p.get("city", ""), country=p.get("country", ""), lat=lat, lng=lng,
            website=p.get("website") or "", description=p.get("description", ""),
            school_type=p.get("school_type") or "university", fields=p.get("fields") or [], emoji="🏫",
        )
    elif sub.kind == "company":
        entity = Company(
            name=p["name"], city=p.get("city", ""), country=p.get("country", ""),
            website=p.get("website") or "", sector=p.get("sector") or "", description=p.get("description", ""),
        )
    else:
        if not p.get("school_id") or db.get(School, p["school_id"]) is None:
            raise ValueError("Programme submission must reference an existing school.")
        entity = Programme(
            school_id=p["school_id"], name=p["name"], level=p.get("level") or "Other",
            field=(p.get("fields") or [""])[0], description=p.get("description", ""),
        )
    db.add(entity)
    db.flush()
    return entity.id
