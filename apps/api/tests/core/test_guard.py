"""T-GUARD (spec 9.1): the server refuses every non-JSON body and every body over 64 KB."""
import json

import pytest

from app.core.contracts import ReceiptRequest

SHA_ABC = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"


@pytest.fixture
def echo(app):
    """A test-only POST and DELETE route (nothing like it ships) so the guard has something behind it."""

    @app.post("/api/_test/echo")
    def post_echo(body: ReceiptRequest) -> dict:
        return {"sha256": body.sha256}

    @app.delete("/api/_test/echo/{item_id}", status_code=204)
    def delete_echo(item_id: str) -> None:
        return None


@pytest.mark.parametrize("ctype", ["image/png", "multipart/form-data; boundary=x", "application/octet-stream"])
def test_non_json_body_is_415(client, echo, ctype):
    r = client.post("/api/_test/echo", content=b"\x89PNG\r\n\x1a\n" + b"\0" * 100, headers={"content-type": ctype})
    assert r.status_code == 415


def test_body_without_content_type_is_415(client, echo):
    r = client.post("/api/_test/echo", content=b"{}", headers={"content-type": ""})
    assert r.status_code == 415


def test_duplicate_content_type_is_415(client, echo):
    """Security review finding: image/png first (what Starlette reads) + application/json last must not pass."""
    r = client.post("/api/_test/echo", content=b"\x89PNG\r\n\x1a\n",
                    headers=[("content-type", "image/png"), ("content-type", "application/json")])
    assert r.status_code == 415


def test_json_body_over_64kb_is_413(client, echo):
    body = b'{"sha256": "' + b"a" * (65_537 - 14) + b'"}'
    assert len(body) == 65_537
    r = client.post("/api/_test/echo", content=body, headers={"content-type": "application/json"})
    assert r.status_code == 413


def test_streamed_body_over_64kb_is_413_even_without_content_length(client, echo):
    def chunks():  # chunked transfer: no Content-Length, so only the streaming count can catch it
        for _ in range(9):
            yield b" " * 8_192

    r = client.post("/api/_test/echo", content=chunks(), headers={"content-type": "application/json"})
    assert r.status_code == 413


def test_valid_json_passes(client, echo):
    r = client.post("/api/_test/echo", json={"sha256": SHA_ABC})
    assert r.status_code == 200 and r.json() == {"sha256": SHA_ABC}


def test_json_with_charset_passes(client, echo):
    r = client.post("/api/_test/echo", content=json.dumps({"sha256": SHA_ABC}),
                    headers={"content-type": "application/json; charset=utf-8"})
    assert r.status_code == 200


def test_stray_image_field_is_422(client, echo):
    r = client.post("/api/_test/echo", json={"sha256": SHA_ABC, "image": "data:image/png;base64,AAAA"})
    assert r.status_code == 422


def test_get_and_bodyless_delete_pass(client, echo):
    assert client.get("/api/health").status_code == 200
    assert client.delete("/api/_test/echo/abc").status_code == 204
