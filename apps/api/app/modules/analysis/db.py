"""Tables of `analysis`: none. The AI check keeps nothing, so there is nothing to store (CP-14, T-AI-NOSTORE)."""
import sqlite3


def init(conn: sqlite3.Connection) -> None:
    """Creates nothing, on purpose."""
