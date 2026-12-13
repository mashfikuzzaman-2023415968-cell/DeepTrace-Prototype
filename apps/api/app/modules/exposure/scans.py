"""Discovery orchestration (spec 5 stage 4, 28.3-28.5): scan record → policy per source → adapters → matching →
idempotent persistence → counters → parent state. One source failing never erases another's results.

Execution: a worker thread of this process (the repository has no job queue; spec 28.15 says not to add Redis/Celery
for show). The scan row is written BEFORE the API answers, and a restart marks unfinished scans FAILED (db.init), so
nothing ever claims to be running when it is not.
"""
import json
import logging
import sqlite3
import threading
import time
from pathlib import Path

from app.core.db import connect

from . import adapters, config, domain, matching, sources
from .policy import evaluate_source_access
from .util import event, new_id, now

log = logging.getLogger("deeptrace.exposure")

SCAN_MOVES = {
    "QUEUED": {"POLICY_CHECK", "CANCEL_REQUESTED", "FAILED"},
    "POLICY_CHECK": {"RUNNING", "FAILED", "CANCEL_REQUESTED", "COMPLETED"},
    "RUNNING": {"COMPLETED", "PARTIALLY_COMPLETED", "FAILED", "CANCEL_REQUESTED"},
    "CANCEL_REQUESTED": {"CANCELLED"},
}
ACTIVE = ("QUEUED", "POLICY_CHECK", "RUNNING", "CANCEL_REQUESTED")
SCANNABLE = ("fixture_collection", "simulated_platform", "web_crawler", "submitted_url", "meta_graph", "telegram_public")
BLOCK_LIMIT = 3  # consecutive 403/429 results before a source is suspended for human review


class Busy(Exception):
    """A scan for this case is already running (spec 28.3: no uncontrolled duplicate jobs)."""

    def __init__(self, scan_id: str):
        super().__init__(scan_id)
        self.scan_id = scan_id


def move(conn: sqlite3.Connection, scan_id: str, new: str, **cols) -> None:
    """The only way a scan changes state; an invalid move raises (it is a bug, never silently ignored)."""
    cur = conn.execute("SELECT status FROM exp_scan WHERE id=?", (scan_id,)).fetchone()["status"]
    if new not in SCAN_MOVES.get(cur, set()):
        raise domain.Conflict(f"scan {cur} → {new}")
    sets = ", ".join(f"{k}=?" for k in ("status", *cols))
    conn.execute(f"UPDATE exp_scan SET {sets} WHERE id=?", (new, *cols.values(), scan_id))


def create(conn: sqlite3.Connection, db_path: Path, case: dict, source_ids: list[str], mode: str, requested_by: str,
           start: bool = True) -> dict:
    """Creates the scan and one row per selected source in one transaction, then starts the worker."""
    running = conn.execute(f"SELECT id FROM exp_scan WHERE case_id=? AND status IN ({','.join('?' * len(ACTIVE))})",
                           (case["id"], *ACTIVE)).fetchone()
    if running:
        raise Busy(running["id"])
    ids = list(dict.fromkeys(source_ids))[:20]
    scan_id = new_id("scan")
    t = now()
    decisions = {s: evaluate_source_access(conn, case, s, "monitor" if mode == "monitoring" else "discover") for s in ids}
    allowed = [s for s in ids if decisions[s]["allowed"]]
    denied = [{"source_id": s, "reason": decisions[s]["denial_reason"]} for s in ids if not decisions[s]["allowed"]]
    conn.execute("BEGIN")
    try:
        conn.execute(
            "INSERT INTO exp_scan (id, case_id, status, scan_mode, requested_by, created_at, sources_requested, sources_allowed,"
            " sources_denied, policy_snapshot, algorithm_version, threshold_version) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
            (scan_id, case["id"], "QUEUED", mode, requested_by, t, json.dumps(ids), json.dumps(allowed), json.dumps(denied),
             json.dumps({s: {k: decisions[s][k] for k in ("decision_id", "allowed", "denial_reason", "permitted_matching_methods",
                                                           "policy_version", "authorization_record_id")} for s in ids}),
             config.ALGORITHM_VERSION, config.THRESHOLD_VERSION))
        for s in ids:
            src = sources.load(conn, s)
            d = decisions[s]
            conn.execute(
                "INSERT INTO exp_scan_source (id, scan_id, case_id, source_id, policy_decision_id, adapter_id, adapter_version,"
                " status, failure_code, completed_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
                (new_id("ss"), scan_id, case["id"], s, d["decision_id"], src["adapter"] if src else "none",
                 adapters.get(src["adapter"]).version if src else "-", "PENDING" if d["allowed"] else "POLICY_DENIED",
                 None if d["allowed"] else d["denial_reason"], None if d["allowed"] else t))
        event(conn, case["id"], "scan_requested", scan_id=scan_id, at=t, sources=len(ids), allowed=len(allowed), mode=mode)
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    if start:
        threading.Thread(target=run, args=(db_path, scan_id), name=f"exposure-{scan_id}", daemon=True).start()
    return summary(conn, scan_id)


