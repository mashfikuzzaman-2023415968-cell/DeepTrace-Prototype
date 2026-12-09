"""SQLite helper: stdlib sqlite3, no ORM, no migrations (spec 3.1). Each module creates its own tables."""
import sqlite3
from collections.abc import Iterator
from pathlib import Path

from fastapi import Request

from .outcomes import init_outcomes


def connect(path: Path) -> sqlite3.Connection:
    """A fresh connection with dict-like rows, one per request.

    CP-6 (reported by p3-sara, D-P8), three settings for concurrent requests:
    - `check_same_thread=False`: FastAPI may open it (the `get_db` yield dependency) on one worker thread and run the
      endpoint on another; it is still never used by two requests at once.
    - `isolation_level=None` (autocommit): each statement commits at once, so no write lock is held while FastAPI
      runs dependency clean-ups one at a time (its exit limiter); before, two requests could wait on each other until
      the busy timeout. Work that must be atomic over several statements opens its own `BEGIN` ... `COMMIT`.
    - WAL: readers keep reading while one request writes.
    """
    conn = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_core(conn: sqlite3.Connection) -> None:
    """Core tables: `audit` (and `outcome`, see outcomes.py). `audit` holds no body, no query value and no IP by design (FR-11.2)."""
    conn.execute(
        "CREATE TABLE IF NOT EXISTS audit ("
        " id INTEGER PRIMARY KEY, at TEXT NOT NULL, method TEXT NOT NULL,"
        " path_template TEXT NOT NULL, status INTEGER NOT NULL)"
    )
    init_outcomes(conn)  # the fictional outcome rows, so the stats module has data from day one


def get_db(request: Request) -> Iterator[sqlite3.Connection]:
    """FastAPI dependency for module routers: `conn = Depends(get_db)`. Commits on success, always closes."""
    conn = connect(request.app.state.settings.db_path)
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()
