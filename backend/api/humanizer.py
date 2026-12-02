from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import HumanizeRequest, WritingToolResponse
from services import ollama_writing

router = APIRouter(tags=["Writing tools"])


@router.post("/humanize", response_model=WritingToolResponse)
def humanize(req: HumanizeRequest, db: Session = Depends(get_db)):
    return ollama_writing.humanize(req, db)
