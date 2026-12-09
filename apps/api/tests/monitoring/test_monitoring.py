"""Monitoring API (p2-salwa, spec 4.5): hashes only, at most 90 days, alerts only for the hashes sent,
the watchlist deleted on stop, link watch capped at 50 URLs."""
import sqlite3
from datetime import datetime, timedelta, timezone

import pytest

from app.core.demo_hashes import demo_hashes, hamming
from app.modules.monitoring.router import HAMMING_POSSIBLE, _feed

H = demo_hashes()
FEED = "simulated_public_feed"


def iso(days: float) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat().replace("+00:00", "Z")


def watch(client, phashes, sources=(FEED,), days=30):
    r = client.post("/api/monitoring/watch", json={"phashes": list(phashes), "sources": list(sources), "until": iso(days)})
    assert r.status_code == 200, r.text
    return r.json()["watchId"]


def alerts(client, watch_id):
    return client.get("/api/monitoring/alerts", params={"watchId": watch_id})


def rows(app):
    conn = sqlite3.connect(app.state.settings.db_path)
    try:
        return conn.execute("SELECT COUNT(*) FROM monitoring_watch").fetchone()[0]
    finally:
        conn.close()


@pytest.mark.parametrize("days", [91, 365])
def test_until_over_90_days_is_422(client, days):
    r = client.post("/api/monitoring/watch", json={"phashes": [H["A_origin"]], "sources": [FEED], "until": iso(days)})
    assert r.status_code == 422


@pytest.mark.parametrize("until", ["", "tomorrow", "2026-12-10T10:00:00", iso(-1)])
def test_until_must_be_a_future_time_with_a_zone(client, until):
    r = client.post("/api/monitoring/watch", json={"phashes": [H["A_origin"]], "sources": [FEED], "until": until})
    assert r.status_code == 422


def test_exactly_90_days_is_accepted(client):
    assert watch(client, [H["A_origin"]], days=90)


@pytest.mark.parametrize("bad", ["", "abc", H["A_origin"].upper(), H["A_origin"] + "0", "data:image/png;base64,AAAA"])
def test_only_16_hex_phashes_are_accepted(client, bad):
    r = client.post("/api/monitoring/watch", json={"phashes": [bad], "sources": [FEED], "until": iso(30)})
    assert r.status_code == 422


def test_unknown_fields_and_empty_lists_are_refused(client):
    base = {"phashes": [H["A_origin"]], "sources": [FEED], "until": iso(30)}
    assert client.post("/api/monitoring/watch", json={**base, "image": "x"}).status_code == 422
    assert client.post("/api/monitoring/watch", json={**base, "phashes": []}).status_code == 422
    assert client.post("/api/monitoring/watch", json={**base, "sources": ["crawler"]}).status_code == 422


def test_alerts_only_for_the_hashes_sent(client):
    a = alerts(client, watch(client, [H["A_origin"]])).json()
    assert {x["phash"] for x in a} == {H["feed_A_match"], H["A_copy1"], H["A_copy2"]}  # never B or a decoy
    assert all(x["simulated"] is True and x["similarity"] == "likely_same" for x in a)
    match = next(x for x in a if x["phash"] == H["feed_A_match"])
    assert match["url"] == "https://facebook.com/groups/demo.dhaka.talk/posts/905"

    b = alerts(client, watch(client, [H["B_origin"]])).json()
    assert [(x["phash"], x["similarity"]) for x in b] == [(H["feed_B_possible"], "possibly_same")]

    # A hash more than 14 bits from every feed post gets nothing at all.
    lonely = next(h for h in (format(k * 0x9E3779B97F4A7C15 % 2**64, "016x") for k in range(1, 500))
                  if all(hamming(h, p["phash"]) > HAMMING_POSSIBLE for p in _feed()))
    assert alerts(client, watch(client, [lonely])).json() == []


def test_link_watch_alone_gives_no_alerts(client):
    assert alerts(client, watch(client, [H["A_origin"]], sources=["link_watch"])).json() == []


def test_alert_ids_are_stable_per_watch(client):
    w = watch(client, [H["A_origin"]])
    assert [x["id"] for x in alerts(client, w).json()] == [x["id"] for x in alerts(client, w).json()]


def test_delete_removes_the_watchlist_then_alerts_404(client, app):
    w = watch(client, [H["A_origin"]])
    assert rows(app) == 1
    assert client.delete(f"/api/monitoring/watch/{w}").status_code == 204
    assert rows(app) == 0
    assert alerts(client, w).status_code == 404
    assert client.delete(f"/api/monitoring/watch/{w}").status_code == 404


def test_unknown_watch_is_404(client):
    assert alerts(client, "no-such-watch").status_code == 404


def test_an_ended_watch_is_deleted_and_404(client, app):
    w = watch(client, [H["A_origin"]], days=1)
    conn = sqlite3.connect(app.state.settings.db_path)
    conn.execute("UPDATE monitoring_watch SET until = ?", (iso(-0.01),))
    conn.commit()
    conn.close()
    assert alerts(client, w).status_code == 404
    assert rows(app) == 0


def test_watchlist_stores_hashes_and_sources_only(client, app):
    watch(client, [H["A_origin"], H["A_origin"]])
    conn = sqlite3.connect(app.state.settings.db_path)
    cols = [r[1] for r in conn.execute("PRAGMA table_info(monitoring_watch)")]
    stored = conn.execute("SELECT phashes FROM monitoring_watch").fetchone()[0]
    conn.close()
    assert cols == ["id", "phashes", "sources", "until", "created"]  # no url, case id or address
    assert stored == f'["{H["A_origin"]}"]'  # de-duplicated


def test_linkwatch_over_50_urls_is_422(client):
    urls = [f"https://example.org/{i}" for i in range(51)]
    assert client.post("/api/monitoring/linkwatch", json={"urls": urls}).status_code == 422


def test_linkwatch_statuses_from_fixtures(client):
    r = client.post("/api/monitoring/linkwatch", json={"urls": [
        "https://facebook.com/fake.page.demo/posts/101", "https://facebook.com/groups/demo.classmates/posts/202", "https://x.test/1",
    ]})
    assert r.status_code == 200
    assert [(x["status"], x["simulated"]) for x in r.json()] == [("removed", True), ("live", True), ("unknown", True)]


def test_every_feed_key_resolves_through_the_lock_file():
    assert len(_feed()) == 10
    assert all(p["phash"] in H.values() for p in _feed())


def test_bands_match_the_web_constants():
    """The two bands are mirrored from core/hash/constants.ts (shared/ is frozen); fail if either side changes alone."""
    from pathlib import Path
    from app.modules.monitoring.router import HAMMING_LIKELY

    ts = (Path(__file__).resolve().parents[3] / "web/src/core/hash/constants.ts").read_text(encoding="utf-8")
    assert f"HAMMING_LIKELY = {HAMMING_LIKELY};" in ts
    assert f"HAMMING_POSSIBLE = {HAMMING_POSSIBLE};" in ts
