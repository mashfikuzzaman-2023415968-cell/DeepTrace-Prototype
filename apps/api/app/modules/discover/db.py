"""Tables of `discover`: none. Searches answer from the committed collection and store no query (CP-14)."""
import sqlite3


def init(conn: sqlite3.Connection) -> None:
    """Creates nothing, on purpose: no searched fingerprint or pasted link is kept."""
