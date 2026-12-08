"""Tables of `receipts`. Called once at start-up; use CREATE TABLE IF NOT EXISTS."""
import sqlite3


def init(conn: sqlite3.Connection) -> None:
    """Creates nothing. A receipt is checked by its signature (router.py), so the server stores no hash."""
