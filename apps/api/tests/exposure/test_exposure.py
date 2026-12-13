"""T-EXPOSURE (UTEI, spec 19): policy before every fetch, safe URLs, real matching on synthetic pictures, idempotent
discovery, review and availability state machines, recurrence, case isolation, and no picture bytes in the database."""
import hashlib
import json
from pathlib import Path

import pytest

from app.core.db import connect
from app.modules.analysis import model as ai
from app.modules.exposure import adapters, config, demo, domain, matching, net, policy, scans, sources
from app.modules.exposure import router as exposure_router
from app.modules.exposure.images import picture

@pytest.fixture(autouse=True)
def _fresh_rate_limits():
    """The per-minute request limits are process-wide; each test starts with empty buckets."""
    exposure_router._rl.clear()


AI = pytest.mark.skipif(not ai.available(), reason="embedding model not installed")


@pytest.fixture
def seeded(client):
    s = client.post("/api/exposure/demo/seed").json()
    return client, s, {"Authorization": f"Bearer {s['case_key']}"}


def _db(client) -> Path:
    return client.app.state.settings.db_path


def _scan(client, H, case_id, source_ids) -> dict:
    """Creates a scan through the API, then runs the worker synchronously (deterministic in tests)."""
    conn = connect(_db(client))
    case = dict(conn.execute("SELECT * FROM exp_case WHERE id=?", (case_id,)).fetchone())
    s = scans.create(conn, _db(client), case, source_ids, "manual", "test", start=False)
    conn.close()
    scans.run(_db(client), s["id"])
    return client.get(f"/api/exposure/scans/{s['id']}", headers=H).json()


def _ref() -> dict:
    return matching.fingerprints(picture("reference"), with_embedding=ai.available())


# --- matching (19.2) ---------------------------------------------------------------------------------------------------

def test_exact_copy_matches_by_sha256():
    m = matching.compare(picture("exact"), _ref(), ["sha256", "phash"])
    assert m.category == "exact" and m.sha256_match and hashlib.sha256(picture("exact")).digest() == hashlib.sha256(picture("reference")).digest()


@pytest.mark.parametrize("key", ["resized", "compressed", "recolour", "watermark_jpeg"])
def test_ordinary_transformations_stay_within_the_phash_threshold(key):
    m = matching.compare(picture(key), _ref(), ["sha256", "phash"])
    assert m.category == "phash" and m.phash_distance <= config.HAMMING_LIKELY


@pytest.mark.parametrize("key", ["negative_a", "negative_b"])
def test_unrelated_pictures_do_not_match(key):
    assert matching.compare(picture(key), _ref(), ["sha256", "phash", "embedding"]).category == "none"


@AI
def test_crop_needs_the_embedding_and_its_score_is_not_a_probability():
    ref = _ref()
    assert matching.compare(picture("crop"), ref, ["sha256", "phash"]).category == "none"  # Telegram's method set
    m = matching.compare(picture("crop"), ref, ["sha256", "phash", "embedding"])
    assert m.category == "embedding" and "Not a probability" in m.explanation and "%" not in m.explanation


def test_hostile_pictures_are_refused_before_decoding():
    with pytest.raises(matching.BadImage):
        matching.validate(b"not a picture")
    with pytest.raises(matching.BadImage):
        matching.validate(b"\x00" * (config.IMAGE_MAX + 1))


# --- policy (19.3) -----------------------------------------------------------------------------------------------------

def test_policy_denies_unapproved_expired_revoked_and_minor(seeded):
    client, s, _ = seeded
    conn = connect(_db(client))
    case = {"id": s["case_id"], "minor": 0}
    assert policy.evaluate_source_access(conn, case, "demo-web-three", "discover")["denial_reason"] == "POLICY_DENIED"
    conn.execute("UPDATE exp_source SET review_due_at='2020-01-01T00:00:00.000Z' WHERE id='demo-web-one'")
    assert policy.evaluate_source_access(conn, case, "demo-web-one", "discover")["denial_reason"] == "AUTHORIZATION_EXPIRED"
    conn.execute("UPDATE exp_source SET authorization_status='REVOKED' WHERE id='local-test-two'")
    assert not policy.evaluate_source_access(conn, case, "local-test-two", "discover")["allowed"]
    assert policy.evaluate_source_access(conn, {"id": "x", "minor": 1}, "demo-tg-alpha", "discover")["denial_reason"] == "MINOR_CASE"
    # every decision is recorded, denials included
    assert conn.execute("SELECT COUNT(*) n FROM exp_policy_decision WHERE allowed=0").fetchone()["n"] >= 4


