"""T-HANDOVER (API half): the hand-over round trip and every refusal of the referral routes (spec 4.5).

All data is fictional. Time is moved by replacing the router's clock, never by sleeping.
"""
import sqlite3
from datetime import timedelta

import pytest

from app.modules.referral import router as referral

SUMMARY = {
    "caseCode": "DT-7Q2K",
    "situations": ["image_online"],
    "firedRules": ["R1"],
    "evidence": [{"sha256": "a" * 64, "phash": "b" * 16, "sealedAt": "2026-12-01T10:00:00.000Z",
                  "context": {"url": "https://t.me/demo_channel/12", "platform": "telegram"}}],
    "registry": [{"label": "observed", "platform": "telegram", "username": "demo_channel"}],
    "signalsIncluded": False,
}
BODY = {"caseCode": "DT-7Q2K", "recipient": "pcsw", "summary": SUMMARY, "expiresInHours": 72}


@pytest.fixture(autouse=True)
def _partner_key(client):
    """Every test here acts as a signed-in partner unless it removes the header (CP-13)."""
    client.headers["X-Partner-Key"] = "partner-demo"


def test_partner_routes_need_the_key(client):
    h = create(client)
    del client.headers["X-Partner-Key"]
    assert client.post("/api/referral/partner/login").status_code == 401
    assert client.get("/api/referral/partner/inbox").status_code == 401
    assert client.get(f"/api/referral/partner/handovers/by-token/{h['token']}").status_code == 401
    assert client.post(f"/api/referral/partner/handovers/by-token/{h['token']}/ack", json={"by": "X", "note": ""}).status_code == 401
    client.headers["X-Partner-Key"] = "wrong"
    assert client.post("/api/referral/partner/login").status_code == 401
    client.headers["X-Partner-Key"] = "partner-demo"
    assert client.post("/api/referral/partner/login").status_code == 204
    assert client.get(f"/api/referral/handovers/{h['id']}").status_code == 200  # the survivor's own routes need no key


def test_the_survivor_id_does_not_answer_partner_actions(client):
    h = create(client)
    assert client.post(f"/api/referral/partner/handovers/by-token/{h['id']}/ack", json={"by": "X", "note": ""}).status_code == 404


def create(client, **over):
    r = client.post("/api/referral/handovers", json={**BODY, **over})
    assert r.status_code == 201, r.text
    return r.json()


def rows(app) -> list[sqlite3.Row]:
    conn = sqlite3.connect(app.state.settings.db_path)
    conn.row_factory = sqlite3.Row
    try:
        return conn.execute("SELECT * FROM referral_handover").fetchall()
    finally:
        conn.close()


def outcome_count(app) -> int:
    conn = sqlite3.connect(app.state.settings.db_path)
    try:
        return conn.execute("SELECT COUNT(*) FROM outcome").fetchone()[0]
    finally:
        conn.close()


@pytest.fixture
def later(monkeypatch):
    """Moves the router's clock forward by the given number of hours."""
    real = referral._now

    def move(hours: float):
        monkeypatch.setattr(referral, "_now", lambda: real() + timedelta(hours=hours))
    return move


def test_round_trip(client):
    h = create(client)
    assert h["expiresAt"].endswith("Z")
    assert client.get(f"/api/referral/handovers/{h['id']}").json() == {"status": "waiting"}

    inbox = client.get("/api/referral/partner/inbox").json()
    assert [i["token"] for i in inbox] == [h["token"]]
    assert "summary" not in inbox[0] and inbox[0]["status"] == "waiting"

    seen = client.get(f"/api/referral/partner/handovers/by-token/{h['token']}").json()
    assert seen["summary"] == {**SUMMARY, "evidence": [{**SUMMARY["evidence"][0],
                               "context": {**SUMMARY["evidence"][0]["context"], "account": None, "firstSeenAt": None,
                                           "caption": None, "note": None}}],
                               "registry": [{**SUMMARY["registry"][0], "postUrl": None}]}
    assert "id" not in seen and "id" not in inbox[0] and "ack" not in seen  # the partner never learns the survivor's id

    r = client.post(f"/api/referral/partner/handovers/by-token/{h['token']}/ack", json={"by": " Ms. Rahman, caseworker ", "note": "Received."})
    assert r.status_code == 200
    ack = r.json()["ack"]
    assert ack["by"] == "Ms. Rahman, caseworker" and ack["simulated"] is True
    assert client.get(f"/api/referral/handovers/{h['id']}").json() == {"status": "acknowledged", "ack": ack}
    assert client.get(f"/api/referral/partner/handovers/by-token/{h['token']}").json()["ack"] == ack


def test_tokens_are_random_and_distinct(client):
    a, b = create(client), create(client)
    values = {a["id"], a["token"], b["id"], b["token"]}
    assert len(values) == 4 and all(len(v) >= 32 for v in values)


