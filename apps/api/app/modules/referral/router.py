"""Routes of `referral` (p3-sara, spec 4.5; FR-8.3, 8.4, 10.2; proposal 10.5, 10.6), mounted at /api/referral.

A survivor hands a case **summary** to a fictional partner. The server keeps only that summary as JSON text: hashes,
links, labels and rule ids, never a picture (the core guard refuses anything that is not JSON; this module also
refuses a data URL hidden in a text field). Each hand-over has two random values from `secrets.token_urlsafe`: the
`id` the survivor polls and withdraws with, and the `token` in the partner's link. Withdrawing deletes the row.

Prototype limit, recorded in docs/work/p3-sara/decisions.md: there is no partner login, so the partner inbox lists
every hand-over. A pilot needs verified partner accounts (proposal 14.4) before any real case is sent.
"""
import json
import re
import secrets
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Request, Response

from app.core.contracts import Ack, AckRequest, HandoverCreate, HandoverCreated, HandoverStatus, OutcomeRow, Strict
from app.core.db import connect
from app.core.outcomes import INSTITUTIONS

router = APIRouter()

MAX_BY = 40  # "first name or role only": a short label, not a full identity
MAX_NOTE = 500
_DATA_URL = re.compile(r"data:\s*[\w.+-]+/[\w.+-]+\s*[;,]", re.IGNORECASE)  # data:image/png;base64, and the like
_WEEK = re.compile(r"^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$")  # ISO week, as in the seeded rows ("2026-W49")


class NotUsableRequest(Strict):
    """POST /partner/handovers/{id}/not-usable (proposal 10.6): the partner says why the pack cannot be used."""
    reason: Literal["missing_information", "unreadable", "wrong_office", "other"]


class NotUsable(Strict):
    """The answer to "Pack not usable"."""
    status: Literal["not_usable"]


def _now() -> datetime:
    """The server clock (UTC). A function so tests can move time forward."""
    return datetime.now(timezone.utc)


