"""Shared pytest fixtures: every test gets a fresh app on its own temporary SQLite file."""
import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture
def app(tmp_path, monkeypatch):
    """A fresh app whose database lives in tmp_path, so tests never touch apps/api/deeptrace.db."""
    monkeypatch.setenv("DEEPTRACE_DB", str(tmp_path / "test.db"))
    monkeypatch.delenv("DEEPTRACE_SERVE_WEB", raising=False)
    return create_app()


@pytest.fixture
def client(app):
    """A test client with the lifespan run (tables created)."""
    with TestClient(app) as c:
        yield c
