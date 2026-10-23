from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import DetectResponse, TextInput
from services import detector_service

router = APIRouter(prefix="/detect", tags=["AI Detector"])


@router.post("", response_model=DetectResponse, summary="Estimate how likely text is AI-generated")
def detect(req: TextInput, db: Session = Depends(get_db)):
    return detector_service.detect(req, db)
