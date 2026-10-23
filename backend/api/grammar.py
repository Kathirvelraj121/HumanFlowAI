from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import GrammarRequest, GrammarResponse
from services import grammar_service

router = APIRouter(prefix="/grammar", tags=["Grammar"])


@router.post("", response_model=GrammarResponse, summary="Find and fix grammar, spelling and style issues")
def check(req: GrammarRequest, db: Session = Depends(get_db)):
    return grammar_service.check(req, db)
