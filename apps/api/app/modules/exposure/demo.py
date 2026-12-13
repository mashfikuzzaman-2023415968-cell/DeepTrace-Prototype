"""Deterministic judge demo (spec 17): case DEMO-UTEI-001 with a short recorded history, built through the same
domain functions the live scan uses. Fingerprints of the history are computed from the synthetic pictures now.

History (all fictional, all SIMULATED):
  1 Dec  scan found Telegram Alpha post 101 (exact) and Beta post 77 (compressed; Beta says "forwarded from" 101)
  2 Dec  scan found Website One /gallery/old-post.html (resized copy); source says it was published 20 Nov
  3 Dec  scan found Facebook Page One post 9003 (exact); the survivor reported it on 4 Dec
  4 Dec  the survivor added a link herself (social-sim.test): it sits behind a login wall
  5 Dec  a re-check found Beta post 77 not found
Live during the demo: the first scan finds new candidates, sees Beta 77 again (reappeared), and the re-check of the
old Website One page returns 404 ("Unavailable: removal not independently confirmed").
"""
import hashlib
import json
import secrets
import sqlite3

from . import adapters, config, domain, matching
from .images import picture
from .util import event, new_id

CODE = "DEMO-UTEI-001"
CASE_ID = "case_demo_utei_001"
DEMO_SOURCES = ["fixture-collection", "submitted-urls", "demo-tg-alpha", "demo-tg-beta", "demo-fb-page-one", "demo-image-repo",
                "demo-web-one", "local-test-two", "demo-web-three", "telegram-live", "meta-graph"]
TABLES = ("exp_fingerprint", "exp_scan_source", "exp_scan", "exp_occurrence", "exp_review", "exp_relationship", "exp_event",
          "exp_status_check", "exp_monitoring", "exp_consent", "exp_family", "exp_policy_decision")


def delete_case(conn: sqlite3.Connection, case_id: str) -> None:
    """Deletes one case and every row that belongs to it (SQLite foreign keys are off in this repository)."""
    for t in TABLES:
        conn.execute(f"DELETE FROM {t} WHERE case_id=?", (case_id,))
    conn.execute("DELETE FROM exp_case WHERE id=?", (case_id,))


def reset(conn: sqlite3.Connection) -> int:
    """Removes ONLY demo cases (exp_case.demo = 1) and the demo fixture state. Real cases are untouched."""
    ids = [r["id"] for r in conn.execute("SELECT id FROM exp_case WHERE demo=1")]
    for i in ids:
        delete_case(conn, i)
    conn.execute("DELETE FROM exp_demo_state")
    conn.execute("UPDATE exp_source SET consecutive_blocks=0, suspended_reason=NULL, authorization_status='APPROVED'"
                 " WHERE demo_only=1 AND authorization_status='SUSPENDED'")
    return len(ids)


def _hist_scan(conn, at: str, sources: list[str], found: int) -> str:
    sid = new_id("scan")
    conn.execute(
        "INSERT INTO exp_scan (id, case_id, status, scan_mode, requested_by, created_at, started_at, completed_at, sources_requested,"
        " sources_allowed, sources_denied, items_examined, exact_match_count, phash_candidate_count, policy_snapshot,"
        " algorithm_version, threshold_version) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (sid, CASE_ID, "COMPLETED", "seeded_history", "demo seed", at, at, at, json.dumps(sources), json.dumps(sources), "[]",
         found, found, 0, json.dumps({"note": "seeded history"}), config.ALGORITHM_VERSION, config.THRESHOLD_VERSION))
    for s in sources:
        conn.execute("INSERT INTO exp_scan_source (id, scan_id, case_id, source_id, adapter_id, adapter_version, status, started_at,"
                     " completed_at, items_inspected) VALUES (?,?,?,?,?,?,?,?,?,?)",
                     (new_id("ss"), sid, CASE_ID, s, "seeded", "1", "COMPLETED", at, at, 1))
    event(conn, CASE_ID, "scan_completed", scan_id=sid, at=at, status="COMPLETED", seeded=True)
    return sid


