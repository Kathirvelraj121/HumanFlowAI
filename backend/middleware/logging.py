"""Structured request logging with request IDs and timing."""
from __future__ import annotations

import logging
import logging.handlers
import time
import uuid

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from config import get_settings

logger = logging.getLogger("humanwrite.request")


def configure_logging() -> None:
    settings = get_settings()
    fmt = logging.Formatter(
        "%(asctime)s | %(levelname)-7s | %(name)s | %(message)s", datefmt="%Y-%m-%d %H:%M:%S"
    )
    root = logging.getLogger()
    root.setLevel(settings.log_level.upper())
    if not any(getattr(h, "_humanwrite", False) for h in root.handlers):
        console = logging.StreamHandler()
        console.setFormatter(fmt)
        console._humanwrite = True  # type: ignore[attr-defined]
        file_handler = logging.handlers.RotatingFileHandler(
            settings.logs_dir / "humanwrite.log", maxBytes=5_000_000, backupCount=5, encoding="utf-8"
        )
        file_handler.setFormatter(fmt)
        file_handler._humanwrite = True  # type: ignore[attr-defined]
        root.addHandler(console)
        root.addHandler(file_handler)
    for noisy in ("httpx", "urllib3", "transformers", "filelock"):
        logging.getLogger(noisy).setLevel(logging.WARNING)


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        request_id = request.headers.get("x-request-id") or uuid.uuid4().hex[:12]
        request.state.request_id = request_id
        start = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception:
            elapsed = (time.perf_counter() - start) * 1000
            logger.exception("%s %s → 500 (%.0fms) id=%s", request.method, request.url.path, elapsed, request_id)
            raise
        elapsed = (time.perf_counter() - start) * 1000
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Response-Time"] = f"{elapsed:.0f}ms"
        level = logging.WARNING if response.status_code >= 400 else logging.INFO
        logger.log(level, "%s %s → %s (%.0fms) id=%s", request.method, request.url.path, response.status_code, elapsed, request_id)
        return response
