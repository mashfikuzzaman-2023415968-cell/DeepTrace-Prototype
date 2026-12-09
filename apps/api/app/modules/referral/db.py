"""Tables of `referral`. Called once at start-up; uses CREATE TABLE IF NOT EXISTS."""
import sqlite3


def init(conn: sqlite3.Connection) -> None:
    """Creates `referral_handover`: one row per hand-over, holding only the summary text (never a blob or pixels).

    Withdrawing deletes the row (no soft delete), so a withdrawn hand-over leaves nothing behind on the server.
    """
    conn.execute(
        "CREATE TABLE IF NOT EXISTS referral_handover ("
        " id TEXT PRIMARY KEY, token TEXT NOT NULL UNIQUE, case_code TEXT NOT NULL, recipient TEXT NOT NULL,"
        " summary TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL,"
        " status TEXT NOT NULL DEFAULT 'waiting', ack_at TEXT, ack_by TEXT, ack_note TEXT, reason TEXT)"
    )