def _hist_occurrence(conn, ref: dict, *, source: str, item: adapters.Item, image: str, at: str, scan: str, methods: list[str]) -> str:
    m = matching.compare(picture(image), ref, methods)
    src = dict(conn.execute("SELECT * FROM exp_source WHERE id=?", (source,)).fetchone())
    oid, _ = domain.record_observation(conn, {"id": CASE_ID}, src, item, m, scan, src["access_mode"])
    conn.execute("UPDATE exp_occurrence SET first_observed_at=?, last_observed_at=?, last_checked_at=?, created_at=? WHERE id=?", (at, at, at, at, oid))
    conn.execute("UPDATE exp_status_check SET checked_at=? WHERE occurrence_id=?", (at, oid))
    conn.execute("UPDATE exp_event SET event_timestamp=? WHERE occurrence_id=? AND event_type='candidate_detected'", (at, oid))
    return oid


def seed(conn: sqlite3.Connection) -> dict:
    """Resets the demo, then builds DEMO-UTEI-001. Returns the case id, code and a fresh case key."""
    reset(conn)
    key = secrets.token_urlsafe(32)
    conn.execute("INSERT INTO exp_case (id, code, key_hash, demo, minor, created_at) VALUES (?,?,?,?,?,?)",
                 (CASE_ID, CODE, hashlib.sha256(key.encode()).hexdigest(), 1, 0, "2026-11-30T18:00:00.000Z"))
    fp = matching.fingerprints(picture("reference"), with_embedding=True)
    for alg, val in fp.items():
        conn.execute("INSERT INTO exp_fingerprint (id, case_id, algorithm, fingerprint_value, algorithm_version, threshold_version,"
                     " origin, created_at) VALUES (?,?,?,?,?,?,?,?)",
                     (new_id("fp"), CASE_ID, alg, json.dumps(val) if alg == "embedding" else val,
                      config.EMBEDDING_MODEL if alg == "embedding" else config.ALGORITHM_VERSION, config.THRESHOLD_VERSION,
                      "synthetic demo reference (abstract picture, computed on the server; a real case sends fingerprints only)",
                      "2026-11-30T18:00:00.000Z"))
    event(conn, CASE_ID, "reference_fingerprint_created", at="2026-11-30T18:00:00.000Z", algorithms=sorted(fp))
    ref = domain.reference(conn, CASE_ID)
    no_ml = ["sha256", "phash"]
    tg = "https://telegram-sim.test"

    s1 = _hist_scan(conn, "2026-12-01T09:00:00.000Z", ["demo-tg-alpha", "demo-tg-beta"], 2)
    a101 = _hist_occurrence(conn, ref, source="demo-tg-alpha", scan=s1, image="exact", at="2026-12-01T09:00:00.000Z", methods=no_ml,
                            item=adapters.Item("telegram:demo_alpha_channel/101", f"{tg}/demo_alpha_channel/101", "telegram",
                                               "2026-11-25T08:00:00Z", "Post 101", "demo_alpha_channel", "channel"))
    b77 = _hist_occurrence(conn, ref, source="demo-tg-beta", scan=s1, image="compressed", at="2026-12-01T09:00:03.000Z", methods=no_ml,
                           item=adapters.Item("telegram:demo_beta_repost/77", f"{tg}/demo_beta_repost/77", "telegram",
                                              "2026-11-25T10:30:00Z", "Post 77", "demo_beta_repost", "channel",
                                              forwarded_from=f"{tg}/demo_alpha_channel/101"))
    s2 = _hist_scan(conn, "2026-12-02T14:00:00.000Z", ["demo-web-one"], 1)
    old = _hist_occurrence(conn, ref, source="demo-web-one", scan=s2, image="resized", at="2026-12-02T14:00:00.000Z",
                           methods=["sha256", "phash", "embedding"],
                           item=adapters.Item(None, "https://demo-site-one.test/gallery/old-post.html", "website",
                                              "2026-11-20T21:00:00Z", "Old gallery post (fictional)", "demo-site-one.test", "website"))
    s3 = _hist_scan(conn, "2026-12-03T10:00:00.000Z", ["demo-fb-page-one"], 1)
    fb = _hist_occurrence(conn, ref, source="demo-fb-page-one", scan=s3, image="exact", at="2026-12-03T10:00:00.000Z",
                          methods=["sha256", "phash", "embedding"],
                          item=adapters.Item("facebook:demo.page.one/9003", "https://facebook-sim.test/demo.page.one/posts/9003",
                                             "facebook", "2026-11-24T20:00:00Z", "Page post 9003", "Demo Page One", "page"))
    for oid, at in ((a101, "2026-12-01T09:20:00.000Z"), (b77, "2026-12-01T09:21:00.000Z"), (old, "2026-12-02T14:10:00.000Z"),
                    (fb, "2026-12-03T10:05:00.000Z")):
        domain.review(conn, CASE_ID, oid, "ACCEPTED", "survivor (seeded history)", None)
        conn.execute("UPDATE exp_occurrence SET accepted_at=? WHERE id=?", (at, oid))
        conn.execute("UPDATE exp_review SET at=? WHERE occurrence_id=?", (at, oid))
        conn.execute("UPDATE exp_event SET event_timestamp=? WHERE occurrence_id=? AND event_type IN "
                     "('candidate_accepted','occurrence_added','relationship_created')", (at, oid))
    domain.set_report_status(conn, CASE_ID, fb, "prepared")
    domain.set_report_status(conn, CASE_ID, fb, "sent")
    conn.execute("UPDATE exp_occurrence SET report_updated_at='2026-12-04T08:00:00.000Z' WHERE id=?", (fb,))
    conn.execute("UPDATE exp_event SET event_timestamp='2026-12-04T08:00:00.000Z' WHERE occurrence_id=? AND event_type LIKE 'report_%'", (fb,))

    link = domain.add_submitted_links(conn, {"id": CASE_ID}, ["https://social-sim.test/p/4471"])[0]["id"]
    conn.execute("UPDATE exp_occurrence SET first_observed_at='2026-12-04T12:00:00.000Z', last_observed_at='2026-12-04T12:00:00.000Z',"
                 " accepted_at='2026-12-04T12:00:00.000Z' WHERE id=?", (link,))
    conn.execute("UPDATE exp_event SET event_timestamp='2026-12-04T12:00:00.000Z' WHERE occurrence_id=?", (link,))
    occ = domain.occurrence(conn, CASE_ID, link)
    domain.apply_availability(conn, CASE_ID, occ, adapters.Availability("LOGIN_REQUIRED", "https request (no login attempted)", 200),
                              at="2026-12-04T12:00:05.000Z")
    occ = domain.occurrence(conn, CASE_ID, b77)
    domain.apply_availability(conn, CASE_ID, occ, adapters.Availability("NOT_FOUND", "simulated platform: post not found",
                              platform_status="not_found"), at="2026-12-05T09:00:00.000Z")
    conn.execute("UPDATE exp_event SET event_timestamp='2026-12-04T08:00:00.000Z' WHERE occurrence_id=? AND event_type='report_prepared'", (fb,))
    return {"case_id": CASE_ID, "code": CODE, "case_key": key}


def status(conn: sqlite3.Connection) -> dict:
    row = conn.execute("SELECT id, code, created_at FROM exp_case WHERE demo=1").fetchone()
    return {"demo_mode": config.demo_mode(), "seeded": row is not None, "code": row["code"] if row else None,
            "state": domain.demo_state(conn)}


def publish_repost(conn: sqlite3.Connection) -> dict:
    """Demo step 17: a new synthetic copy appears on Approved Local Test Domain Two (a new page, a new URL)."""
    from .util import now
    t = now()
    conn.execute("INSERT OR REPLACE INTO exp_demo_state (key, value) VALUES ('repost_published_at', ?)", (t,))
    return {"published_at": t, "url": "https://approved-two.test/posts/new-repost.html"}
