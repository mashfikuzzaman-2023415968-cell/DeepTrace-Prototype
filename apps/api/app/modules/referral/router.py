"""Routes of `referral` (p3-sara, spec 4.5; FR-8.3, 8.4, 10.2; proposal 10.5, 10.6), mounted at /api/referral.

A survivor hands a case **summary** to a fictional partner. The server keeps only that summary as JSON text: hashes,
links, labels and rule ids, never a picture (the core guard refuses anything that is not JSON; this module also
refuses a data URL hidden in a text field). Each hand-over has two random values from `secrets.token_urlsafe`: the
`id` the survivor polls and withdraws with, and the `token` in the partner's link. Withdrawing deletes the row.

Partner routes need the partner access key in the `X-Partner-Key` header (CP-13). Partner actions use the link token,
never the survivor's id, so a partner cannot withdraw or poll in the survivor's place (closes D-P5). Prototype limit:
one shared key per deployment; a pilot needs verified accounts per partner (proposal 14.4).
"""
import json
import re
import hmac
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Response

from app.core.contracts import Ack, AckRequest, HandoverCreate, HandoverCreated, HandoverStatus, OutcomeRow, Strict
from app.core.db import get_db
from app.core.outcomes import INSTITUTIONS
from app.core.settings import load_settings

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


def _conn(conn: sqlite3.Connection = Depends(get_db)) -> sqlite3.Connection:
    """Core `get_db` (safe under concurrent requests since CP-6), after emptying expired hand-overs.

    Every request first empties the summary and the note of hand-overs past their expiry: the case text does not stay
    on the server after the link stops working. The row itself stays, so the link still answers 410 (not 404).
    The connection is in autocommit (CP-6), so this clean-up is kept even when the endpoint then answers 404 or 410.
    """
    conn.execute("UPDATE referral_handover SET summary = '{}', ack_note = NULL"
                 " WHERE expires_at <= ? AND summary != '{}'", (_iso(_now()),))
    return conn


def _partner(x_partner_key: str = Header(default="")) -> None:
    """401 unless the request carries this deployment's partner access key (constant-time compare)."""
    if not hmac.compare_digest(x_partner_key.encode(), load_settings().partner_key.encode()):
        raise HTTPException(401, "Partner access key required")


partner = APIRouter(dependencies=[Depends(_partner)])


def _row(conn: sqlite3.Connection, column: Literal["id", "token"], value: str) -> sqlite3.Row:
    """The hand-over, or 404 if there is none (never made, or withdrawn), or 410 once it has expired."""
    row = conn.execute(f"SELECT * FROM referral_handover WHERE {column} = ?", (value,)).fetchone()
    if row is None:
        raise HTTPException(404, "No such hand-over")
    if _expired(row):
        raise HTTPException(410, "This hand-over has expired")
    return row


def _public(row: sqlite3.Row) -> dict[str, str]:
    """The fields both partner views show: case code, recipient, received and expires. Never the survivor's id."""
    return {"caseCode": row["case_code"], "recipient": row["recipient"],
            "createdAt": row["created_at"], "expiresAt": row["expires_at"]}


def _answer(conn: sqlite3.Connection, token: str, assignments: str, values: tuple) -> None:
    """Records the partner's single answer (ack or not usable): 404 or 410 first, then 409 unless still waiting.

    The UPDATE only touches a row still `waiting`, so two answers at once cannot both win.
    """
    _row(conn, "token", token)
    changed = conn.execute(f"UPDATE referral_handover SET {assignments} WHERE token = ? AND status = 'waiting'",
                           (*values, token)).rowcount
    if not changed:
        raise HTTPException(409, "This hand-over has already been answered")


