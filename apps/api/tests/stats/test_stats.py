"""Anonymised stats (p3-salwa, FR-10.2): T-K10, any group under 10 is absent, never rounded or flagged."""
import sqlite3

from app.core.outcomes import SEED_GROUPS
from app.modules.stats.router import K_MIN


def stats(client):
    r = client.get("/api/stats/anonymised")
    assert r.status_code == 200, r.text
    return r.json()


def groups(body):
    return {(g["caseType"], g["outcome"]): g["n"] for g in body}


def add_rows(app, case_type, outcome, n):
    conn = sqlite3.connect(app.state.settings.db_path)
    conn.executemany("INSERT INTO outcome (case_type, outcome, institution, week) VALUES (?, ?, 'demo-ngo', '2026-W49')",
                     [(case_type, outcome)] * n)
    conn.commit()
    conn.close()


def test_k10_nine_rows_are_absent_ten_are_present(client, app):
    # T-K10: two groups the seed does not have; one gets 9 rows, the other 10.
    assert ("fake_image", "no_response") not in SEED_GROUPS and ("helping_someone", "removed") not in SEED_GROUPS
    add_rows(app, "fake_image", "no_response", 9)
    add_rows(app, "helping_someone", "removed", 10)
    g = groups(stats(client))
    assert ("fake_image", "no_response") not in g
    assert g[("helping_someone", "removed")] == 10


def test_the_seeded_group_of_seven_is_never_returned(client):
    g = groups(stats(client))
    assert SEED_GROUPS[("money_demand", "closed_by_survivor")] == 7
    assert ("money_demand", "closed_by_survivor") not in g
    # every other seeded group is shown with its exact count
    assert g == {k: n for k, n in SEED_GROUPS.items() if n >= K_MIN}


def test_every_group_is_at_least_k_and_holds_only_type_outcome_and_count(client):
    body = stats(client)
    assert body and all(set(row) == {"caseType", "outcome", "n"} and row["n"] >= K_MIN for row in body)


def test_read_only(client):
    before = stats(client)
    assert client.post("/api/stats/anonymised", json={}).status_code == 405
    assert client.delete("/api/stats/anonymised").status_code == 405
    assert stats(client) == before