def cancel(conn: sqlite3.Connection, scan_id: str) -> None:
    st = conn.execute("SELECT status FROM exp_scan WHERE id=?", (scan_id,)).fetchone()["status"]
    if st in ("QUEUED", "POLICY_CHECK", "RUNNING"):
        move(conn, scan_id, "CANCEL_REQUESTED")
    elif st != "CANCEL_REQUESTED":
        raise domain.Conflict(f"scan is {st}")


def run(db_path: Path, scan_id: str) -> None:
    """The worker. Never raises: every failure is written to the scan rows as a safe code."""
    conn = connect(db_path)
    try:
        _run(conn, scan_id)
    except Exception:  # noqa: BLE001
        log.exception("scan %s failed", scan_id)  # the stack trace stays in the server log, never in the API
        try:
            st = conn.execute("SELECT status FROM exp_scan WHERE id=?", (scan_id,)).fetchone()["status"]
            if st not in ("COMPLETED", "PARTIALLY_COMPLETED", "FAILED", "CANCELLED"):
                conn.execute("UPDATE exp_scan SET status='FAILED', error_summary='ADAPTER_ERROR', completed_at=? WHERE id=?", (now(), scan_id))
        except Exception:  # noqa: BLE001
            pass
    finally:
        conn.close()


def _cancelled(conn, scan_id: str) -> bool:
    return conn.execute("SELECT status FROM exp_scan WHERE id=?", (scan_id,)).fetchone()["status"] == "CANCEL_REQUESTED"


def _run(conn: sqlite3.Connection, scan_id: str) -> None:
    scan = dict(conn.execute("SELECT * FROM exp_scan WHERE id=?", (scan_id,)).fetchone())
    case = dict(conn.execute("SELECT * FROM exp_case WHERE id=?", (scan["case_id"],)).fetchone())
    if _cancelled(conn, scan_id):
        move(conn, scan_id, "CANCELLED", completed_at=now())
        return
    move(conn, scan_id, "POLICY_CHECK", started_at=now())
    event(conn, case["id"], "scan_started", scan_id=scan_id)
    ref = domain.reference(conn, case["id"])
    state = domain.demo_state(conn)
    rows = [dict(r) for r in conn.execute("SELECT * FROM exp_scan_source WHERE scan_id=? AND status='PENDING'", (scan_id,)).fetchall()]
    policy = json.loads(scan["policy_snapshot"])
    if not rows:
        move(conn, scan_id, "COMPLETED", completed_at=now())
        _finish(conn, case, scan_id)
        return
    move(conn, scan_id, "RUNNING")
    outcomes = []
    for ss in rows:
        if _cancelled(conn, scan_id):
            conn.execute("UPDATE exp_scan_source SET status='CANCELLED', completed_at=? WHERE id=?", (now(), ss["id"]))
            outcomes.append("CANCELLED")
            continue
        outcomes.append(_run_source(conn, case, scan_id, ss, policy[ss["source_id"]], ref, state))
    domain.link_forwards(conn, case["id"])
    if _cancelled(conn, scan_id):
        move(conn, scan_id, "CANCELLED", completed_at=now())
    elif all(o == "COMPLETED" for o in outcomes):
        move(conn, scan_id, "COMPLETED", completed_at=now())
    elif any(o in ("COMPLETED", "PARTIAL") for o in outcomes):
        move(conn, scan_id, "PARTIALLY_COMPLETED", completed_at=now())
    else:
        move(conn, scan_id, "FAILED", completed_at=now(), error_summary="No selected source could be checked")
    _finish(conn, case, scan_id)


