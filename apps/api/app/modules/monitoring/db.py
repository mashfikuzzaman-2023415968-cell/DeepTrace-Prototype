"""Tables of `monitoring`. Called once at start-up; use CREATE TABLE IF NOT EXISTS."""
import sqlite3


def init(conn: sqlite3.Connection) -> None:
    """Creates this module's tables. None yet."""
