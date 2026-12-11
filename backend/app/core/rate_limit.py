import time
from collections import defaultdict, deque
from collections.abc import Awaitable, Callable

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response


class RateLimiter:
    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        hits = self._hits[key]
        cutoff = now - self.window_seconds
        while hits and hits[0] <= cutoff:
            hits.popleft()
        if len(hits) >= self.max_requests:
            return False
        hits.append(now)
        return True


def is_rate_limited_path(path: str, method: str) -> bool:
    if method != "POST":
        return False
    if path in ("/api/auth/login", "/api/auth/register"):
        return True
    if path.startswith("/api/events/") and path.endswith("/book"):
        return True
    return path.startswith("/api/bookings/") and path.endswith("/cancel")


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(
        self,
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        limiter = getattr(request.app.state, "rate_limiter", None)
        if limiter is not None and is_rate_limited_path(request.url.path, request.method):
            client_host = request.client.host if request.client else "unknown"
            if not limiter.allow(client_host):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many requests, please try again later"},
                )
        return await call_next(request)
