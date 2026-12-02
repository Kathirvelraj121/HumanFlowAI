from fastapi import APIRouter
from sqlalchemy import text

from config import get_settings
from database.connection import engine
from database.schema import HealthResponse

router = APIRouter(tags=["System"])


@router.get("/health", response_model=HealthResponse, summary="Service and database status")
def health():
    s = get_settings()
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_status = "ok"
    except Exception as exc:  # noqa: BLE001
        db_status = f"error: {type(exc).__name__}"
    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "version": s.app_version, "environment": s.environment, "database": db_status,
    }