def test_telegram_never_gets_the_embedding_even_if_the_row_allows_it(seeded):
    client, s, _ = seeded
    conn = connect(_db(client))
    conn.execute("UPDATE exp_source SET allow_embedding=1 WHERE platform='telegram'")
    d = policy.evaluate_source_access(conn, {"id": s["case_id"], "minor": 0}, "demo-tg-beta", "discover")
    assert d["allowed"] and "embedding" not in d["permitted_matching_methods"]
    assert not adapters.get("simulated_platform").capabilities(sources.load(conn, "demo-tg-beta"))["embedding_allowed"]


def test_platform_integrations_without_approval_cannot_run(seeded, monkeypatch):
    client, s, _ = seeded
    conn = connect(_db(client))
    case = {"id": s["case_id"], "minor": 0}
    monkeypatch.delenv("META_APP_ID", raising=False)
    for sid in ("meta-graph", "meta-content-library", "telegram-live", "google-vision", "whatsapp-private"):
        assert not policy.evaluate_source_access(conn, case, sid, "discover")["allowed"], sid
    assert sources.integration_status(sources.load(conn, "meta-content-library")) == "RESEARCH_ACCESS_REQUIRED"
    assert sources.ui_label(sources.load(conn, "demo-fb-page-one")) == "demo_simulated"  # never "connected"


# --- URL safety (19.4) -------------------------------------------------------------------------------------------------

@pytest.mark.parametrize("url", ["http://example.org/", "https://localhost/", "https://127.0.0.1/", "https://10.0.0.7/",
                                 "https://169.254.169.254/latest/meta-data", "https://[::1]/", "https://user:pw@example.org/",
                                 "https://example.org:8443/", "https://unknown-site.test/"])
def test_unsafe_urls_are_refused(url):
    with pytest.raises(net.FetchError) as e:
        net._check(url, None)
    assert e.value.code == "SSRF_BLOCKED"


def test_allowlist_blocks_redirect_escape_and_size_limits_hold():
    f = net.Fetcher({"approved-two.test"}, 0, {})
    with pytest.raises(net.FetchError) as e:
        f.get("https://approved-two.test/go/elsewhere", config.PAGE_MAX, net.HTML_TYPES)
    assert e.value.code == "POLICY_DENIED"
    with pytest.raises(net.FetchError) as e:
        f.get("https://approved-two.test/img/reference.png", 1000, net.IMAGE_TYPES)
    assert e.value.code == "CONTENT_TOO_LARGE"


# --- discovery (19.5) ---------------------------------------------------------------------------------------------------

def test_scan_finds_candidates_skips_what_it_must_and_is_idempotent(seeded):
    client, s, H = seeded
    sc = _scan(client, H, s["case_id"], ["demo-web-one", "local-test-two", "demo-tg-alpha", "demo-tg-beta", "demo-web-three"])
    assert sc["status"] == "COMPLETED"
    by = {x["source_id"]: x for x in sc["sources"]}
    assert by["demo-web-three"]["status"] == "POLICY_DENIED" and by["demo-web-three"]["items_inspected"] == 0
    assert by["demo-web-one"]["skipped_reasons"].get("ROBOTS_DISALLOWED") == 1
    assert by["demo-web-one"]["skipped_reasons"].get("OUT_OF_SCOPE_DOMAIN") == 1
    assert by["local-test-two"]["skipped_reasons"].get("REDIRECT_ESCAPE_BLOCKED") == 1
    assert by["demo-tg-alpha"]["duplicates_suppressed"] == 1  # post 101 was already in the case
    urls = {o["canonical_url"] for o in client.get(f"/api/exposure/cases/{s['case_id']}/candidates", headers=H).json()["items"]}
    assert "https://demo-site-one.test/gallery/1.html" in urls
    assert not any("unapproved-three" in u or "/private/" in u or "about.html" in u for u in urls)
    assert not any("demo_alpha_channel/102" in u for u in urls)  # the negative picture
    conn = connect(_db(client))
    n = conn.execute("SELECT COUNT(*) n FROM exp_occurrence WHERE case_id=?", (s["case_id"],)).fetchone()["n"]
    _scan(client, H, s["case_id"], ["demo-web-one", "local-test-two", "demo-tg-alpha", "demo-tg-beta"])
    assert conn.execute("SELECT COUNT(*) n FROM exp_occurrence WHERE case_id=?", (s["case_id"],)).fetchone()["n"] == n


