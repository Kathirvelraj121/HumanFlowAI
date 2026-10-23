from fastapi import APIRouter
from sqlalchemy import text

from ai_models import registry
from ai_models.base import resolve_device
from config import get_settings
from database.connection import engine
from database.schema import HealthResponse, ModelStatus

router = APIRouter(tags=["System"])


@router.get("/health", response_model=HealthResponse, summary="Service, database and model status")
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
        "version": s.app_version, "environment": s.environment, "model_mode": s.model_mode,
        "database": db_status, "device": resolve_device() if s.model_mode == "full" else "n/a",
        "models": registry.status(),
    }


@router.get("/models", response_model=list[ModelStatus], summary="Per-model load status")
def models():
    return registry.status()


@router.post("/models/{key}/reload", response_model=ModelStatus, summary="Retry loading a model that failed")
def reload(key: str):
    from middleware.exception import NotFoundError

    if key not in registry.specs:
        raise NotFoundError(f"Unknown model '{key}'.")
    registry.reset(key)
    try:
        registry.get(key)
    except Exception:  # noqa: BLE001 - status reports the error
        pass
    return next(m for m in registry.status() if m["key"] == key)
