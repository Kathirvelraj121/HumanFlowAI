from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import ParaphraseRequest, WritingToolResponse
from services import ollama_writing

router = APIRouter(tags=["Writing tools"])


@router.post("/paraphrase", response_model=WritingToolResponse)
def paraphrase(req: ParaphraseRequest, db: Session = Depends(get_db)):
    return ollama_writing.paraphrase(req, db)
