"""Small shared helpers: UTC time strings, ids, events and consent records."""
import json
import sqlite3
import uuid
from datetime import datetime, timezone


def now() -> str:
    """UTC, milliseconds, 'Z': the shape of JavaScript's toISOString()."""
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def parse(ts: str | None) -> datetime | None:
    if not ts:
        return None
    try:
        d = datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:16]}"


def event(conn: sqlite3.Connection, case_id: str, event_type: str, *, occurrence_id: str | None = None,
          scan_id: str | None = None, at: str | None = None, **meta) -> str:
    """Appends one timeline/audit event. Metadata holds ids and words only: never picture bytes, page bodies or keys."""
    eid = new_id("ev")
    t = at or now()
    conn.execute("INSERT INTO exp_event (id, case_id, occurrence_id, scan_id, event_type, event_timestamp, event_metadata, created_at)"
                 " VALUES (?,?,?,?,?,?,?,?)", (eid, case_id, occurrence_id, scan_id, event_type, t, json.dumps(meta), now()))
    return eid


def consent(conn: sqlite3.Connection, case_id: str, purpose: str, categories: list[str], recipient: str, version: str) -> str:
    cid = new_id("cons")
    conn.execute("INSERT INTO exp_consent (id, case_id, purpose, data_categories, recipient, disclosure_version, granted_at)"
                 " VALUES (?,?,?,?,?,?,?)", (cid, case_id, purpose, json.dumps(categories), recipient, version, now()))
    return cid
