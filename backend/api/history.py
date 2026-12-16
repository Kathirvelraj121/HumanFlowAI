import math

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from database import crud
from database.connection import get_db
from database.schema import DocumentOut, DocumentUpdate, Paginated
from middleware.exception import NotFoundError
from utils.constants import TOOL_LABELS

router = APIRouter(prefix="/history", tags=["History"])


def summary(doc) -> dict:
    preview = (doc.output_text or doc.input_text or "").strip().replace("\n", " ")
    return {"id": doc.id, "tool": doc.tool, "title": doc.title, "preview": preview[:180],
            "word_count": doc.word_count, "is_favorite": doc.is_favorite, "created_at": doc.created_at}


@router.get("", response_model=Paginated, summary="List saved documents")
def list_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    tool: str | None = Query(None, description=f"One of: {', '.join(TOOL_LABELS)}"),
    search: str | None = Query(None, max_length=200),
    favorites: bool = False,
    db: Session = Depends(get_db),
):
    rows, total = crud.list_documents(db, page=page, page_size=page_size, tool=tool, search=search, favorites=favorites)
    return {"items": [summary(d) for d in rows], "total": total, "page": page, "page_size": page_size,
            "pages": max(1, math.ceil(total / page_size))}


def _get(db: Session, doc_id: str):
    doc = crud.get_document(db, doc_id)
    if doc is None:
        raise NotFoundError("Document not found.")
    return doc


@router.get("/{doc_id}", response_model=DocumentOut)
def get_document(doc_id: str, db: Session = Depends(get_db)):
    return _get(db, doc_id)


@router.patch("/{doc_id}", response_model=DocumentOut)
def update_document(doc_id: str, body: DocumentUpdate, db: Session = Depends(get_db)):
    return crud.update_document(db, _get(db, doc_id), **body.model_dump())


@router.delete("/{doc_id}", status_code=204)
def delete_document(doc_id: str, db: Session = Depends(get_db)):
    crud.delete_document(db, _get(db, doc_id))
    return Response(status_code=204)


@router.delete("", summary="Delete all history")
def clear_history(db: Session = Depends(get_db)):
    return {"deleted": crud.clear_documents(db)}
