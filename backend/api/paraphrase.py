from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import ParaphraseRequest, ParaphraseResponse
from services import paraphrase_service

router = APIRouter(prefix="/paraphrase", tags=["Paraphraser"])


@router.post("", response_model=ParaphraseResponse, summary="Paraphrase text in one of six modes")
def paraphrase(req: ParaphraseRequest, db: Session = Depends(get_db)):
    return paraphrase_service.paraphrase(req, db)
