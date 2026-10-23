from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import SummarizeRequest, SummarizeResponse
from services import summarizer_service

router = APIRouter(prefix="/summarize", tags=["Summarizer"])


@router.post("", response_model=SummarizeResponse, summary="Summarize text as a paragraph or bullets")
def summarize(req: SummarizeRequest, db: Session = Depends(get_db)):
    return summarizer_service.summarize(req, db)
