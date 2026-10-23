from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.schema import HumanizeRequest, HumanizeResponse
from services import humanizer_service

router = APIRouter(prefix="/humanize", tags=["Humanizer"])


@router.post("", response_model=HumanizeResponse, summary="Rewrite text so it reads naturally")
def humanize(req: HumanizeRequest, db: Session = Depends(get_db)):
    return humanizer_service.humanize(req, db)
