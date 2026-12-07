"""The outcome table: 240 fictional rows, exactly one group under 10 (of 7), content-free, seeded once."""
import json

from app.core.db import connect, init_core
from app.core.demo_hashes import LOCK_FILE, demo_hashes, hamming, resolve_phash
from app.core.outcomes import SEED_GROUPS


def test_outcome_table_seeded_at_startup(client, app):
    conn = connect(app.state.settings.db_path)
    try:
        assert conn.execute("SELECT COUNT(*) FROM outcome").fetchone()[0] == 240
        groups = conn.execute("SELECT case_type, outcome, COUNT(*) n FROM outcome GROUP BY 1, 2").fetchall()
        small = [(g["case_type"], g["outcome"], g["n"]) for g in groups if g["n"] < 10]
        assert small == [("money_demand", "closed_by_survivor", 7)]
        cols = [r["name"] for r in conn.execute("PRAGMA table_info(outcome)")]
        assert cols == ["id", "case_type", "outcome", "institution", "week"]  # content-free (FR-10.2)
    finally:
        conn.close()


def test_outcome_seed_runs_once(tmp_path):
    conn = connect(tmp_path / "x.db")
    try:
        init_core(conn)
        init_core(conn)  # a restart must not duplicate rows
        assert conn.execute("SELECT COUNT(*) FROM outcome").fetchone()[0] == 240
    finally:
        conn.close()


def test_seed_values_are_valid_enums():
    situations = {"image_online", "fake_image", "threat_to_share", "money_demand", "helping_someone"}
    outcomes = {"removed", "complaint_registered", "referred", "closed_by_survivor", "no_response"}
    assert {c for c, _ in SEED_GROUPS} <= situations
    assert {o for _, o in SEED_GROUPS} <= outcomes


def test_demo_hashes_match_the_recipe():
    recipe = json.loads((LOCK_FILE.parent / "demo-hashes.json").read_text(encoding="utf-8"))
    locked = demo_hashes()
    assert set(recipe["origins"]) | set(recipe["derived"]) == set(locked)
    for key, d in recipe["derived"].items():
        assert hamming(locked[key], locked[d["from"]]) == d["hamming"], key


def test_resolve_phash():
    assert resolve_phash("B_copy1") == demo_hashes()["B_copy1"]
    assert resolve_phash("0123456789abcdef") == "0123456789abcdef"
    try:
        resolve_phash("nope")
    except KeyError:
        pass
    else:
        raise AssertionError("an unknown key must fail loudly")
