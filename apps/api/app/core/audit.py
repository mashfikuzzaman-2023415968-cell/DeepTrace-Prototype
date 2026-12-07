"""Audit log without case content (FR-11.2): method, path template, status and time. Nothing else.

No body, no query string, no client IP, no headers. The path is the route *template* (`/api/x/{id}`), never
the raw path, because a raw path can carry a hand-over token or a case id.
"""
from datetime import datetime, timezone
from pathlib import Path

from .db import connect


class AuditLog:
    """ASGI middleware that appends one row per `/api` request after the response status is known."""

    def __init__(self, app, db_path: Path):
        self.app = app
        self.db_path = db_path

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or not scope["path"].startswith("/api/"):
            return await self.app(scope, receive, send)  # static web files are not audited

        status = 500  # if the app crashes before answering, that is what the client gets

        async def capture(message):
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
            await send(message)

        try:
            await self.app(scope, receive, capture)
        finally:
            route = scope.get("route")  # set by the router on a match; absent for 404s and guard rejections
            template = getattr(route, "path", None) or "unmatched"
            conn = connect(self.db_path)
            try:
                conn.execute(
                    "INSERT INTO audit (at, method, path_template, status) VALUES (?, ?, ?, ?)",
                    (datetime.now(timezone.utc).isoformat(timespec="milliseconds"), scope["method"], template, status),
                )
                conn.commit()
            finally:
                conn.close()
