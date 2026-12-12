"""T-AI-STATES, T-AI-NOSTORE, T-AI-FALLBACK, T-GUARD-AI, T-WORDING (API part) for the AI check (spec 8.6, 9.1)."""
import json
import re
import sqlite3
import tempfile
from pathlib import Path

import pytest

from app.modules.analysis import model

cv2 = pytest.importorskip("cv2")  # the AI layer is optional; without OpenCV these tests have nothing to test
np = pytest.importorskip("numpy")

URL = "/api/analysis/image"
CONSENT = {"x-deeptrace-consent": "analyse-in-memory"}
S1 = Path(__file__).resolve().parents[3] / "web/src/core/demo/img/s1-screenshot.png"
BANNED = re.compile(r"\b(fake|real|authentic|abusive|creator|original source|deepfake|realism)\b", re.I)


def png(w: int, h: int) -> bytes:
    """A flat grey picture of the given size."""
    ok, buf = cv2.imencode(".png", np.full((h, w, 3), 128, np.uint8))
    assert ok
    return buf.tobytes()


def words(text: str) -> str:
    """Response text without the model's own published name (a proper noun, shown only as attribution)."""
    return text.replace(model.MODEL_ID, "")


def post(client, body: bytes, ctype: str = "image/png", headers: dict | None = None):
    return client.post(URL, content=body, headers={"content-type": ctype, **(CONSENT if headers is None else headers)})


@pytest.fixture
def fake_model(monkeypatch):
    """Forces the classifier's probability, so every threshold can be tested without the 343 MB model."""
    box = {"p": 0.5}
    monkeypatch.setattr(model, "_model", lambda: object())
    monkeypatch.setattr(model, "infer", lambda rgb: (box["p"], [0.0] * 768))
    return box


# --- T-AI-STATES ------------------------------------------------------------------------------------------
@pytest.mark.parametrize("p, state, band, reason", [
    (0.99, "indicators_found", "high", "model_indicators"),
    (0.85, "indicators_found", "high", "model_indicators"),
    (0.84, "indicators_found", "medium", "model_indicators"),
    (0.65, "indicators_found", "medium", "model_indicators"),
    (0.64, "cannot_assess", None, "model_uncertain"),
    (0.36, "cannot_assess", None, "model_uncertain"),
    (0.35, "no_indicators", "medium", "model_no_indicators"),
    (0.16, "no_indicators", "medium", "model_no_indicators"),
    (0.15, "no_indicators", "high", "model_no_indicators"),
    (0.0, "no_indicators", "high", "model_no_indicators"),
])
def test_each_threshold_maps_to_its_state_and_band(client, fake_model, p, state, band, reason):
    fake_model["p"] = p
    r = post(client, png(128, 128))
    assert r.status_code == 200
    a = r.json()["assessment"]
    assert (a["state"], a["band"], a["reasons"]) == (state, band, [reason])
    assert len(r.json()["embedding"]) == 768
    assert set(a) == {"state", "band", "reasons", "model", "ranAt"}  # no score, no probability, no label


def test_too_small_and_undecodable_cannot_be_assessed(client, fake_model):
    small = post(client, png(63, 200)).json()
    assert (small["assessment"]["state"], small["assessment"]["reasons"]) == ("cannot_assess", ["too_small"])
    assert small["embedding"] is None
    junk = post(client, b"\x89PNG not really a picture").json()
    assert (junk["assessment"]["state"], junk["assessment"]["reasons"]) == ("cannot_assess", ["unsupported_format"])


def test_decompression_bomb_is_refused_unread(client, fake_model):
    # 8000 x 6000 = 48 million pixels of one colour: a few hundred KB as PNG, but over OpenCV's 40-million cap
    import cv2
    import numpy as np
    ok, buf = cv2.imencode(".png", np.zeros((6000, 8000), np.uint8))
    assert ok and len(buf) < 5_000_000
    r = post(client, buf.tobytes()).json()
    assert (r["assessment"]["state"], r["assessment"]["reasons"]) == ("cannot_assess", ["unsupported_format"])


def test_no_response_uses_a_banned_word(client, fake_model):
    for p in (0.99, 0.7, 0.5, 0.2, 0.01):
        fake_model["p"] = p
        assert not BANNED.search(words(post(client, png(100, 100)).text))
    assert not BANNED.search(words(client.get("/api/analysis/model").text))


@pytest.mark.skipif(not model.available(), reason="model folder absent (npm run setup:ai)")
def test_real_model_answers_s1_with_a_state_and_an_embedding(client):
    r = post(client, S1.read_bytes())
    assert r.status_code == 200
    body = r.json()
    assert body["assessment"]["state"] in ("indicators_found", "no_indicators", "cannot_assess")
    assert body["assessment"]["model"] == {"id": model.MODEL_ID, "licence": "Apache-2.0"}
    assert len(body["embedding"]) == 768
    assert not BANNED.search(words(r.text))


