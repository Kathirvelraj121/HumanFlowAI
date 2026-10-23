"""Data-access functions. Routers and services never build queries directly."""
from __future__ import annotations

import math
from collections import defaultdict
from datetime import timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from database.models import Document, Profile, Setting
from database.schema import AppSettings
from utils.constants import TOOL_LABELS
from utils.helpers import make_title, utcnow, word_count


# ── Documents ──────────────────────────────────────────────────────────────
def create_document(
    db: Session,
    *,
    tool: str,
    input_text: str,
    output_text: str,
    options: dict | None = None,
    result_meta: dict | None = None,
    engine: str = "model",
    duration_ms: int = 0,
    title: str | None = None,
) -> Document:
    doc = Document(
        tool=tool,
        title=title or make_title(input_text),
        input_text=input_text,
        output_text=output_text,
        options=options or {},
        result_meta=result_meta or {},
        word_count=word_count(input_text),
        engine=engine,
        duration_ms=duration_ms,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


def get_document(db: Session, doc_id: str) -> Document | None:
    return db.get(Document, doc_id)


def list_documents(
    db: Session,
    *,
    page: int = 1,
    page_size: int = 20,
    tool: str | None = None,
    search: str | None = None,
    favorites: bool = False,
) -> tuple[list[Document], int]:
    stmt = select(Document)
    if tool:
        stmt = stmt.where(Document.tool == tool)
    if favorites:
        stmt = stmt.where(Document.is_favorite.is_(True))
    if search:
        like = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(Document.title.ilike(like), Document.input_text.ilike(like), Document.output_text.ilike(like))
        )
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(
        stmt.order_by(Document.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()
    return list(rows), total


def update_document(db: Session, doc: Document, **fields) -> Document:
    for key, value in fields.items():
        if value is not None:
            setattr(doc, key, value)
    db.commit()
    db.refresh(doc)
    return doc


def delete_document(db: Session, doc: Document) -> None:
    db.delete(doc)
    db.commit()


def clear_documents(db: Session) -> int:
    n = db.query(Document).delete()
    db.commit()
    return n


def recent_documents(db: Session, limit: int = 6) -> list[Document]:
    return list(db.scalars(select(Document).order_by(Document.created_at.desc()).limit(limit)).all())


# ── Dashboard aggregates ───────────────────────────────────────────────────
# Rough manual-editing time a tool replaces, in minutes per 100 words.
_MINUTES_SAVED_PER_100_WORDS = {
    "humanizer": 6, "paraphraser": 5, "grammar": 3, "detector": 1,
    "summarizer": 4, "translator": 8, "citation": 3,
}


def dashboard_stats(db: Session, days: int = 14) -> dict:
    now = utcnow()
    week_ago = now - timedelta(days=7)
    start = (now - timedelta(days=days - 1)).replace(hour=0, minute=0, second=0, microsecond=0)

    total_documents = db.scalar(select(func.count(Document.id))) or 0
    total_words = db.scalar(select(func.coalesce(func.sum(Document.word_count), 0))) or 0
    favorites = db.scalar(select(func.count(Document.id)).where(Document.is_favorite.is_(True))) or 0

    week_rows = db.execute(
        select(func.count(Document.id), func.coalesce(func.sum(Document.word_count), 0)).where(
            Document.created_at >= week_ago
        )
    ).one()

    by_tool_rows = db.execute(
        select(Document.tool, func.count(Document.id), func.coalesce(func.sum(Document.word_count), 0)).group_by(
            Document.tool
        )
    ).all()
    by_tool = {t: (c, w) for t, c, w in by_tool_rows}
    time_saved = sum(
        math.ceil(w / 100 * _MINUTES_SAVED_PER_100_WORDS.get(t, 2)) for t, (_, w) in by_tool.items()
    )

    # Daily activity (bucketed in Python so it works on SQLite and Postgres alike).
    daily_map: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for created_at, wc in db.execute(
        select(Document.created_at, Document.word_count).where(Document.created_at >= start)
    ).all():
        key = created_at.date().isoformat()
        daily_map[key][0] += 1
        daily_map[key][1] += wc
    daily = []
    for i in range(days):
        d = (start + timedelta(days=i)).date().isoformat()
        c, w = daily_map.get(d, [0, 0])
        daily.append({"date": d, "count": c, "words": w})

    # Streak: consecutive days (ending today or yesterday) with activity.
    active_days = {
        r[0].date() for r in db.execute(select(Document.created_at).where(Document.created_at >= now - timedelta(days=365)))
    }
    streak, cursor = 0, now.date()
    if cursor not in active_days:
        cursor -= timedelta(days=1)
    while cursor in active_days:
        streak += 1
        cursor -= timedelta(days=1)

    # Average human score from humanizer / detector runs.
    scores = []
    for tool, meta in db.execute(
        select(Document.tool, Document.result_meta).where(Document.tool.in_(["humanizer", "detector"])).limit(500)
    ).all():
        if tool == "humanizer" and meta.get("human_score_after") is not None:
            scores.append(meta["human_score_after"])
        elif tool == "detector" and meta.get("human_probability") is not None:
            scores.append(meta["human_probability"])

    return {
        "total_documents": total_documents,
        "total_words": int(total_words),
        "words_this_week": int(week_rows[1]),
        "documents_this_week": int(week_rows[0]),
        "favorites": favorites,
        "avg_human_score": round(sum(scores) / len(scores), 3) if scores else None,
        "time_saved_minutes": int(time_saved),
        "streak_days": streak,
        "by_tool": [
            {"tool": t, "label": TOOL_LABELS.get(t, t.title()), "count": by_tool.get(t, (0, 0))[0], "words": int(by_tool.get(t, (0, 0))[1])}
            for t in TOOL_LABELS
        ],
        "daily": daily,
    }


def words_since(db: Session, days: int) -> int:
    since = utcnow() - timedelta(days=days)
    return int(db.scalar(select(func.coalesce(func.sum(Document.word_count), 0)).where(Document.created_at >= since)) or 0)


# ── Settings ───────────────────────────────────────────────────────────────
def get_settings(db: Session) -> AppSettings:
    stored = {s.key: s.value for s in db.scalars(select(Setting)).all()}
    return AppSettings(**{k: v for k, v in stored.items() if k in AppSettings.model_fields})


def save_settings(db: Session, settings: AppSettings) -> AppSettings:
    for key, value in settings.model_dump().items():
        row = db.get(Setting, key)
        if row:
            row.value = value
        else:
            db.add(Setting(key=key, value=value))
    db.commit()
    return settings


# ── Profile ────────────────────────────────────────────────────────────────
def get_or_create_profile(db: Session) -> Profile:
    profile = db.get(Profile, 1)
    if profile is None:
        profile = Profile(id=1)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def update_profile(db: Session, **fields) -> Profile:
    profile = get_or_create_profile(db)
    for k, v in fields.items():
        setattr(profile, k, v)
    db.commit()
    db.refresh(profile)
    return profile
