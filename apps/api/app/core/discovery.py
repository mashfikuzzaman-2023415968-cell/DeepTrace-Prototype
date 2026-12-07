"""Auto-discovery of API modules (spec 3.2 #1): adding a module folder edits no shared file."""
import importlib
import pkgutil
import sqlite3
from types import ModuleType

from fastapi import FastAPI

import app.modules as modules_pkg


def api_modules() -> list[str]:
    """Every package under app/modules, e.g. ['monitoring', 'receipts', ...], sorted for a stable order."""
    return sorted(m.name for m in pkgutil.iter_modules(modules_pkg.__path__) if m.ispkg)


def _load(name: str, part: str) -> ModuleType:
    return importlib.import_module(f"app.modules.{name}.{part}")


def mount_routers(app: FastAPI) -> None:
    """Mounts each module's `router` at /api/<module id>."""
    for name in api_modules():
        app.include_router(_load(name, "router").router, prefix=f"/api/{name}", tags=[name])


def init_module_tables(conn: sqlite3.Connection) -> None:
    """Calls each module's `db.init(conn)` so it creates its own tables at start-up."""
    for name in api_modules():
        _load(name, "db").init(conn)
