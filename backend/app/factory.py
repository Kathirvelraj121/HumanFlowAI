"""Builds the FastAPI application: middleware, routers, lifespan and error handlers."""
from __future__ import annotations

import logging
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from ai_models import registry
from api import api_router
from config import get_settings
from database.connection import init_db
from middleware.exception import register_exception_handlers
from middleware.logging import RequestLoggingMiddleware, configure_logging
from middleware.validation import BodySizeLimitMiddleware, RateLimitMiddleware, SecurityHeadersMiddleware

logger = logging.getLogger("humanwrite")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    init_db()
    logger.info("%s v%s starting (%s, models=%s, db=%s)", settings.app_name, settings.app_version,
                settings.environment, settings.model_mode, "sqlite" if settings.is_sqlite else "postgres")
    if settings.model_mode == "full" and settings.preload_models:
        # Load in the background so the server accepts traffic (and /health) immediately.
        threading.Thread(target=registry.preload, name="model-preload", daemon=True).start()
    yield
    logger.info("Shutting down")


def create_app() -> FastAPI:
    configure_logging()
    settings = get_settings()
    app = FastAPI(
        title=f"{settings.app_name} API",
        version=settings.app_version,
        description="Humanize, paraphrase, grammar-check, detect, summarize, translate and cite.",
        docs_url=f"{settings.api_prefix}/docs",
        redoc_url=f"{settings.api_prefix}/redoc",
        openapi_url=f"{settings.api_prefix}/openapi.json",
        lifespan=lifespan,
    )
    # Starlette runs middleware in reverse order of registration: logging is outermost.
    app.add_middleware(RateLimitMiddleware, limit=120 if settings.environment == "development" else 60,
                       prefix=settings.api_prefix)
    app.add_middleware(BodySizeLimitMiddleware)
    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(GZipMiddleware, minimum_size=1024)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID", "X-Response-Time", "Content-Disposition"],
    )
    app.add_middleware(RequestLoggingMiddleware)
    register_exception_handlers(app)
    app.include_router(api_router, prefix=settings.api_prefix)

    @app.get("/", include_in_schema=False)
    def root():
        return {"name": settings.app_name, "version": settings.app_version, "docs": f"{settings.api_prefix}/docs"}

    @app.get("/health", include_in_schema=False)
    def health_alias():
        from api.health import health as get_health
        return get_health()

    @app.get("/docs", include_in_schema=False)
    def docs_redirect():
        from starlette.responses import RedirectResponse
        return RedirectResponse(url=f"{settings.api_prefix}/docs")

    return app