def test_second_ack_is_409(client):
    h = create(client)
    url = f"/api/referral/partner/handovers/by-token/{h['token']}/ack"
    assert client.post(url, json={"by": "Caseworker", "note": ""}).status_code == 200
    assert client.post(url, json={"by": "Someone else", "note": ""}).status_code == 409
    assert client.post(f"/api/referral/partner/handovers/by-token/{h['token']}/not-usable", json={"reason": "other"}).status_code == 409


def test_not_usable(client):
    h = create(client)
    r = client.post(f"/api/referral/partner/handovers/by-token/{h['token']}/not-usable", json={"reason": "missing_information"})
    assert r.json() == {"status": "not_usable"}
    assert client.get(f"/api/referral/handovers/{h['id']}").json() == {"status": "not_usable"}
    assert client.post(f"/api/referral/partner/handovers/by-token/{h['token']}/ack", json={"by": "X", "note": ""}).status_code == 409
    bad = client.post(f"/api/referral/partner/handovers/by-token/{h['token']}/not-usable", json={"reason": "boring"})
    assert bad.status_code == 422


@pytest.mark.parametrize("path", ["handovers/{id}", "partner/handovers/by-token/{token}"])
def test_past_expiry_is_410(client, later, path):
    h = create(client, expiresInHours=24)
    later(23.9)
    assert client.get("/api/referral/" + path.format(**h)).status_code == 200
    later(24)
    assert client.get("/api/referral/" + path.format(**h)).status_code == 410


def test_ack_after_expiry_is_410_and_inbox_says_expired(client, later):
    h = create(client, expiresInHours=48)
    later(49)
    assert client.post(f"/api/referral/partner/handovers/by-token/{h['token']}/ack", json={"by": "X", "note": ""}).status_code == 410
    assert client.post(f"/api/referral/partner/handovers/by-token/{h['token']}/not-usable", json={"reason": "other"}).status_code == 410
    assert client.get("/api/referral/partner/inbox").json()[0]["status"] == "expired"


def test_withdraw_really_deletes(client, app):
    h, other = create(client), create(client)
    assert client.delete(f"/api/referral/handovers/{h['id']}").status_code == 204
    assert [r["id"] for r in rows(app)] == [other["id"]]  # the row itself is gone, not flagged
    assert client.get(f"/api/referral/handovers/{h['id']}").status_code == 404
    assert client.get(f"/api/referral/partner/handovers/by-token/{h['token']}").status_code == 404
    assert client.post(f"/api/referral/partner/handovers/by-token/{h['token']}/ack", json={"by": "X", "note": ""}).status_code == 404
    assert client.delete(f"/api/referral/handovers/{h['id']}").status_code == 404


@pytest.mark.parametrize("path", ["handovers/nope", "partner/handovers/by-token/nope"])
def test_unknown_is_404(client, path):
    assert client.get("/api/referral/" + path).status_code == 404


def test_unknown_ack_and_not_usable_are_404(client):
    assert client.post("/api/referral/partner/handovers/by-token/nope/ack", json={"by": "X", "note": ""}).status_code == 404
    assert client.post("/api/referral/partner/handovers/by-token/nope/not-usable", json={"reason": "other"}).status_code == 404
    assert client.delete("/api/referral/handovers/nope").status_code == 404


@pytest.mark.parametrize("over", [
    {"recipient": "police"},
    {"expiresInHours": 12},
    {"expiresInHours": "72"},
    {"image": "iVBORw0KGgo="},
    {"caseCode": "DT-OTHER"},
    {"summary": {**SUMMARY, "image": "iVBORw0KGgo="}},
    {"summary": {**SUMMARY, "evidence": [{**SUMMARY["evidence"][0], "blob": "x"}]}},
    {"summary": {**SUMMARY, "evidence": [{**SUMMARY["evidence"][0], "context": {"caption": "data:image/png;base64,iVBORw0KGgo="}}]}},
    {"summary": {**SUMMARY, "evidence": [{**SUMMARY["evidence"][0], "context": {"note": "see DATA:image/jpeg,ffd8"}}]}},
    {"summary": {**SUMMARY, "evidence": [{**SUMMARY["evidence"][0], "context": {"url": "javascript:alert(1)"}}]}},
    {"summary": {**SUMMARY, "registry": [{**SUMMARY["registry"][0], "postUrl": "data:text/html,<b>x</b>"}]}},
    {"summary": {**SUMMARY, "situations": ["anything"]}},
    {"summary": {**SUMMARY, "evidence": [{**SUMMARY["evidence"][0], "sha256": "not-a-hash"}]}},
])
def test_bad_create_is_422_and_stores_nothing(client, app, over):
    assert client.post("/api/referral/handovers", json={**BODY, **over}).status_code == 422
    assert rows(app) == []


