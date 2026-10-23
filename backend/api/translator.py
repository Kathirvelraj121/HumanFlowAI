from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import Language, TranslateRequest, TranslateResponse
from services import translator_service

router = APIRouter(prefix="/translate", tags=["Translator"])


@router.get("/languages", response_model=list[Language], summary="Curated NLLB-200 language list")
def languages():
    return translator_service.languages()


@router.post("", response_model=TranslateResponse, summary="Translate between 200 languages (NLLB-200)")
def translate(req: TranslateRequest, db: Session = Depends(get_db)):
    return translator_service.translate(req, db)
