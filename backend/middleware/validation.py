"""Request guards: body-size limit, security headers and a simple per-IP rate limiter."""
from __future__ import annotations

import time
from collections import defaultdict, deque

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from config import get_settings


def _error(status: int, code: str, message: str, request: Request) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content={"error": {"code": code, "message": message, "details": None,
                           "request_id": getattr(request.state, "request_id", None)}},
    )


class BodySizeLimitMiddleware(BaseHTTPMiddleware):
    """Reject requests whose declared Content-Length exceeds the configured limit."""

    def __init__(self, app, max_bytes: int | None = None):
        super().__init__(app)
        self.max_bytes = max_bytes or get_settings().max_request_mb * 1024 * 1024

    async def dispatch(self, request: Request, call_next) -> Response:
        length = request.headers.get("content-length")
        if length and length.isdigit() and int(length) > self.max_bytes:
            return _error(413, "payload_too_large",
                          f"Request body exceeds {self.max_bytes // (1024 * 1024)} MB", request)
        return await call_next(request)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Sliding-window limiter for AI endpoints (in-memory; use Redis behind multiple workers)."""

    def __init__(self, app, limit: int = 60, window_seconds: int = 60, prefix: str = "/api/"):
        super().__init__(app)
        self.limit = limit
        self.window = window_seconds
        self.prefix = prefix
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    async def dispatch(self, request: Request, call_next) -> Response:
        if request.method != "POST" or not request.url.path.startswith(self.prefix):
            return await call_next(request)
        key = request.client.host if request.client else "anon"
        now = time.monotonic()
        hits = self._hits[key]
        while hits and now - hits[0] > self.window:
            hits.popleft()
        if len(hits) >= self.limit:
            retry = int(self.window - (now - hits[0])) + 1
            resp = _error(429, "rate_limited", f"Too many requests. Try again in {retry}s.", request)
            resp.headers["Retry-After"] = str(retry)
            return resp
        hits.append(now)
        return await call_next(request)
