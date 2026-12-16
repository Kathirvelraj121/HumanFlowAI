from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import SummarizeRequest, WritingToolResponse
from services import ollama_writing

router = APIRouter(tags=["Writing tools"])


@router.post("/summarize", response_model=WritingToolResponse)
def summarize(req: SummarizeRequest, db: Session = Depends(get_db)):
    return ollama_writing.summarize(req, db)