def test_non_json_is_refused_by_the_core_guard(client, app):
    r = client.post("/api/referral/handovers", content=b"\x89PNG\r\n", headers={"content-type": "image/png"})
    assert r.status_code == 415 and rows(app) == []


@pytest.mark.parametrize("ack", [
    {"by": "", "note": ""}, {"by": "   ", "note": ""}, {"by": "x" * 41, "note": ""}, {"by": "X", "note": "n" * 501},
    {"by": "X"}, {"by": "X", "note": "", "phone": "000"},
])
def test_bad_ack_is_422(client, ack):
    h = create(client)
    assert client.post(f"/api/referral/partner/handovers/by-token/{h['token']}/ack", json=ack).status_code == 422
    assert client.get(f"/api/referral/handovers/{h['id']}").json() == {"status": "waiting"}


def test_summary_is_stored_as_text_only(client, app):
    create(client)
    (row,) = rows(app)
    assert all(not isinstance(row[k], bytes) for k in row.keys())
    assert '"sha256"' in row["summary"] and "base64" not in row["summary"]


OUTCOME = {"caseType": "image_online", "outcome": "referred", "institution": "demo-police-desk", "week": "2026-W50"}


def test_outcome_adds_one_row(client, app):
    before = outcome_count(app)
    r = client.post("/api/referral/outcomes", json=OUTCOME)
    assert r.status_code == 201 and r.json() == OUTCOME
    assert outcome_count(app) == before + 1


@pytest.mark.parametrize("over", [
    {"outcome": "won"}, {"caseType": "other"}, {"institution": "Dhaka police"}, {"week": "2026-50"},
    {"week": "2026-W54"}, {"caseCode": "DT-7Q2K"},
])
def test_bad_outcome_is_422(client, app, over):
    before = outcome_count(app)
    assert client.post("/api/referral/outcomes", json={**OUTCOME, **over}).status_code == 422
    assert outcome_count(app) == before


    """Two tabs polling at once never fail: before CP-6, core `get_db` gave a 500 here (a connection crossing threads)."""
    """Two tabs polling at once: a connection must not be refused for crossing threads (it was a 500 under load)."""
    from concurrent.futures import ThreadPoolExecutor

    ids = [create(client)["id"] for _ in range(4)]

    def poll(i: int) -> int:
        return client.get(f"/api/referral/handovers/{ids[i % 4]}").status_code

    with ThreadPoolExecutor(max_workers=8) as pool:
        codes = list(pool.map(poll, range(80)))
    assert set(codes) == {200}


def test_expired_summary_text_is_emptied(client, app, later):
    h = create(client, expiresInHours=24)
    later(25)
    assert client.get(f"/api/referral/handovers/{h['id']}").status_code == 410  # still 410, not 404
    (row,) = rows(app)
    assert row["summary"] == "{}" and "sha256" not in row["summary"]


GRAPH = {
    "nodes": 2, "edges": 1, "earliestObservedUrl": "https://t.me/demo_dhaka_gossip/412",
    "posts": [
        {"n": 1, "kind": "post", "platform": "telegram", "label": "demo_dhaka_gossip/412",
         "url": "https://t.me/demo_dhaka_gossip/412", "at": "2026-11-02T18:20:00.000Z", "earliest": True},
        {"n": 2, "kind": "post", "platform": "instagram", "label": "@demo_city_mirror", "at": "2026-11-04T09:00:00.000Z", "earliest": False},
    ],
    "links": [{"source": 1, "target": 2, "label": "edited_copy"}],
}


def test_a_hand_over_carries_the_source_graph_and_the_redaction_counts(client):
    # CP-14: the observed source graph and what the survivor hid reach the partner exactly as sent
    h = create(client, summary={**SUMMARY, "graph": GRAPH, "redactions": [{"kind": "phone", "count": 1}]})
    seen = client.get(f"/api/referral/partner/handovers/by-token/{h['token']}").json()["summary"]
    assert [(p["n"], p["label"], p["earliest"]) for p in seen["graph"]["posts"]] == [(1, "demo_dhaka_gossip/412", True), (2, "@demo_city_mirror", False)]
    assert seen["graph"]["links"][0]["source"] == 1 and seen["graph"]["links"][0]["target"] == 2
    assert seen["redactions"] == [{"kind": "phone", "count": 1}]


def test_a_graph_link_with_an_unknown_label_or_an_extra_field_is_refused(client):
    bad = {**GRAPH, "links": [{"source": 1, "target": 2, "label": "original_source"}]}
    assert client.post("/api/referral/handovers", json={**BODY, "summary": {**SUMMARY, "graph": bad}}).status_code == 422
    extra = {**GRAPH, "posts": [{**GRAPH["posts"][0], "creator": "x"}]}
    assert client.post("/api/referral/handovers", json={**BODY, "summary": {**SUMMARY, "graph": extra}}).status_code == 422
