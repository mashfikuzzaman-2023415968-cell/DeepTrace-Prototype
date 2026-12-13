"""Routes of `exposure` (UTEI), mounted at /api/exposure by core/discovery.

Authorisation: DeepTrace has no accounts. Creating an exposure case returns a random case key (256 bits) that the
survivor's phone keeps in its encrypted vault; the server stores only its SHA-256. Every case-scoped request must send
`Authorization: Bearer <case key>`. A case id is never enough: scans, candidates and occurrences are looked up through
their own case and the key is checked against THAT case (no IDOR). A wrong key and an unknown id give the same 404.
"""
import hashlib
import hmac
import json
import re
import secrets
import sqlite3
import threading
import time
from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, Response
from pydantic import BaseModel, ConfigDict, Field

from app.core.db import get_db

from . import config, demo, domain, intel, monitoring, scans, sources
from .util import event, new_id, now

router = APIRouter()
HEX64, HEX16 = re.compile(r"[0-9a-f]{64}"), re.compile(r"[0-9a-f]{16}")


class Body(BaseModel):
    model_config = ConfigDict(extra="forbid")


class CaseCreate(Body):
    sha256: str | None = Field(default=None, pattern=r"^[0-9a-f]{64}$")
    phash: str = Field(pattern=r"^[0-9a-f]{16}$")
    embedding: list[float] | None = Field(default=None, min_length=16, max_length=1024)
    minor: bool = False


class ScanCreate(Body):
    source_ids: list[str] = Field(min_length=1, max_length=20)


class Review(Body):
    reason: str | None = Field(default=None, max_length=500)


class Links(Body):
    urls: list[str] = Field(min_length=1, max_length=config.MAX_SUBMITTED_URLS)


class ReportStatus(Body):
    status: Literal["prepared", "sent", "response_received"]


class MonitorEnable(Body):
    source_ids: list[str] = Field(min_length=1, max_length=20)
    days: int = Field(ge=1, le=monitoring.MAX_DAYS)
    notification_preference: Literal["none", "in_app"] = "none"
    consent: bool


class Confirm(Body):
    confirm: str


# --- authorisation ------------------------------------------------------------------------------------------------

def _key(authorization: str | None) -> str:
    if not authorization or not authorization.startswith("Bearer ") or len(authorization) > 200:
        raise HTTPException(401, "Case key required")
    return authorization[7:].strip()


def _authorise(conn: sqlite3.Connection, case_id: str, authorization: str | None) -> dict:
    key = _key(authorization)
    row = conn.execute("SELECT * FROM exp_case WHERE id=?", (case_id,)).fetchone()
    digest = hashlib.sha256(key.encode()).hexdigest()
    if row is None or not hmac.compare_digest(row["key_hash"], digest):
        raise HTTPException(404, "Case not found")  # same answer for "no such case" and "not yours"
    return dict(row)


def _via(conn, table: str, obj_id: str, authorization: str | None) -> tuple[dict, dict]:
    row = conn.execute(f"SELECT * FROM {table} WHERE id=?", (obj_id,)).fetchone()
    if row is None:
        _key(authorization)
        raise HTTPException(404, "Not found")
    return _authorise(conn, row["case_id"], authorization), dict(row)


