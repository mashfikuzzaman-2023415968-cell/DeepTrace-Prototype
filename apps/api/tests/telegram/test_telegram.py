"""Telegram (spec 4.5, 5.3; p2-sara): public-link intake and related posts, only in the channels a case links.

T-ANCHOR: the beat-3 flow never returns `demo_night_feed/58` (the same picture, in a channel nobody linked): this is
the live proof that nothing is crawled (Q-N5).
"""
import sqlite3

import pytest

from app.core.demo_hashes import demo_hashes

LOCK = demo_hashes()
BEAT3_LINKS = [
    "https://t.me/demo_dhaka_gossip/412",
    "https://t.me/demo_campus_talk/77",
    "https://t.me/demo_city_updates/1305",
]
BEAT3_CHANNELS = ["demo_dhaka_gossip", "demo_campus_talk", "demo_city_updates"]


def resolve(client, url):
    return client.post("/api/telegram/resolve", json={"url": url})


def related(client, phashes, channels):
    return client.post("/api/telegram/related", json={"phashes": phashes, "channels": channels})


def test_resolve_gives_the_public_facts_of_a_post(client):
    r = resolve(client, "https://t.me/demo_campus_talk/77")
    assert r.status_code == 200
    assert r.json() == {
        "channel": "demo_campus_talk", "post": 77, "postedAt": "2026-11-02T21:05:00.000Z", "views": 920,
        "forwardedFrom": "demo_dhaka_gossip", "phash": LOCK["B_origin"], "simulated": True,
    }


def test_a_post_with_no_forward_has_no_forwarded_from(client):
    body = resolve(client, "https://t.me/demo_dhaka_gossip/412").json()
    assert "forwardedFrom" not in body and body["simulated"] is True


def test_every_fixture_hash_comes_from_the_lock_file(client):
    expected = {412: "B_origin", 77: "B_origin", 1305: "B_copy1", 1311: "B_copy2"}
    for url in BEAT3_LINKS + ["https://t.me/demo_city_updates/1311"]:
        body = resolve(client, url).json()
        assert body["phash"] == LOCK[expected[body["post"]]]


@pytest.mark.parametrize("url", [
    "https://example.com/demo_dhaka_gossip/412",  # another host
    "http://t.me/demo_dhaka_gossip/412",  # not https
    "https://t.me/+AbCdEfGh123",  # a private invite link
    "https://t.me/demo_dhaka_gossip",  # a channel, not a post
    "https://t.me/abc/412",  # a channel name too short
    "https://t.me/demo_dhaka_gossip/412?single",  # anything after the post number
    "https://t.me/demo_dhaka_gossip/412\n",
])
def test_resolve_refuses_any_other_shape(client, url):
    assert resolve(client, url).status_code == 422


def test_resolve_unknown_post_is_404(client):
    assert resolve(client, "https://t.me/demo_dhaka_gossip/999").status_code == 404


def test_resolve_refuses_an_extra_field(client):
    r = client.post("/api/telegram/resolve", json={"url": BEAT3_LINKS[0], "image": "data:image/png;base64,AAAA"})
    assert r.status_code == 422


def test_t_anchor_beat3_never_returns_the_unlinked_channel(client):
    # The caseworker pastes the three links of beat 3, then asks for related posts with the case's one pHash.
    for url in BEAT3_LINKS:
        assert resolve(client, url).status_code == 200
    r = related(client, [LOCK["B_origin"]], BEAT3_CHANNELS)
    assert r.status_code == 200
    found = [(p["channel"], p["post"]) for p in r.json()]
    # Every post of those channels within Hamming 10 (412 and 77 at 0, 1305 at 4, 1311 at 6), oldest first...
    assert found == [("demo_dhaka_gossip", 412), ("demo_campus_talk", 77), ("demo_city_updates", 1305), ("demo_city_updates", 1311)]
    # ...and never demo_night_feed/58, although it holds the same picture (B_copy2, 6 bits): nobody linked that channel.
    assert all(channel != "demo_night_feed" for channel, _ in found)
    assert all(p["simulated"] is True for p in r.json())


def test_related_looks_only_in_the_channels_given(client):
    only_night = related(client, [LOCK["B_origin"]], ["demo_night_feed"]).json()
    assert [(p["channel"], p["post"]) for p in only_night] == [("demo_night_feed", 58)]  # 61 is unrelated (32 bits)
    assert related(client, [LOCK["B_origin"]], ["demo_unknown_channel"]).json() == []


def test_related_keeps_the_hamming_band(client):
    # From B_copy2 (1311): 1305 is 10 bits away (B_copy1 vs B_copy2 are disjoint flips of 4 and 6), still "likely".
    posts = related(client, [LOCK["B_copy2"]], ["demo_city_updates"]).json()
    assert sorted(p["post"] for p in posts) == [1305, 1311]
    assert related(client, [LOCK["U_unrelated2"]], BEAT3_CHANNELS).json() == []  # 34 bits from A, far from B


def test_channel_names_ignore_case(client):
    assert resolve(client, "https://t.me/Demo_Dhaka_Gossip/412").status_code == 200
    assert len(related(client, [LOCK["B_origin"]], ["DEMO_DHAKA_GOSSIP"]).json()) == 1


@pytest.mark.parametrize("body", [
    {"phashes": [], "channels": BEAT3_CHANNELS},  # empty list
    {"phashes": [LOCK["B_origin"]], "channels": []},  # empty list
    {"phashes": ["not-a-hash"], "channels": BEAT3_CHANNELS},  # not 16 hex
    {"phashes": [LOCK["B_origin"].upper()], "channels": BEAT3_CHANNELS},  # uppercase
    {"phashes": [LOCK["B_origin"]], "channels": ["t.me/demo_dhaka_gossip"]},  # not a channel name
    {"phashes": [LOCK["B_origin"]], "channels": BEAT3_CHANNELS, "image": "data:image/png;base64,AAAA"},  # extra
    {"phashes": [LOCK["B_origin"]] * 51, "channels": BEAT3_CHANNELS},  # more than a case has
])
def test_related_refuses_bad_bodies(client, body):
    assert client.post("/api/telegram/related", json=body).status_code == 422


def test_an_image_body_never_reaches_the_routes(client):
    for path in ("/api/telegram/resolve", "/api/telegram/related"):
        r = client.post(path, content=b"\x89PNG\r\n\x1a\n" + b"\0" * 64, headers={"content-type": "image/png"})
        assert r.status_code == 415  # the zero-image guard refuses before the route runs


def test_the_server_stores_nothing_from_a_lookup(client, app):
    resolve(client, BEAT3_LINKS[0])
    related(client, [LOCK["B_origin"]], BEAT3_CHANNELS)
    conn = sqlite3.connect(app.state.settings.db_path)
    try:
        tables = [n for (n,) in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'").fetchall()]
        rows = [r for t in tables if t != "outcome" for r in conn.execute(f"SELECT * FROM {t}").fetchall()]
    finally:
        conn.close()
    text = " ".join(map(str, rows))
    assert "demo_dhaka_gossip" not in text and LOCK["B_origin"] not in text  # the audit has method, path, status only