def test_one_failing_source_does_not_erase_the_others(seeded, monkeypatch):
    client, s, H = seeded

    def boom(self, ctx):
        raise RuntimeError("adapter bug")
        yield  # pragma: no cover

    monkeypatch.setattr(adapters.SimulatedPlatform, "discover", boom)
    sc = _scan(client, H, s["case_id"], ["demo-fb-page-one", "demo-web-one"])
    by = {x["source_id"]: x for x in sc["sources"]}
    assert sc["status"] == "PARTIALLY_COMPLETED"
    assert by["demo-fb-page-one"]["status"] == "FAILED" and by["demo-fb-page-one"]["failure_code"] == "ADAPTER_ERROR"
    assert by["demo-web-one"]["status"] == "COMPLETED" and by["demo-web-one"]["phash_candidates"] >= 1


def test_a_second_scan_while_one_runs_is_refused(seeded):
    client, s, H = seeded
    conn = connect(_db(client))
    case = dict(conn.execute("SELECT * FROM exp_case WHERE id=?", (s["case_id"],)).fetchone())
    scans.create(conn, _db(client), case, ["demo-tg-alpha"], "manual", "t", start=False)
    r = client.post(f"/api/exposure/cases/{s['case_id']}/scans", headers=H, json={"source_ids": ["demo-tg-alpha"]})
    assert r.status_code == 409


# --- review, availability, recurrence (19.5, 19.7) ----------------------------------------------------------------------

def _occ(client, H, case_id, url_part, status="PENDING_REVIEW,UNCERTAIN,ACCEPTED,REJECTED"):
    items = client.get(f"/api/exposure/cases/{case_id}/candidates?status={status}", headers=H).json()["items"]
    return next(o for o in items if url_part in o["canonical_url"])


def test_review_state_machine_and_rejected_items_stay_out_of_analytics(seeded):
    client, s, H = seeded
    _scan(client, H, s["case_id"], ["demo-web-one"])
    before = client.get(f"/api/exposure/cases/{s['case_id']}/analytics", headers=H).json()["occurrences"]["accepted"]
    lookalike = _occ(client, H, s["case_id"], "gallery/2.html")["id"]
    assert client.post(f"/api/exposure/candidates/{lookalike}/reject", headers=H, json={"reason": "different photo"}).status_code == 200
    assert client.post(f"/api/exposure/candidates/{lookalike}/accept", headers=H, json={}).status_code == 409
    a = client.get(f"/api/exposure/cases/{s['case_id']}/analytics", headers=H).json()
    assert a["occurrences"]["accepted"] == before and a["occurrences"]["rejected"] == 1


def test_404_is_unavailable_never_confirmed_removal_and_a_removal_signal_is(seeded):
    client, s, H = seeded
    old = _occ(client, H, s["case_id"], "old-post")["id"]
    r = client.post(f"/api/exposure/occurrences/{old}/check", headers=H).json()
    assert r["availability_status"] == "NOT_FOUND" and r["check"]["http_status"] == 404
    fb = _occ(client, H, s["case_id"], "posts/9003")["id"]
    assert client.post(f"/api/exposure/occurrences/{fb}/check", headers=H).json()["availability_status"] == "REMOVAL_CONFIRMED"
    link = _occ(client, H, s["case_id"], "social-sim.test")["id"]
    assert client.post(f"/api/exposure/occurrences/{link}/check", headers=H).json()["availability_status"] == "LOGIN_REQUIRED"


def test_reappearance_and_new_copy_after_removal_are_recurrences(seeded):
    client, s, H = seeded
    _scan(client, H, s["case_id"], ["demo-tg-beta"])  # Beta 77 was NOT_FOUND on 5 Dec; it is listed again
    assert _occ(client, H, s["case_id"], "demo_beta_repost/77")["availability_status"] == "REAPPEARED"
    old = _occ(client, H, s["case_id"], "old-post")["id"]
    client.post(f"/api/exposure/occurrences/{old}/check", headers=H)
    client.post("/api/exposure/demo/publish-repost", headers=H)
    _scan(client, H, s["case_id"], ["local-test-two"])
    new = _occ(client, H, s["case_id"], "new-repost")
    assert new["match_method"] in ("sha256", "phash")
    client.post(f"/api/exposure/candidates/{new['id']}/accept", headers=H, json={})
    ev = client.get(f"/api/exposure/cases/{s['case_id']}/timeline", headers=H).json()["events"]
    kinds = [e["event_metadata"].get("recurrence_type") for e in ev if e["event_type"] == "recurrence_detected"]
    assert set(kinds) == {"same_item_accessible_again", "new_occurrence_after_unavailable"}
    assert all("uploader" not in json.dumps(e).lower() for e in ev)


