"""/api/health, module discovery and the optional SPA serving of `npm run demo`."""
from fastapi.testclient import TestClient

from app.core.discovery import api_modules
from app.main import create_app


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["ok"] is True and r.json()["version"]


def test_all_api_modules_are_discovered():
    assert api_modules() == ["analysis", "assist", "discover", "exposure", "monitoring", "receipts", "referral", "stats", "telegram", "trace"]


def test_spa_fallback(tmp_path, monkeypatch):
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<title>Notes</title>")
    (dist / "assets/app.js").write_text("ok")
    (tmp_path / "secret.txt").write_text("outside dist")
    monkeypatch.setenv("DEEPTRACE_DB", str(tmp_path / "t.db"))
    monkeypatch.setenv("DEEPTRACE_SERVE_WEB", "1")
    monkeypatch.setenv("DEEPTRACE_WEB_DIST", str(dist))
    with TestClient(create_app()) as c:
        assert c.get("/assets/app.js").text == "ok"
        assert "Notes" in c.get("/app/seal").text          # client route -> index.html
        assert "Notes" in c.get("/assets/%2e%2e/%2e%2e/secret.txt").text  # traversal never escapes dist
        assert c.get("/api/nope").status_code == 404        # unknown API path is not the web page
        assert c.get("/api/health").json()["ok"] is True
