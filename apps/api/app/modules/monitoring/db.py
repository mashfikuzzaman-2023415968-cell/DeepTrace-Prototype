"""Tables of `monitoring`. Called once at start-up; use CREATE TABLE IF NOT EXISTS.

`monitoring_watch` is the server-side watchlist of proposal 14.3: it exists only while the survivor's opt-in
monitoring is on and is deleted when they stop. It holds pHashes, the chosen sources and the end date: no URL,
no case id, no IP, no picture.
"""
import sqlite3


def init(conn: sqlite3.Connection) -> None:
    """Creates the watchlist table."""
    conn.execute(
        "CREATE TABLE IF NOT EXISTS monitoring_watch ("
        " id TEXT PRIMARY KEY, phashes TEXT NOT NULL, sources TEXT NOT NULL,"
        " until TEXT NOT NULL, created TEXT NOT NULL)"
    )
