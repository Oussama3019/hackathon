"""Turn ORM objects into JSON-ready dicts.

Public profile serializers deliberately never include email, password hash or role
details beyond what the UI needs (plan §8: do not expose private fields).
"""
from .models import (
    Answer,
    Company,
    EducationRecord,
    Experience,
    Profile,
    Programme,
    Question,
    Resource,
    School,
)


def school_brief(s: School) -> dict:
    return {
        "id": s.id,
        "name": s.name,
        "short_name": s.short_name or s.name,
        "city": s.city,
        "country": s.country,
        "emoji": s.emoji,
    }


def school_full(s: School) -> dict:
    return {
        **school_brief(s),
        "lat": s.lat,
        "lng": s.lng,
        "website": s.website,
        "description": s.description,
        "school_type": s.school_type,
        "fields": s.fields or [],
        "levels": sorted({p.level for p in s.programmes}),
        "programme_count": len(s.programmes),
    }


def programme(p: Programme) -> dict:
    return {"id": p.id, "school_id": p.school_id, "name": p.name, "level": p.level,
            "field": p.field, "description": p.description}


def company(c: Company) -> dict:
    return {"id": c.id, "name": c.name, "city": c.city, "country": c.country,
            "website": c.website, "sector": c.sector, "description": c.description}


def education(e: EducationRecord) -> dict:
    return {
        "id": e.id,
        "status": e.status,
        "programme": e.programme,
        "start_year": e.start_year,
        "end_year": e.end_year,
        "attendance_verified": e.attendance_verified,
        "school": school_brief(e.school),
    }


def experience(x: Experience) -> dict:
    return {"id": x.id, "title": x.title, "kind": x.kind, "field": x.field, "year": x.year,
            "description": x.description, "company": company(x.company)}


def profile_card(p: Profile) -> dict:
    current = next((e for e in p.education if e.status == "CURRENT"), None)
    return {
        "id": p.id,
        "full_name": p.full_name,
        "headline": p.headline,
        "avatar_emoji": p.avatar_emoji,
        "avatar_color": p.avatar_color,
        "city_current": p.city_current,
        "origin_country": p.origin_country,
        "current_school": school_brief(current.school) if current else None,
        "role": p.role,
    }


def profile_full(p: Profile, include_private: bool = False) -> dict:
    data = {
        **profile_card(p),
        "bio": p.bio,
        "city_destination": p.city_destination,
        "languages": p.languages or [],
        "is_international": p.is_international,
        "needs_visa": p.needs_visa,
        "study_year": p.study_year,
        "housing_status": p.housing_status,
        "arrival_stage": p.arrival_stage,
        "internship_status": p.internship_status,
        "education": [education(e) for e in p.education],
        "experiences": [experience(x) for x in p.experiences],
        "tags": [
            {"slug": t.tag.slug, "label": t.tag.label, "kind": t.tag.kind, "intent": t.intent}
            for t in p.tags
        ],
    }
    if include_private:
        data["email"] = p.email
    return data


def resource_brief(r: Resource) -> dict:
    return {
        "id": r.id,
        "slug": r.slug,
        "kind": r.kind,
        "title": r.title,
        "summary": r.summary,
        "emoji": r.emoji,
        "country": r.country,
        "city": r.city,
        "category": r.category,
        "last_verified": r.last_verified.isoformat() if r.last_verified else None,
    }


def resource_full(r: Resource) -> dict:
    return {**resource_brief(r), "sections": r.sections, "steps": r.steps,
            "documents": r.documents, "links": r.links}


def answer(a: Answer, viewer_id: int | None, accepted_id: int | None) -> dict:
    return {
        "id": a.id,
        "body": a.body,
        "source_url": a.source_url,
        "created_at": a.created_at.isoformat(),
        "author": profile_card(a.author),
        "votes": len(a.votes),
        "voted_by_me": viewer_id is not None and any(v.profile_id == viewer_id for v in a.votes),
        "accepted": a.id == accepted_id,
    }


def question_brief(q: Question) -> dict:
    return {
        "id": q.id,
        "title": q.title,
        "excerpt": q.body[:180] + ("…" if len(q.body) > 180 else ""),
        "category": q.category,
        "tags": q.tags or [],
        "city": q.city,
        "school": school_brief(q.school) if q.school else None,
        "author": profile_card(q.author),
        "answer_count": len(q.answers),
        "status": "SOLVED" if q.accepted_answer_id else "UNSOLVED",
        "created_at": q.created_at.isoformat(),
    }


def question_full(q: Question, viewer_id: int | None) -> dict:
    answers = sorted(
        q.answers,
        key=lambda a: (a.id != q.accepted_answer_id, -len(a.votes), a.created_at),
    )
    return {
        **question_brief(q),
        "body": q.body,
        "answers": [answer(a, viewer_id, q.accepted_answer_id) for a in answers],
        "is_mine": viewer_id == q.author_id,
    }
