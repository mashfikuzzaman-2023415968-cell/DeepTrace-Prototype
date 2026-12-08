"""Tables of `telegram`. Called once at start-up; use CREATE TABLE IF NOT EXISTS."""
import sqlite3


def init(conn: sqlite3.Connection) -> None:
    """Creates nothing. Lookups answer from fixtures and store neither links nor hashes (router.py)."""