def _finish(conn, case: dict, scan_id: str) -> None:
    agg = conn.execute("SELECT SUM(items_inspected) i, SUM(exact_matches) e, SUM(phash_candidates) p, SUM(embedding_candidates) m,"
                       " SUM(items_skipped) s FROM exp_scan_source WHERE scan_id=?", (scan_id,)).fetchone()
    conn.execute("UPDATE exp_scan SET items_examined=?, exact_match_count=?, phash_candidate_count=?, embedding_candidate_count=?,"
                 " skipped_count=? WHERE id=?", (agg["i"] or 0, agg["e"] or 0, agg["p"] or 0, agg["m"] or 0, agg["s"] or 0, scan_id))
    st = conn.execute("SELECT status FROM exp_scan WHERE id=?", (scan_id,)).fetchone()["status"]
    event(conn, case["id"], "scan_completed", scan_id=scan_id, status=st, items_examined=agg["i"] or 0)
    mon = conn.execute("SELECT 1 FROM exp_scan WHERE id=? AND scan_mode='monitoring'", (scan_id,)).fetchone()
    if mon:
        conn.execute("UPDATE exp_monitoring SET last_run_at=?, last_failure=? WHERE case_id=?",
                     (now(), None if st in ("COMPLETED", "PARTIALLY_COMPLETED") else st, case["id"]))


def _run_source(conn, case: dict, scan_id: str, ss: dict, decision: dict, ref: dict, state: dict) -> str:
    src = sources.load(conn, ss["source_id"])
    adapter = adapters.get(src["adapter"])
    t0 = time.perf_counter()
    counts = {"items_enumerated": 0, "items_inspected": 0, "images_inspected": 0, "exact_matches": 0, "phash_candidates": 0,
              "embedding_candidates": 0, "duplicates_suppressed": 0, "items_skipped": 0}
    skipped: dict[str, int] = {}
    blocks = 0

    def save(phase: str | None = None, **extra) -> None:
        cols = {**counts, "skipped_reasons": json.dumps(skipped), **({"phase": phase} if phase else {}), **extra}
        conn.execute(f"UPDATE exp_scan_source SET {', '.join(f'{k}=?' for k in cols)} WHERE id=?", (*cols.values(), ss["id"]))

    def note(kind: str, data: dict) -> None:
        nonlocal blocks
        if kind == "skip":
            skipped[data["reason"]] = skipped.get(data["reason"], 0) + 1
            counts["items_skipped"] += 1
        elif kind == "block":
            blocks += 1

    conn.execute("UPDATE exp_scan_source SET status='RUNNING', phase='scanning', started_at=? WHERE id=?", (now(), ss["id"]))
    event(conn, case["id"], "source_scan_started", scan_id=scan_id, source=src["id"])
    submitted = []
    if src["adapter"] == "submitted_url":
        submitted = [dict(r) for r in conn.execute("SELECT * FROM exp_occurrence WHERE case_id=? AND source_id='submitted-urls'",
                                                   (case["id"],)).fetchall()]
    ctx = adapters.Ctx(src, decision, state, note, lambda: _cancelled(conn, scan_id), submitted)
    methods = decision["permitted_matching_methods"]
    status, code, msg = "COMPLETED", None, None
    try:
        for item in adapter.discover(ctx):
            counts["items_enumerated"] += 1
            # Telegram-derived content never reaches the embedding model, whatever the source row says (spec 3 B4).
            m_methods = [m for m in methods if not (m == "embedding" and item.platform == "telegram")]
            best = None
            if item.precomputed is not None:
                counts["items_inspected"] += 1
                best = _compare_precomputed(item.precomputed, ref, m_methods)
            elif item.images is not None and item.access_status == "ACCESSIBLE":
                counts["items_inspected"] += 1
                save("matching")
                for data in item.images():
                    counts["images_inspected"] += 1
                    try:
                        m = matching.compare(data, ref, m_methods)
                    except matching.BadImage as e:
                        note("skip", {"reason": str(e)})
                        continue
                    finally:
                        del data  # the picture's bytes are dropped here; only words and numbers continue
                    if best is None or _rank(m) < _rank(best):
                        best = m
                    if best.category == "exact":
                        break
            else:
                counts["items_inspected"] += 1
            save("saving candidates")
            oid, created = domain.record_observation(conn, case, src, item, best, scan_id, src["access_mode"])
            if oid and not created:
                counts["duplicates_suppressed"] += 1
            if created and best:
                counts[{"exact": "exact_matches", "phash": "phash_candidates", "embedding": "embedding_candidates"}[best.category]] += 1
            save("scanning")
        if blocks:
            _blocked(conn, src, blocks)
    except adapters.FetchError as e:
        status, code = ("PARTIAL" if counts["items_inspected"] else "FAILED"), e.code
        msg = {"RATE_LIMITED": "The source limited requests; DeepTrace stopped and will wait before checking again.",
               "SOURCE_DISABLED": "This source is not enabled.", "TOKEN_EXPIRED": "The authorised connection needs to be renewed."}.get(e.code, "This source could not be checked.")
        if e.code in ("RATE_LIMITED", "ACCESS_RESTRICTED"):
            _blocked(conn, src, 1)
    except Exception:  # noqa: BLE001
        log.exception("source %s failed in scan %s", src["id"], scan_id)
        status, code, msg = ("PARTIAL" if counts["items_inspected"] else "FAILED"), "ADAPTER_ERROR", "This source could not be checked."
    if status == "COMPLETED" and _cancelled(conn, scan_id):
        status = "CANCELLED"
    save("done", status=status, failure_code=code, failure_message=msg, completed_at=now())
    if status == "COMPLETED":
        conn.execute("UPDATE exp_source SET consecutive_blocks=0 WHERE id=?", (src["id"],))
    log.info("exposure scan=%s source=%s status=%s items=%s images=%s ms=%d", scan_id, src["id"], status,
             counts["items_inspected"], counts["images_inspected"], (time.perf_counter() - t0) * 1000)
    event(conn, case["id"], "source_scan_completed", scan_id=scan_id, source=src["id"], status=status, failure_code=code)
    return status


