"""The `outcome` table and its 240 fictional seed rows (spec 4.5, FR-10.2), so `GET /stats/anonymised` has data
from day one. Rows are content-free: case type, outcome, a fictional institution code and an ISO week. Nothing
identifies a person or a case.

One group has exactly 7 rows (money_demand × closed_by_survivor). The stats endpoint must never return it,
because any group under 10 is hidden (k at least 10); P3's test checks exactly that.
"""
import sqlite3

# Rows per (case type, outcome). Every group is 0 (absent) or at least 10, except the single group of 7.
SEED_GROUPS: dict[tuple[str, str], int] = {
    ("image_online", "removed"): 22, ("image_online", "complaint_registered"): 14, ("image_online", "referred"): 12,
    ("image_online", "closed_by_survivor"): 10, ("image_online", "no_response"): 11,
    ("fake_image", "removed"): 18, ("fake_image", "complaint_registered"): 12, ("fake_image", "referred"): 11,
    ("fake_image", "closed_by_survivor"): 10,
    ("threat_to_share", "complaint_registered"): 13, ("threat_to_share", "referred"): 15,
    ("threat_to_share", "closed_by_survivor"): 12, ("threat_to_share", "no_response"): 10,
    ("money_demand", "complaint_registered"): 11, ("money_demand", "referred"): 12,
    ("money_demand", "closed_by_survivor"): 7,  # the hidden group
    ("money_demand", "no_response"): 10,
    ("helping_someone", "complaint_registered"): 10, ("helping_someone", "referred"): 10,
    ("helping_someone", "no_response"): 10,
}
# Fictional institution codes and the weeks of the fictional pilot (Sep to early Dec 2026).
INSTITUTIONS = ("demo-university", "demo-legal-aid", "demo-ngo", "demo-police-desk")
WEEKS = tuple(f"2026-W{w}" for w in range(36, 50))


def seed_rows() -> list[tuple[str, str, str, str]]:
    """The 240 seed rows, deterministic (no randomness), so every demo laptop shows the same numbers."""
    rows = []
    for (case_type, outcome), n in SEED_GROUPS.items():
        for _ in range(n):
            k = len(rows)  # spreads institutions and weeks evenly across all rows
            rows.append((case_type, outcome, INSTITUTIONS[k % len(INSTITUTIONS)], WEEKS[k % len(WEEKS)]))
    return rows


def init_outcomes(conn: sqlite3.Connection) -> None:
    """Creates the `outcome` table and seeds it once (only when empty, so restarts never duplicate rows)."""
    conn.execute(
        "CREATE TABLE IF NOT EXISTS outcome ("
        " id INTEGER PRIMARY KEY, case_type TEXT NOT NULL, outcome TEXT NOT NULL,"
        " institution TEXT NOT NULL, week TEXT NOT NULL)"
    )
    if conn.execute("SELECT COUNT(*) FROM outcome").fetchone()[0] == 0:
        conn.executemany("INSERT INTO outcome (case_type, outcome, institution, week) VALUES (?, ?, ?, ?)", seed_rows())
