from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database import crud
from database.connection import get_db
from database.models import Document
from database.schema import AppSettings, ProfileIn, ProfileOut, TestCloudRequest, TestCloudResponse
from services import cloud_service

router = APIRouter(tags=["Settings & Profile"])


@router.get("/settings", response_model=AppSettings)
def get_settings(db: Session = Depends(get_db)):
    return crud.get_settings(db)


@router.put("/settings", response_model=AppSettings)
def put_settings(body: AppSettings, db: Session = Depends(get_db)):
    return crud.save_settings(db, body)


@router.post("/settings/test-cloud", response_model=TestCloudResponse)
def test_cloud_connection(body: TestCloudRequest):
    ok, latency_ms, message = cloud_service.test_connection(body.provider, body.api_key, body.model)
    return TestCloudResponse(ok=ok, latency_ms=latency_ms, message=message)


def _profile_out(db: Session, profile) -> dict:
    data = {c: getattr(profile, c) for c in ("name", "email", "role", "bio", "avatar_color", "words_goal", "created_at")}
    data["words_this_month"] = crud.words_since(db, 30)
    data["documents_total"] = db.scalar(select(func.count(Document.id))) or 0
    return data


@router.get("/profile", response_model=ProfileOut)
def get_profile(db: Session = Depends(get_db)):
    return _profile_out(db, crud.get_or_create_profile(db))


@router.put("/profile", response_model=ProfileOut)
def put_profile(body: ProfileIn, db: Session = Depends(get_db)):
    return _profile_out(db, crud.update_profile(db, **body.model_dump()))
