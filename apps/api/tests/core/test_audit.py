"""T-AUDIT (spec 9.1, FR-11.2): an audit row holds method, path template, status and time, and nothing else."""
import sqlite3


def rows(app):
    conn = sqlite3.connect(app.state.settings.db_path)
    conn.row_factory = sqlite3.Row
    try:
        return [dict(r) for r in conn.execute("SELECT * FROM audit ORDER BY id")]
    finally:
        conn.close()


def test_row_has_only_the_allowed_columns_and_no_query_value(app, client):
    client.get("/api/health?case=NT-7K4Q")
    [row] = rows(app)
    assert set(row) == {"id", "at", "method", "path_template", "status"}
    assert (row["method"], row["path_template"], row["status"]) == ("GET", "/api/health", 200)
    assert row["at"].endswith("+00:00")  # UTC
    assert "NT-7K4Q" not in str(row)


def test_template_not_raw_path(app, client):
    @app.get("/api/_test/h/{token}")
    def by_token(token: str) -> dict:
        return {}

    client.get("/api/_test/h/secret-token-123")
    [row] = rows(app)
    assert row["path_template"] == "/api/_test/h/{token}"
    assert "secret-token-123" not in str(row)


def test_rejected_upload_is_audited_without_its_path_or_body(app, client):
    client.post("/api/whatever/NT-7K4Q", content=b"\x89PNG", headers={"content-type": "image/png"})
    [row] = rows(app)
    assert (row["method"], row["path_template"], row["status"]) == ("POST", "unmatched", 415)
    assert "NT-7K4Q" not in str(row)


def test_no_blob_column_anywhere(app, client):
    """Privacy check of 9.4: the SQLite file has no BLOB column."""
    conn = sqlite3.connect(app.state.settings.db_path)
    try:
        tables = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")]
        types = [c[2].upper() for t in tables for c in conn.execute(f"PRAGMA table_info({t})")]
    finally:
        conn.close()
    # No declared type means BLOB affinity in SQLite, and LONGBLOB and the like hold bytes too (#38).
    assert not [t for t in types if t == "" or "BLOB" in t]
