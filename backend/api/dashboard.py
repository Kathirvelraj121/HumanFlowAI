from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from api.history import summary
from database import crud
from database.connection import get_db
from database.schema import ActivityItem, DashboardStats, DocumentSummary
from utils.constants import TOOL_LABELS, TOOL_VERBS

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats)
def stats(days: int = Query(14, ge=7, le=90), db: Session = Depends(get_db)):
    return crud.dashboard_stats(db, days=days)


@router.get("/recent", response_model=list[DocumentSummary])
def recent(limit: int = Query(6, ge=1, le=30), db: Session = Depends(get_db)):
    return [summary(d) for d in crud.recent_documents(db, limit)]


def _describe(doc) -> str:
    meta = doc.result_meta or {}
    verb = TOOL_VERBS.get(doc.tool, "Processed")
    if doc.tool == "detector" and "ai_probability" in meta:
        return f"{verb} {doc.word_count} words, {round(meta['ai_probability'] * 100)}% AI"
    if doc.tool == "grammar" and "score" in meta:
        return f"{verb} {doc.word_count} words, score {meta['score']}"
    if doc.tool == "translator" and "target" in meta:
        return f"{verb} {doc.word_count} words to {meta['target']}"
    if doc.tool == "citation":
        return f"{verb} a source in {(doc.options or {}).get('style', 'apa').upper()}"
    if doc.tool == "humanizer" and meta.get("human_score_after") is not None:
        return f"{verb} {doc.word_count} words, {round(meta['human_score_after'] * 100)}% human"
    return f"{verb} {doc.word_count} words"


@router.get("/activity", response_model=list[ActivityItem])
def activity(limit: int = Query(10, ge=1, le=50), db: Session = Depends(get_db)):
    return [
        {"id": d.id, "tool": d.tool, "label": TOOL_LABELS.get(d.tool, d.tool), "title": d.title,
         "description": _describe(d), "created_at": d.created_at}
        for d in crud.recent_documents(db, limit)
    ]
