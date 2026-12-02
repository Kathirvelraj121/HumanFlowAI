"""History persistence shared by services."""
from __future__ import annotations

from sqlalchemy.orm import Session

from database import crud


def persist(
    db: Session | None,
    *,
    save: bool,
    tool: str,
    input_text: str,
    output_text: str,
    options: dict,
    meta: dict,
    engine: str,
    duration_ms: int,
    title: str | None = None,
) -> str | None:
    """Store a run in history when the request asks for it and auto-save is on."""
    if db is None or not save or not crud.get_settings(db).auto_save_history:
        return None
    doc = crud.create_document(
        db, tool=tool, input_text=input_text, output_text=output_text, options=options,
        result_meta=meta, engine=engine, duration_ms=duration_ms, title=title,
    )
    return doc.id
