"""DeepTrace API: JSON only, hashes and metadata only, never pixels (spec 4.5, proposal 14.1).

`npm run dev:api` runs `app.main:app`; tests call `create_app()` for a fresh app on a temporary database.
"""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .core.audit import AuditLog
from .core.contracts import Health
from .core.db import connect, init_core
from .core.discovery import init_module_tables, mount_routers
from .core.guard import BodyGuard
from .core.settings import Settings, load_settings


def create_app(settings: Settings | None = None) -> FastAPI:
    """Builds the app: tables at start-up, guard and audit middleware, /api/health, module routers, optional web."""
    settings = settings or load_settings()

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        settings.db_path.parent.mkdir(parents=True, exist_ok=True)
        conn = connect(settings.db_path)
        try:
            init_core(conn)
            init_module_tables(conn)
            conn.commit()
        finally:
            conn.close()
        yield

    app = FastAPI(title="DeepTrace API", version=settings.version, lifespan=lifespan)
    app.state.settings = settings

    # Middleware runs outermost-last-added: CORS -> audit -> guard -> routes. The audit sits outside the guard
    # so a refused upload (415/413) is still recorded.
    app.add_middleware(BodyGuard)
    app.add_middleware(AuditLog, db_path=settings.db_path)
    app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"], allow_methods=["*"],
                       allow_headers=["content-type", "x-deeptrace-consent"])

    @app.get("/api/health", response_model=Health)
    def health() -> Health:
        """Liveness check for the demo laptop and the dev proxy."""
        return Health(ok=True, version=settings.version)

    mount_routers(app)

    if settings.serve_web:
        _serve_web(app, settings.web_dist)
    return app


def _serve_web(app: FastAPI, dist: Path) -> None:
    """`npm run demo`: serves the built web app with an SPA fallback, so one process works offline on :8000."""
    root = dist.resolve()

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str) -> FileResponse:
        if path == "api" or path.startswith("api/"):
            raise HTTPException(404)  # an unknown API path is a 404, never the web page
        file = (root / path).resolve()
        if path and file.is_file() and file.is_relative_to(root):  # no "../" escape from dist
            return FileResponse(file)
        index = root / "index.html"
        if not index.is_file():
            raise HTTPException(404, "web app not built: run npm run demo")
        return FileResponse(index)


app = create_app()