# --- T-AI-FALLBACK ----------------------------------------------------------------------------------------
def test_missing_model_folder_gives_cannot_assess(client, monkeypatch, tmp_path):
    monkeypatch.setattr(model, "MODEL_DIR", tmp_path / "nowhere")
    model.reset()
    try:
        r = post(client, png(128, 128))
        assert r.status_code == 200
        assert r.json()["assessment"]["reasons"] == ["model_unavailable"]
        assert r.json()["assessment"]["state"] == "cannot_assess"
        assert r.json()["embedding"] is None
        assert client.get("/api/analysis/model").json()["available"] is False
    finally:
        model.reset()


# --- T-GUARD-AI ---------------------------------------------------------------------------------------------
def test_no_consent_header_is_428(client, fake_model):
    assert post(client, png(100, 100), headers={}).status_code == 428
    assert post(client, png(100, 100), headers={"x-deeptrace-consent": "yes"}).status_code == 428


def test_over_5_mb_is_413(client, fake_model):
    assert post(client, b"\0" * 5_000_001).status_code == 413

    def chunks():  # no Content-Length: only the streaming count can catch it
        for _ in range(77):
            yield b"\0" * 65_536

    assert client.post(URL, content=chunks(), headers={"content-type": "image/png", **CONSENT}).status_code == 413


@pytest.mark.parametrize("ctype", ["application/json", "multipart/form-data; boundary=x", "application/octet-stream", "image/gif"])
def test_other_types_on_the_image_path_are_415(client, fake_model, ctype):
    assert post(client, png(100, 100), ctype=ctype).status_code == 415


def test_images_to_any_other_path_are_still_415(client):
    """T-GUARD is unchanged: the exception is one exact path, even with the consent header."""
    for path in ("/api/receipts", "/api/analysis/image/", "/api/analysis/model", "/api/discover/search"):
        r = client.post(path, content=png(100, 100), headers={"content-type": "image/png", **CONSENT})
        assert r.status_code == 415, path


def test_repeated_consent_header_is_refused(client, fake_model):
    r = client.post(URL, content=png(100, 100), headers=[("content-type", "image/png"),
                    ("x-deeptrace-consent", "analyse-in-memory"), ("x-deeptrace-consent", "analyse-in-memory")])
    assert r.status_code == 415


# --- T-AI-NOSTORE -------------------------------------------------------------------------------------------
def _files(root: Path) -> set[str]:
    skip = {"__pycache__", ".pytest_cache", ".venv", "models"}
    # The dev database (and its -wal/-shm files) may be open by a running dev server; the test database is checked below.
    return {str(p) for p in root.rglob("*") if p.is_file() and not skip & set(p.parts) and not p.name.startswith("deeptrace.db")}


def test_nothing_is_stored(client, app, monkeypatch):
    if not model.available():  # without the model, still prove the request path stores nothing
        monkeypatch.setattr(model, "_model", lambda: object())
        monkeypatch.setattr(model, "infer", lambda rgb: (0.5, [0.0] * 768))
    api_root = Path(__file__).resolve().parents[2]
    tmp = Path(tempfile.gettempdir())
    before_api, before_tmp = _files(api_root), set(map(str, tmp.iterdir()))
    picture = S1.read_bytes()
    assert post(client, picture).status_code == 200
    assert _files(api_root) == before_api, "a file appeared under apps/api"
    new_tmp = set(map(str, tmp.iterdir())) - before_tmp
    for f in new_tmp:  # a new temp file of another process is fine; one holding the picture is not
        try:
            assert Path(f).read_bytes()[:8] != picture[:8], "picture in temp"
        except (PermissionError, IsADirectoryError, FileNotFoundError):
            pass

    db = app.state.settings.db_path
    raw = db.read_bytes()
    assert picture[:64] not in raw and b"\x89PNG" not in raw
    conn = sqlite3.connect(db)
    try:
        for (table,) in conn.execute("SELECT name FROM sqlite_master WHERE type='table'"):
            cols = [c[1] for c in conn.execute(f"PRAGMA table_info({table})")]
            for col in cols:
                n = conn.execute(f"SELECT COUNT(*) FROM {table} WHERE typeof({col}) = 'blob'").fetchone()[0]
                assert n == 0, f"BLOB in {table}.{col}"
        row = conn.execute("SELECT * FROM audit WHERE path_template LIKE '%/image'").fetchone()
        cols = [c[1] for c in conn.execute("PRAGMA table_info(audit)")]
        assert row is not None and set(cols) <= {"id", "at", "method", "path_template", "status"}
    finally:
        conn.close()


def test_recalibrated_head_ships_and_is_complete():
    """T-HEAD: the head trained on public datasets is in the repository, with its out-of-scope cut-off."""
    from app.modules.analysis import model
    h = model._head()
    assert h is not None and {"layers", "mu", "sd", "w", "b", "ood"} <= set(h)
    assert h["w"].shape == h["mu"].shape == (768 * (len(h["layers"]) + 1),) and float(h["ood"]) > 0