def _blocked(conn, src: dict, n: int) -> None:
    total = src["consecutive_blocks"] + n
    conn.execute("UPDATE exp_source SET consecutive_blocks=? WHERE id=?", (total, src["id"]))
    if total >= BLOCK_LIMIT:
        sources.suspend(conn, src["id"], f"{total} blocked or rate-limited responses; human review required")


def _rank(m: matching.Match) -> int:
    return {"exact": 0, "phash": 1, "embedding": 2, "none": 3}[m.category]


def _compare_precomputed(fp: dict, ref: dict, methods: list[str]) -> matching.Match:
    from app.core.demo_hashes import hamming
    if "sha256" in methods and fp.get("sha256") and fp["sha256"] == ref.get("sha256"):
        return matching.Match("exact", True, 0, None, None, "Same SHA-256 as the case picture (fixture record).", 0)
    d = hamming(fp["phash"], ref["phash"]) if "phash" in methods and ref.get("phash") else None
    if d is not None and d <= config.HAMMING_LIKELY:
        return matching.Match("phash", False, d, None, None, f"Perceptual fingerprint differs in {d} of 64 bits (threshold {config.HAMMING_LIKELY}).", 0)
    if "embedding" in methods and fp.get("embedding") and ref.get("embedding"):
        s = round(matching._cos(fp["embedding"], ref["embedding"]), 3)
        if s >= config.EDIT_COSINE:
            return matching.Match("embedding", False, d, s, config.EMBEDDING_MODEL, f"Visual embedding similarity {s} (threshold {config.EDIT_COSINE}). Not a probability.", 0)
    return matching.Match("none", False, d, None, None, "No method matched.", 0)


def summary(conn, scan_id: str) -> dict:
    s = dict(conn.execute("SELECT * FROM exp_scan WHERE id=?", (scan_id,)).fetchone())
    rows = [dict(r) for r in conn.execute("SELECT ss.*, src.name, src.simulated, src.platform FROM exp_scan_source ss"
                                          " JOIN exp_source src ON src.id=ss.source_id WHERE ss.scan_id=? ORDER BY ss.rowid", (scan_id,))]
    for r in rows:
        r["skipped_reasons"] = json.loads(r["skipped_reasons"] or "{}")
        r["simulated"] = bool(r["simulated"])
    for k in ("sources_requested", "sources_allowed", "sources_denied"):
        s[k] = json.loads(s[k])
    s.pop("policy_snapshot", None)
    s["sources"] = rows
    s["progress_url"] = f"/api/exposure/scans/{scan_id}"
    return s