# --- graph (19.6) -----------------------------------------------------------------------------------------------------

def test_graph_edges_carry_their_basis_and_earliest_is_computed(seeded):
    client, s, H = seeded
    g = client.get(f"/api/exposure/cases/{s['case_id']}/graph", headers=H).json()
    types = {e["type"] for e in g["edges"]}
    assert {"observed_forward", "exact_match", "phash_match", "survivor_reported", "source_membership"} <= types
    assert all(e["basis"] for e in g["edges"])
    earliest = [n for n in g["nodes"] if n.get("earliest_observed")]
    assert len(earliest) == 1 and "demo_alpha_channel/101" in earliest[0]["canonical_url"]
    # the old website post claims an EARLIER publication time; first-observed decides, and both are reported separately
    old = next(n for n in g["nodes"] if "old-post" in (n.get("canonical_url") or ""))
    assert old["source_reported_published_at"] < earliest[0]["source_reported_published_at"]
    assert "original" not in json.dumps(g).lower()


# --- isolation and privacy (18.6, 19.8) ---------------------------------------------------------------------------------

def test_another_case_key_cannot_read_this_case(seeded):
    client, s, H = seeded
    other = client.post("/api/exposure/cases", json={"phash": "0123456789abcdef"}).json()
    OH = {"Authorization": f"Bearer {other['case_key']}"}
    occ = _occ(client, H, s["case_id"], "old-post")["id"]
    assert client.get(f"/api/exposure/occurrences/{occ}", headers=OH).status_code == 404
    assert client.get(f"/api/exposure/cases/{s['case_id']}/graph", headers=OH).status_code == 404
    assert client.post(f"/api/exposure/candidates/{occ}/accept", headers=OH, json={}).status_code == 404
    assert client.get(f"/api/exposure/cases/{s['case_id']}/graph").status_code == 401


def test_no_picture_bytes_reach_the_database(seeded):
    client, s, H = seeded
    _scan(client, H, s["case_id"], ["demo-web-one", "demo-fb-page-one"])
    conn = connect(_db(client))
    conn.execute("PRAGMA wal_checkpoint(FULL)")
    raw = _db(client).read_bytes()
    assert b"\x89PNG\r\n\x1a\n" not in raw and b"\xff\xd8\xff" not in raw


def test_monitoring_is_off_by_default_and_stopping_keeps_the_evidence(seeded):
    client, s, H = seeded
    P = f"/api/exposure/cases/{s['case_id']}"
    m = client.get(f"{P}/monitoring", headers=H).json()
    assert m["enabled"] is False and m["scheduler_running"] is False
    assert client.post(f"{P}/monitoring/enable", headers=H, json={"source_ids": ["demo-tg-alpha"], "days": 7, "consent": False}).status_code == 422
    on = client.post(f"{P}/monitoring/enable", headers=H, json={"source_ids": ["demo-tg-alpha"], "days": 7, "consent": True}).json()
    assert on["state"] == "active" and on["mode"] == "on_demand" and on["next_scheduled_scan"] is None
    before = client.get(f"{P}/analytics", headers=H).json()["occurrences"]["accepted"]
    assert client.post(f"{P}/monitoring/stop", headers=H).json()["state"] == "off"
    assert client.get(f"{P}/analytics", headers=H).json()["occurrences"]["accepted"] == before


def test_demo_reset_touches_only_demo_cases(seeded):
    client, s, H = seeded
    real = client.post("/api/exposure/cases", json={"phash": "0123456789abcdef"}).json()
    assert client.post("/api/exposure/demo/reset", json={"confirm": "nope"}).status_code == 422
    assert client.post("/api/exposure/demo/reset", json={"confirm": "RESET-DEMO"}).json()["deleted_demo_cases"] == 1
    assert client.get(f"/api/exposure/cases/{real['case_id']}", headers={"Authorization": f"Bearer {real['case_key']}"}).status_code == 200


def test_demo_routes_are_off_outside_demo_mode(client, monkeypatch):
    monkeypatch.setenv("DEEPTRACE_EXPOSURE_DEMO_MODE", "0")
    assert client.post("/api/exposure/demo/seed").status_code == 404
    assert all(not x["id"].startswith("demo-") for x in client.get("/api/exposure/sources").json())