def _case(case_id: str, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return _authorise(conn, case_id, authorization)


_rl_lock = threading.Lock()
_rl: dict[str, list[float]] = {}


def _rate(bucket: str, per_minute: int) -> None:
    t = time.monotonic()
    with _rl_lock:
        hits = [h for h in _rl.get(bucket, []) if t - h < 60]
        if len(hits) >= per_minute:
            raise HTTPException(429, "Too many requests; wait a minute")
        _rl[bucket] = hits + [t]


def _demo_only() -> None:
    if not config.demo_mode():
        raise HTTPException(404, "Not found")


# --- cases and fingerprints ---------------------------------------------------------------------------------------

def _case_view(conn, case: dict) -> dict:
    fps = [{"algorithm": r["algorithm"], "algorithm_version": r["algorithm_version"], "threshold_version": r["threshold_version"],
            "origin": r["origin"], "created_at": r["created_at"], "status": r["status"],
            # a short prefix so a person can compare it with the sealed record; the full value never leaves the server again
            "preview": (r["fingerprint_value"][:8] + "…") if r["algorithm"] != "embedding" else f"{len(json.loads(r['fingerprint_value']))} numbers"}
           for r in conn.execute("SELECT * FROM exp_fingerprint WHERE case_id=? ORDER BY algorithm", (case["id"],))]
    return {"id": case["id"], "code": case["code"], "demo": bool(case["demo"]), "minor": bool(case["minor"]),
            "created_at": case["created_at"], "fingerprints": fps, "storage": "Case-scoped protected values on the DeepTrace server; "
            "no picture is stored. Deleting the case deletes them."}


def _store_fps(conn, case_id: str, body: CaseCreate, origin: str) -> None:
    conn.execute("UPDATE exp_fingerprint SET status='SUPERSEDED' WHERE case_id=?", (case_id,))
    for alg, val in (("sha256", body.sha256), ("phash", body.phash), ("embedding", body.embedding)):
        if val is not None:
            conn.execute("INSERT INTO exp_fingerprint (id, case_id, algorithm, fingerprint_value, algorithm_version, threshold_version,"
                         " origin, created_at) VALUES (?,?,?,?,?,?,?,?)",
                         (new_id("fp"), case_id, alg, json.dumps(val) if alg == "embedding" else val,
                          config.EMBEDDING_MODEL if alg == "embedding" else config.ALGORITHM_VERSION, config.THRESHOLD_VERSION, origin, now()))
    event(conn, case_id, "reference_fingerprint_created", algorithms=[a for a, v in (("sha256", body.sha256), ("phash", body.phash),
                                                                                      ("embedding", body.embedding)) if v is not None])


@router.post("/cases", status_code=201)
def create_case(body: CaseCreate, request: Request, conn: sqlite3.Connection = Depends(get_db)) -> dict:
    """Starts exposure tracing for a case from fingerprints the phone already made. No picture is accepted here."""
    _rate("create", 20)
    key = secrets.token_urlsafe(32)
    cid = new_id("case")
    code = "EXP-" + secrets.token_hex(3).upper()
    conn.execute("INSERT INTO exp_case (id, code, key_hash, demo, minor, created_at) VALUES (?,?,?,?,?,?)",
                 (cid, code, hashlib.sha256(key.encode()).hexdigest(), 0, int(body.minor), now()))
    _store_fps(conn, cid, body, "sealed on the survivor's phone; sent as fingerprints only")
    return {"case_id": cid, "code": code, "case_key": key}


@router.get("/cases/{case_id}")
def get_case(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return _case_view(conn, case)


@router.delete("/cases/{case_id}", status_code=204)
def delete_case(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> Response:
    """The survivor ends server-side tracing: every exposure record of this case is deleted. Her phone keeps her evidence."""
    demo.delete_case(conn, case["id"])
    return Response(status_code=204)


@router.get("/cases/{case_id}/fingerprints")
def fingerprints(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> list[dict]:
    return _case_view(conn, case)["fingerprints"]


@router.post("/cases/{case_id}/fingerprints/register")
def register_fingerprints(body: CaseCreate, case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> list[dict]:
    if body.minor and not case["minor"]:
        conn.execute("UPDATE exp_case SET minor=1 WHERE id=?", (case["id"],))
    _store_fps(conn, case["id"], body, "re-registered from the survivor's phone")
    return _case_view(conn, case)["fingerprints"]


# --- sources and coverage ------------------------------------------------------------------------------------------

@router.get("/sources")
def list_sources(conn: sqlite3.Connection = Depends(get_db)) -> list[dict]:
    """The public registry: what each source is and what it may do. No case data."""
    return [{"id": s["id"], "name": s["name"], "platform": s["platform"], "access_mode": s["access_mode"], "simulated": bool(s["simulated"]),
             "label": sources.ui_label(s), "integration_status": sources.integration_status(s), "limitation": s["limitation"]}
            for s in sources.all_sources(conn, config.demo_mode())]


@router.get("/sources/{source_id}")
def get_source(source_id: str, conn: sqlite3.Connection = Depends(get_db)) -> dict:
    s = sources.load(conn, source_id)
    if s is None or (s["demo_only"] and not config.demo_mode()):
        raise HTTPException(404, "Not found")
    return {**{k: s[k] for k in s if k not in ("consecutive_blocks",)}, "label": sources.ui_label(s),
            "integration_status": sources.integration_status(s)}


@router.get("/cases/{case_id}/coverage")
def coverage(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> list[dict]:
    return intel.coverage(conn, case)


@router.get("/cases/{case_id}/source-status")
def source_status(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> list[dict]:
    return [{k: c[k] for k in ("id", "name", "label", "scannable", "denial_reason", "last_successful_scan", "last_failed_scan")}
            for c in intel.coverage(conn, case)]


# --- discovery ---------------------------------------------------------------------------------------------------------

@router.post("/cases/{case_id}/scans", status_code=202)
def start_scan(body: ScanCreate, request: Request, case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    """Creates the scan record (and the policy decision per source) before answering; the work runs in a worker."""
    _rate(f"scan:{case['id']}", 6)
    if not domain.reference(conn, case["id"]).get("phash"):
        raise HTTPException(409, "No reference fingerprint for this case")
    try:
        return scans.create(conn, request.app.state.settings.db_path, case, body.source_ids, "manual", "case key holder")
    except scans.Busy as b:
        raise HTTPException(409, {"code": "SCAN_RUNNING", "scan_id": b.scan_id}) from None


@router.get("/cases/{case_id}/scans")
def list_scans(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db), limit: int = Query(20, ge=1, le=100)) -> list[dict]:
    return [scans.summary(conn, r["id"]) for r in conn.execute("SELECT id FROM exp_scan WHERE case_id=? ORDER BY created_at DESC LIMIT ?",
                                                               (case["id"], limit))]


@router.get("/scans/{scan_id}")
def get_scan(scan_id: str, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    _via(conn, "exp_scan", scan_id, authorization)
    return scans.summary(conn, scan_id)


@router.get("/scans/{scan_id}/sources")
def get_scan_sources(scan_id: str, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> list[dict]:
    _via(conn, "exp_scan", scan_id, authorization)
    return scans.summary(conn, scan_id)["sources"]


@router.post("/scans/{scan_id}/cancel")
def cancel_scan(scan_id: str, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    case, _ = _via(conn, "exp_scan", scan_id, authorization)
    try:
        scans.cancel(conn, scan_id)
    except domain.Conflict as e:
        raise HTTPException(409, str(e)) from None
    event(conn, case["id"], "scan_cancel_requested", scan_id=scan_id)
    return scans.summary(conn, scan_id)


@router.get("/cases/{case_id}/candidates")
def candidates(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db),
               status: str = Query("PENDING_REVIEW,UNCERTAIN"), offset: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=200)) -> dict:
    wanted = [s for s in status.split(",") if s in ("PENDING_REVIEW", "UNCERTAIN", "ACCEPTED", "REJECTED")]
    rows = [r for r in intel._occs(conn, case["id"]) if r["review_status"] in wanted]
    return {"total": len(rows), "items": [intel.occurrence_view(r) for r in rows[offset: offset + limit]]}


# --- review, occurrences ------------------------------------------------------------------------------------------------

def _review(occ_id: str, state: str, body: Review, authorization: str | None, conn) -> dict:
    case, _ = _via(conn, "exp_occurrence", occ_id, authorization)
    try:
        occ = domain.review(conn, case["id"], occ_id, state, "case key holder", body.reason)
    except domain.Conflict as e:
        raise HTTPException(409, str(e)) from None
    return intel.occurrence_view({**occ, **_names(conn, occ)})


def _names(conn, occ: dict) -> dict:
    s = conn.execute("SELECT name, platform FROM exp_source WHERE id=?", (occ["source_id"],)).fetchone()
    return {"source_name": s["name"], "platform": s["platform"]}


@router.post("/candidates/{occ_id}/accept")
def accept(occ_id: str, body: Review, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return _review(occ_id, "ACCEPTED", body, authorization, conn)


@router.post("/candidates/{occ_id}/reject")
def reject(occ_id: str, body: Review, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return _review(occ_id, "REJECTED", body, authorization, conn)


@router.post("/candidates/{occ_id}/mark-uncertain")
def uncertain(occ_id: str, body: Review, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return _review(occ_id, "UNCERTAIN", body, authorization, conn)


@router.get("/occurrences/{occ_id}")
def get_occurrence(occ_id: str, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    case, occ = _via(conn, "exp_occurrence", occ_id, authorization)
    acc = [dict(r) for r in conn.execute("SELECT id, first_observed_at FROM exp_occurrence WHERE case_id=? AND review_status='ACCEPTED'", (case["id"],))]
    first, tie = domain.earliest(acc)
    src = sources.load(conn, occ["source_id"])
    q = lambda sql: [dict(r) for r in conn.execute(sql, (case["id"], occ_id))]  # noqa: E731
    events = q("SELECT event_type, event_timestamp, scan_id, event_metadata FROM exp_event WHERE case_id=? AND occurrence_id=? ORDER BY event_timestamp")
    for e in events:
        e["event_metadata"] = json.loads(e["event_metadata"])
    return {**intel.occurrence_view({**occ, **_names(conn, occ)}, first, tie),
            "source": {"id": src["id"], "name": src["name"], "label": sources.ui_label(src), "access_mode": src["access_mode"],
                       "authorization_status": src["authorization_status"], "simulated": bool(src["simulated"])},
            "status_history": q("SELECT checked_at, availability_status, http_status, platform_status, verification_method, error_code"
                                " FROM exp_status_check WHERE case_id=? AND occurrence_id=? ORDER BY checked_at"),
            "reviews": q("SELECT previous_state, new_state, reviewer, reason, at FROM exp_review WHERE case_id=? AND occurrence_id=? ORDER BY at"),
            "relationships": [dict(r) for r in conn.execute(
                "SELECT relationship_type, evidence_basis, source_attribution_reference, source_occurrence_id, target_occurrence_id, created_at"
                " FROM exp_relationship WHERE case_id=? AND (target_occurrence_id=? OR source_occurrence_id=?)", (case["id"], occ_id, occ_id))],
            "events": events}


@router.post("/occurrences/{occ_id}/check")
def check(occ_id: str, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    case, _ = _via(conn, "exp_occurrence", occ_id, authorization)
    _rate(f"check:{case['id']}", 30)
    return domain.check_now(conn, case, occ_id)


@router.get("/occurrences/{occ_id}/status-history")
def status_history(occ_id: str, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> list[dict]:
    case, _ = _via(conn, "exp_occurrence", occ_id, authorization)
    return [dict(r) for r in conn.execute("SELECT checked_at, availability_status, http_status, platform_status, verification_method,"
                                          " error_code FROM exp_status_check WHERE case_id=? AND occurrence_id=? ORDER BY checked_at", (case["id"], occ_id))]


@router.post("/occurrences/{occ_id}/split-family")
def split(occ_id: str, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    case, _ = _via(conn, "exp_occurrence", occ_id, authorization)
    try:
        return {"family_id": domain.split_family(conn, case["id"], occ_id, "case key holder")}
    except domain.Conflict as e:
        raise HTTPException(409, str(e)) from None


@router.post("/occurrences/{occ_id}/report-status")
def report_status(occ_id: str, body: ReportStatus, authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    case, _ = _via(conn, "exp_occurrence", occ_id, authorization)
    try:
        occ = domain.set_report_status(conn, case["id"], occ_id, body.status)
    except domain.Conflict as e:
        raise HTTPException(409, str(e)) from None
    return intel.occurrence_view({**occ, **_names(conn, occ)})


@router.post("/cases/{case_id}/links")
def add_links(body: Links, case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> list[dict]:
    """The survivor's own https links (at most 30). They are opened at the next scan of 'Links you submitted'."""
    bad = [u for u in body.urls if not re.match(r"^https://[^\s/@]+(/\S*)?$", u.strip()) or len(u) > 2048]
    if bad:
        raise HTTPException(422, "Only https links are accepted")
    have = conn.execute("SELECT COUNT(*) n FROM exp_occurrence WHERE case_id=? AND source_id='submitted-urls'", (case["id"],)).fetchone()["n"]
    if have + len(set(body.urls)) > config.MAX_SUBMITTED_URLS:
        raise HTTPException(422, f"At most {config.MAX_SUBMITTED_URLS} links per case")
    return domain.add_submitted_links(conn, case, list(dict.fromkeys(body.urls)))


# --- intelligence -------------------------------------------------------------------------------------------------------

@router.get("/cases/{case_id}/overview")
def overview(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return {"case": _case_view(conn, case), "analytics": intel.analytics(conn, case["id"]), "flags": intel.flags(conn, case["id"]),
            "monitoring": monitoring.get(conn, case["id"])}


@router.get("/cases/{case_id}/graph")
def graph(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db),
          platform: str | None = None, method: str | None = None, availability: str | None = None, review: str | None = None,
          include_pending: bool = False, simulated: bool = True, family: str | None = None,
          date_from: str | None = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$"), date_to: str | None = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$")) -> dict:
    split_ = lambda v: [x for x in v.split(",") if x] if v else None  # noqa: E731
    return intel.graph(conn, case["id"], {"platform": split_(platform), "method": split_(method), "availability": split_(availability),
                                         "review": split_(review), "include_pending": include_pending, "simulated": simulated,
                                         "family": family, "date_from": date_from, "date_to": date_to})


@router.get("/cases/{case_id}/timeline")
def timeline(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db),
             limit: int = Query(100, ge=1, le=500), before: str | None = None) -> dict:
    return intel.timeline(conn, case["id"], limit, before)


@router.get("/cases/{case_id}/analytics")
def analytics(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return intel.analytics(conn, case["id"])


# --- monitoring ------------------------------------------------------------------------------------------------------

@router.get("/cases/{case_id}/monitoring")
def get_monitoring(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return monitoring.get(conn, case["id"])


@router.post("/cases/{case_id}/monitoring/enable")
def enable_monitoring(body: MonitorEnable, case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    if not body.consent:
        raise HTTPException(422, "Monitoring needs your consent")
    try:
        return monitoring.enable(conn, case, body.source_ids, body.days, body.notification_preference)
    except ValueError as e:
        raise HTTPException(422, str(e)) from None


def _mon(case: dict, action: str, conn) -> dict:
    try:
        return monitoring.set_state(conn, case["id"], action)
    except ValueError as e:
        raise HTTPException(409, str(e)) from None


@router.post("/cases/{case_id}/monitoring/pause")
def pause(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return _mon(case, "pause", conn)


@router.post("/cases/{case_id}/monitoring/resume")
def resume(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return _mon(case, "resume", conn)


@router.post("/cases/{case_id}/monitoring/stop")
def stop(case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    return _mon(case, "stop", conn)


@router.post("/cases/{case_id}/monitoring/run-now", status_code=202)
def run_now(request: Request, case: dict = Depends(_case), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    """On-demand monitoring check: the same scan pipeline, limited to the monitored sources."""
    _rate(f"scan:{case['id']}", 6)
    try:
        ids = monitoring.runnable(conn, case["id"])
        return scans.create(conn, request.app.state.settings.db_path, case, ids, "monitoring", "case key holder")
    except ValueError as e:
        raise HTTPException(409, str(e)) from None
    except scans.Busy as b:
        raise HTTPException(409, {"code": "SCAN_RUNNING", "scan_id": b.scan_id}) from None


# --- demo ------------------------------------------------------------------------------------------------------------

@router.get("/demo/status")
def demo_status(conn: sqlite3.Connection = Depends(get_db)) -> dict:
    _demo_only()
    return demo.status(conn)


@router.post("/demo/seed")
def demo_seed(conn: sqlite3.Connection = Depends(get_db)) -> dict:
    """Recreates DEMO-UTEI-001 (demo mode only). Only demo cases are touched."""
    _demo_only()
    _rate("demo", 10)
    return {**demo.seed(conn), "demo_sources": demo.DEMO_SOURCES}


@router.post("/demo/reset")
def demo_reset(body: Confirm, conn: sqlite3.Connection = Depends(get_db)) -> dict:
    _demo_only()
    if body.confirm != "RESET-DEMO":
        raise HTTPException(422, "Send confirm: RESET-DEMO")
    return {"deleted_demo_cases": demo.reset(conn)}


@router.post("/demo/publish-repost")
def demo_publish(authorization: str | None = Header(default=None), conn: sqlite3.Connection = Depends(get_db)) -> dict:
    """Demo step 17: a new synthetic copy appears on a controlled local site (a new URL)."""
    _demo_only()
    _authorise(conn, demo.CASE_ID, authorization)
    return demo.publish_repost(conn)
