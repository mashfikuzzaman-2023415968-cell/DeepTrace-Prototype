"""T-DISCOVER and T-BYURL (spec 9.1): Find copies searches only the authorised collection, finds every planted
variant with the expected match type, never a decoy, flags the earliest matched post, and never fetches a link."""
import hashlib
import json
import socket
from pathlib import Path

import pytest

from app.core.demo_hashes import demo_hashes
from app.modules.discover import router as discover

POSTS = json.loads(discover.DATA.read_text(encoding="utf-8"))["posts"]
IMG = Path(__file__).resolve().parents[3] / "web/src/core/demo/img"
BANNED = ("original", "creator", "source", "fake", "real", "authentic", "abusive")


def family(f: str) -> list[dict]:
    return [p for p in POSTS if p["family"] == f]


def query(post: dict, *, embedding: bool = True, sha: bool = True) -> dict:
    """What the phone sends for one sealed picture: fingerprints only."""
    body = {"phash": post["phash"]}
    if sha:
        body["sha256"] = post["sha256"]
    if embedding:
        body["embedding"] = post["embedding"]
    return body


@pytest.mark.parametrize("fam", ["A", "B"])
def test_every_planted_variant_is_found_and_no_decoy(client, fam):
    origin = next(p for p in family(fam) if p["variant"] == "original")
    r = client.post("/api/discover/search", json=query(origin))
    assert r.status_code == 200
    body = r.json()
    ids = [m["id"] for m in body["matches"]]
    assert sorted(ids) == sorted(p["id"] for p in family(fam))  # all of the family, nothing else (no decoy, no other family)
    kinds = {m["id"]: m["matchType"] for m in body["matches"]}
    assert kinds[origin["id"]] == "exact"
    for p in family(fam):
        if p is not origin:
            assert kinds[p["id"]] == ("near" if p["variant"].startswith(("resized", "jpeg")) else "edited"), p["variant"]
    assert body["collection"]["simulated"] is True and body["collection"]["size"] == len(POSTS)


def test_without_an_embedding_only_exact_and_near_copies_are_found(client):
    origin = next(p for p in family("A") if p["variant"] == "original")
    found = client.post("/api/discover/search", json=query(origin, embedding=False)).json()["matches"]
    assert {m["matchType"] for m in found} <= {"exact", "near"}
    assert {m["id"] for m in found} == {"c01", "c02", "c03"}


def test_matches_come_only_from_the_collection_sorted_and_earliest_flagged(client):
    origin = next(p for p in family("B") if p["variant"] == "original")
    found = client.post("/api/discover/search", json=query(origin)).json()["matches"]
    ids = {p["id"] for p in POSTS}
    assert all(m["id"] in ids and m["simulated"] is True for m in found)
    assert [m["postedAt"] for m in found] == sorted(m["postedAt"] for m in found)
    assert [m["earliestObserved"] for m in found] == [True] + [False] * (len(found) - 1)
    assert found[0]["url"] == "https://t.me/demo_dhaka_gossip/412"
    assert {m["similarity"] for m in found} == {"likely_same", "possibly_edited"}


def test_no_internal_field_or_banned_word_leaves(client):
    origin = next(p for p in family("A") if p["variant"] == "original")
    r = client.post("/api/discover/search", json=query(origin))
    for m in r.json()["matches"]:
        assert not {"family", "variant", "sha256", "phash", "embedding"} & set(m)
    keys_and_words = json.dumps([{k: v for k, v in m.items() if k not in ("url", "handle", "caption")} for m in r.json()["matches"]])
    assert not any(w in keys_and_words.lower() for w in BANNED)


def test_an_unrelated_picture_finds_nothing(client):
    decoy = family("U")[0]
    found = client.post("/api/discover/search", json=query(decoy)).json()["matches"]
    assert [m["id"] for m in found] == [decoy["id"]]  # only itself (exact), no family post


@pytest.mark.parametrize("bad", [
    {"phash": "xyz"},
    {"phash": "fa6a856678c84357", "sha256": "abc"},
    {"phash": "fa6a856678c84357", "embedding": [0.1] * 767},
    {"phash": "fa6a856678c84357", "limit": 21},
    {"phash": "fa6a856678c84357", "image": "data:image/png;base64,AAAA"},
])
def test_bad_queries_are_422(client, bad):
    assert client.post("/api/discover/search", json=bad).status_code == 422


def test_the_python_phash_equals_the_phone_lock_for_both_origins():
    """The build script's pHash port gives the very bits the browser locked (spec 5.3), so `near` means the same thing."""
    pytest.importorskip("PIL")
    from app.modules.discover.phash import phash

    lock = demo_hashes()
    assert phash((IMG / "s1-screenshot.png").read_bytes()) == lock["A_origin"]
    assert phash((IMG / "s5-screenshot.png").read_bytes()) == lock["B_origin"]


def test_collection_originals_are_the_demo_pictures():
    """A live seal of the bundled S1 picture is an exact match of the family's first post."""
    a = next(p for p in family("A") if p["variant"] == "original")
    assert a["sha256"] == hashlib.sha256((IMG / "s1-screenshot.png").read_bytes()).hexdigest()
    assert a["phash"] == demo_hashes()["A_origin"]


# --- T-BYURL ----------------------------------------------------------------------------------------------
def test_by_url_finds_a_collection_post_without_any_network_call(client, monkeypatch):
    def no_network(*a, **k):
        raise AssertionError("discover tried to open a network connection")

    monkeypatch.setattr(socket, "create_connection", no_network)
    monkeypatch.setattr(socket.socket, "connect", no_network)
    r = client.post("/api/discover/by-url", json={"url": "https://T.me/demo_dhaka_gossip/412/?utm=x"})
    assert r.status_code == 200
    body = r.json()
    assert body["post"]["handle"] == "demo_dhaka_gossip" and body["post"]["simulated"] is True
    assert len(body["embedding"]) == 768 and len(body["phash"]) == 16 and len(body["sha256"]) == 64
    assert not {"family", "variant"} & set(body["post"])


def test_by_url_404_for_any_other_link(client, monkeypatch):
    monkeypatch.setattr(socket, "create_connection", lambda *a, **k: (_ for _ in ()).throw(AssertionError("network")))
    r = client.post("/api/discover/by-url", json={"url": "https://facebook.com/someone.real/posts/1"})
    assert r.status_code == 404 and r.json()["detail"] == "not in the authorised collection"


@pytest.mark.parametrize("url", ["http://t.me/demo_dhaka_gossip/412", "t.me/demo_dhaka_gossip/412", "https://" + "a" * 300])
def test_by_url_refuses_non_https_or_long_links(client, url):
    assert client.post("/api/discover/by-url", json={"url": url}).status_code == 422
