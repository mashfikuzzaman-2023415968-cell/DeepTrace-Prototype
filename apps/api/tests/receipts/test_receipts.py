"""Receipts (spec 4.5, p1-sara): sign and verify the server's time for a hash, and accept nothing else."""
import hashlib
import hmac
import sqlite3
from datetime import datetime, timezone

import pytest

SHA_ABC = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"  # SHA-256("abc"), the Appendix E vector
BAD_HASHES = [
    "",
    "abc",
    SHA_ABC[:-1],  # 63 characters
    SHA_ABC.replace("a", "g"),  # not hex
    SHA_ABC.upper(),  # uppercase is refused: the phone always sends lowercase
]


def sign(secret: str, sha256: str, server_time: str) -> str:
    """The documented formula, written here again on purpose: the test must not trust the router's own helper."""
    return hmac.new(secret.encode(), f"{sha256}|{server_time}".encode(), hashlib.sha256).hexdigest()


@pytest.fixture
def receipt(client):
    """A receipt issued for SHA_ABC."""
    r = client.post("/api/receipts", json={"sha256": SHA_ABC})
    assert r.status_code == 200
    return r.json()


def test_happy_path(client, receipt):
    assert set(receipt) == {"sha256", "serverTime", "sig"}  # nothing else is ever returned
    assert receipt["sha256"] == SHA_ABC
    assert len(receipt["sig"]) == 64 and receipt["sig"] == receipt["sig"].lower()
    datetime.fromisoformat(receipt["serverTime"])  # a real time, in the shape JavaScript's toISOString() gives


def test_signature_is_the_documented_hmac(client, app, receipt):
    assert receipt["sig"] == sign(app.state.settings.secret, SHA_ABC, receipt["serverTime"])


def flip(field: str, value: str) -> str:
    """The value with its last digit changed (the trailing Z of a time is kept), so it is still the same shape."""
    i = len(value) - 1 - (field == "serverTime")
    return value[:i] + ("0" if value[i] != "0" else "1") + value[i + 1:]


def test_the_time_is_the_server_clock_not_a_fixed_value(client, receipt):
    now = datetime.now(timezone.utc)
    assert 0 <= (now - datetime.fromisoformat(receipt["serverTime"])).total_seconds() < 60


def test_verify_accepts_a_real_receipt(client, receipt):
    assert client.post("/api/receipts/verify", json=receipt).json() == {"valid": True}


@pytest.mark.parametrize("field", ["sha256", "serverTime", "sig"])
def test_a_tampered_receipt_fails(client, receipt, field):
    assert client.post("/api/receipts/verify", json={**receipt, field: flip(field, receipt[field])}).json() == {"valid": False}


def test_a_receipt_from_another_secret_fails(client, receipt):
    other = sign("another-secret", receipt["sha256"], receipt["serverTime"])
    assert client.post("/api/receipts/verify", json={**receipt, "sig": other}).json() == {"valid": False}


@pytest.mark.parametrize("bad", BAD_HASHES, ids=["empty", "short", "63", "not-hex", "uppercase"])
def test_a_hash_that_is_not_64_lowercase_hex_is_422(client, bad):
    assert client.post("/api/receipts", json={"sha256": bad}).status_code == 422


def test_a_missing_or_extra_field_is_422(client):
    assert client.post("/api/receipts", json={}).status_code == 422
    assert client.post("/api/receipts", json={"sha256": SHA_ABC, "image": "data:image/png;base64,AAAA"}).status_code == 422


def test_verify_refuses_a_bad_shape(client, receipt):
    assert client.post("/api/receipts/verify", json={k: v for k, v in receipt.items() if k != "sig"}).status_code == 422
    assert client.post("/api/receipts/verify", json={**receipt, "sig": "not hex"}).status_code == 422


def test_an_image_body_never_reaches_the_route(client):
    r = client.post("/api/receipts", content=b"\x89PNG\r\n\x1a\n" + b"\0" * 100, headers={"content-type": "image/png"})
    assert r.status_code == 415  # the zero-image guard refuses before the route runs


def test_the_server_stores_no_hash(client, app, receipt):
    path = app.state.settings.db_path
    conn = sqlite3.connect(path)
    try:
        tables = [name for (name,) in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'").fetchall()]
        rows = [row for table in tables for row in conn.execute(f"SELECT * FROM {table}").fetchall()]
    finally:
        conn.close()
    assert rows, "the audit table should have the request"
    assert all(SHA_ABC not in " ".join(map(str, row)) for row in rows)  # not in any table
    assert SHA_ABC.encode() not in path.read_bytes()  # and not anywhere in the database file, not even freed pages