@router.post("/handovers", status_code=201, response_model=HandoverCreated)
def create(body: HandoverCreate, conn: sqlite3.Connection = Depends(_conn)) -> HandoverCreated:
    """Stores the summary text and returns the one-time, expiring link values."""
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
def status(handover_id: str, conn: sqlite3.Connection = Depends(_conn)) -> HandoverStatus:
    """What the survivor's phone polls: waiting, acknowledged (with the ack) or not_usable."""
    row = _row(conn, "id", handover_id)
    return HandoverStatus(status=row["status"], ack=_ack(row))


@router.delete("/handovers/{handover_id}", status_code=204)
def withdraw(handover_id: str, conn: sqlite3.Connection = Depends(_conn)) -> Response:
    """Withdraws consent: the row is deleted, not hidden. Works after expiry too, so nothing is left behind."""
    if conn.execute("DELETE FROM referral_handover WHERE id = ?", (handover_id,)).rowcount == 0:
        raise HTTPException(404, "No such hand-over")
    return Response(status_code=204)


@partner.post("/partner/login", status_code=204)
def login() -> Response:
    """Checks the partner access key (the dependency does the work); 204 when it is right."""
    return Response(status_code=204)


@partner.get("/partner/inbox")
def inbox(conn: sqlite3.Connection = Depends(_conn)) -> list[dict[str, str]]:
    """The partner's list, newest first: code, recipient, received, expires and status. No summary body here."""
    rows = conn.execute("SELECT token, case_code, recipient, created_at, expires_at, status"
                        " FROM referral_handover ORDER BY created_at DESC").fetchall()
    return [{**_public(r), "token": r["token"], "status": "expired" if _expired(r) else r["status"]} for r in rows]


@partner.get("/partner/handovers/by-token/{token}")
def by_token(token: str, conn: sqlite3.Connection = Depends(_conn)) -> dict[str, Any]:
    """One hand-over with its summary, for the partner's link."""
    row = _row(conn, "token", token)
    ack = _ack(row)
    return {**_public(row), "summary": json.loads(row["summary"]), "status": row["status"],
            **({"ack": ack.model_dump()} if ack else {})}


@partner.post("/partner/handovers/by-token/{token}/ack")
def acknowledge(token: str, body: AckRequest, conn: sqlite3.Connection = Depends(_conn)) -> dict[str, Ack]:
    """The partner's acknowledgement (simulated in the prototype). Only one answer; a second is 409."""
    by, note = body.by.strip(), body.note.strip()
    if not by or len(by) > MAX_BY or len(note) > MAX_NOTE:
        raise HTTPException(422, f"`by` is 1 to {MAX_BY} characters, `note` at most {MAX_NOTE}")
    ack = Ack(at=_iso(_now()), by=by, note=note)
    _answer(conn, token, "status = 'acknowledged', ack_at = ?, ack_by = ?, ack_note = ?", (ack.at, ack.by, ack.note))
    return {"ack": ack}


@partner.post("/partner/handovers/by-token/{token}/not-usable", response_model=NotUsable)
def not_usable(token: str, body: NotUsableRequest, conn: sqlite3.Connection = Depends(_conn)) -> NotUsable:
    """"Pack not usable" with a reason, instead of an acknowledgement. Only one answer; a second is 409.

    The reason is kept for the pilot's review of why packs fail (proposal 10.6); the frozen status contract has no
    field to show it to the survivor.
    """
    _answer(conn, token, "status = 'not_usable', reason = ?", (body.reason,))
    return NotUsable(status="not_usable")


@router.post("/outcomes", status_code=201, response_model=OutcomeRow)
def record_outcome(body: OutcomeRow, conn: sqlite3.Connection = Depends(_conn)) -> OutcomeRow:
    """Adds one content-free row to the core `outcome` table (FR-10.2): case type, outcome, institution, week."""
    if body.institution not in INSTITUTIONS or not _WEEK.match(body.week):
        raise HTTPException(422, "Unknown institution or week")
    conn.execute("INSERT INTO outcome (case_type, outcome, institution, week) VALUES (?, ?, ?, ?)",
                 (body.caseType, body.outcome, body.institution, body.week))
    return body


router.include_router(partner)