def _iso(t: datetime) -> str:
    """The same shape as the client's `new Date().toISOString()`: milliseconds and a Z."""
    return t.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.") + f"{t.microsecond // 1000:03d}Z"


def _expired(row: sqlite3.Row) -> bool:
    return _now() >= datetime.fromisoformat(row["expires_at"].replace("Z", "+00:00"))


def _strings(value: Any):
    """Every string inside a JSON value, so a data URL cannot hide in any field."""
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for v in value.values():
            yield from _strings(v)
    elif isinstance(value, list):
        for v in value:
            yield from _strings(v)


def _is_web_url(url: str | None) -> bool:
    return url is None or re.match(r"^https?://", url, re.IGNORECASE) is not None


def _check_summary(body: HandoverCreate) -> None:
    """Module rules on top of the core model: no data URL anywhere, and links are web links only (422)."""
    summary = body.summary.model_dump()
    if any(_DATA_URL.search(s) for s in _strings(summary)):
        raise HTTPException(422, "A summary carries text, never a picture")
    links = [e.context.url for e in body.summary.evidence] + [r.postUrl for r in body.summary.registry]
    if not all(_is_web_url(u) for u in links):
        raise HTTPException(422, "Links must be web links")
    if body.caseCode != body.summary.caseCode:
        raise HTTPException(422, "Case code does not match the summary")


def _ack(row: sqlite3.Row) -> Ack | None:
    return Ack(at=row["ack_at"], by=row["ack_by"], note=row["ack_note"]) if row["ack_at"] else None


@contextmanager
def _db(request: Request) -> Iterator[sqlite3.Connection]:
    """A connection opened, committed and closed inside the endpoint itself, never in a yield-dependency.

    Why not core `get_db`: under load FastAPI can run a sync yield-dependency and the sync endpoint on different
    threads, and sqlite3 refuses a connection from a second thread (ProgrammingError, a 500, with two tabs polling).
    And a commit left for the dependency's teardown keeps a lock while core's audit middleware writes from the event
    loop: that write waits up to SQLite's 5 s busy timeout and stalls every request. Here no lock outlives the endpoint.
    """
    conn = connect(request.app.state.settings.db_path)
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def _row(conn: sqlite3.Connection, column: Literal["id", "token"], value: str) -> sqlite3.Row:
    """The hand-over, or 404 if there is none (never made, or withdrawn), or 410 once it has expired."""
    row = conn.execute(f"SELECT * FROM referral_handover WHERE {column} = ?", (value,)).fetchone()
    if row is None:
        raise HTTPException(404, "No such hand-over")
    if _expired(row):
        raise HTTPException(410, "This hand-over has expired")
    return row


@router.post("/handovers", status_code=201, response_model=HandoverCreated)
def create(body: HandoverCreate, request: Request) -> HandoverCreated:
    """Stores the summary text and returns the one-time, expiring link values."""
    with _db(request) as conn:
        _check_summary(body)
        now = _now()
        created = HandoverCreated(id=secrets.token_urlsafe(24), token=secrets.token_urlsafe(24),
                                  expiresAt=_iso(now + timedelta(hours=body.expiresInHours)))
        conn.execute(
            "INSERT INTO referral_handover (id, token, case_code, recipient, summary, created_at, expires_at)"
            " VALUES (?, ?, ?, ?, ?, ?, ?)",
            (created.id, created.token, body.caseCode, body.recipient, body.summary.model_dump_json(), _iso(now),
             created.expiresAt),
        )
        return created


@router.get("/handovers/{handover_id}", response_model=HandoverStatus, response_model_exclude_none=True)
def status(handover_id: str, request: Request) -> HandoverStatus:
    """What the survivor's phone polls: waiting, acknowledged (with the ack) or not_usable."""
    with _db(request) as conn:
        row = _row(conn, "id", handover_id)
        return HandoverStatus(status=row["status"], ack=_ack(row))


@router.delete("/handovers/{handover_id}", status_code=204)
def withdraw(handover_id: str, request: Request) -> Response:
    """Withdraws consent: the row is deleted, not hidden. Works after expiry too, so nothing is left behind."""
    with _db(request) as conn:
        if conn.execute("DELETE FROM referral_handover WHERE id = ?", (handover_id,)).rowcount == 0:
            raise HTTPException(404, "No such hand-over")
        return Response(status_code=204)


@router.get("/partner/inbox")
def inbox(request: Request) -> list[dict[str, str]]:
    """The partner's list, newest first: code, recipient, received, expires and status. No summary body here."""
    with _db(request) as conn:
        rows = conn.execute("SELECT * FROM referral_handover ORDER BY created_at DESC").fetchall()
        return [{"id": r["id"], "token": r["token"], "caseCode": r["case_code"], "recipient": r["recipient"],
                 "createdAt": r["created_at"], "expiresAt": r["expires_at"],
                 "status": "expired" if _expired(r) else r["status"]} for r in rows]


@router.get("/partner/handovers/by-token/{token}")
def by_token(token: str, request: Request) -> dict[str, Any]:
    """One hand-over with its summary, for the partner's link."""
    with _db(request) as conn:
        row = _row(conn, "token", token)
        ack = _ack(row)
        return {"id": row["id"], "caseCode": row["case_code"], "recipient": row["recipient"],
                "summary": json.loads(row["summary"]), "createdAt": row["created_at"], "expiresAt": row["expires_at"],
                "status": row["status"], **({"ack": ack.model_dump()} if ack else {})}


@router.post("/partner/handovers/{handover_id}/ack")
def acknowledge(handover_id: str, body: AckRequest, request: Request) -> dict[str, Ack]:
    """The partner's acknowledgement (simulated in the prototype). Only one; a second is 409."""
    with _db(request) as conn:
        by, note = body.by.strip(), body.note.strip()
        if not by or len(by) > MAX_BY or len(note) > MAX_NOTE:
            raise HTTPException(422, f"`by` is 1 to {MAX_BY} characters, `note` at most {MAX_NOTE}")
        row = _row(conn, "id", handover_id)
        if row["status"] != "waiting":
            raise HTTPException(409, "This hand-over has already been answered")
        ack = Ack(at=_iso(_now()), by=by, note=note)
        if not conn.execute("UPDATE referral_handover SET status = 'acknowledged', ack_at = ?, ack_by = ?, ack_note = ?"
                            " WHERE id = ? AND status = 'waiting'", (ack.at, ack.by, ack.note, handover_id)).rowcount:
            raise HTTPException(409, "This hand-over has already been answered")  # another answer won the race
        return {"ack": ack}


@router.post("/partner/handovers/{handover_id}/not-usable", response_model=NotUsable)
def not_usable(handover_id: str, body: NotUsableRequest, request: Request) -> NotUsable:
    """"Pack not usable" with a reason, instead of an acknowledgement. Only while waiting; otherwise 409."""
    with _db(request) as conn:
        row = _row(conn, "id", handover_id)
        if row["status"] != "waiting":
            raise HTTPException(409, "This hand-over has already been answered")
        if not conn.execute("UPDATE referral_handover SET status = 'not_usable', reason = ?"
                            " WHERE id = ? AND status = 'waiting'", (body.reason, handover_id)).rowcount:
            raise HTTPException(409, "This hand-over has already been answered")
        return NotUsable(status="not_usable")


@router.post("/outcomes", status_code=201, response_model=OutcomeRow)
def record_outcome(body: OutcomeRow, request: Request) -> OutcomeRow:
    """Adds one content-free row to the core `outcome` table (FR-10.2): case type, outcome, institution, week."""
    with _db(request) as conn:
        if body.institution not in INSTITUTIONS or not _WEEK.match(body.week):
            raise HTTPException(422, "Unknown institution or week")
        conn.execute("INSERT INTO outcome (case_type, outcome, institution, week) VALUES (?, ?, ?, ?)",
                     (body.caseType, body.outcome, body.institution, body.week))
        return body
