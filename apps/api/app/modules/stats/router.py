"""Routes of `stats`, mounted at /api/stats by app.core.discovery (FR-10.2, spec 4.5).

`GET /anonymised` counts the core `outcome` table by case type and outcome. Any group with fewer than K_MIN rows is
left out entirely: never rounded, never shown as "under 10", so no small group can point at a person. Read-only.
"""
import sqlite3

from fastapi import APIRouter, Depends

from app.core.contracts import StatsRow
from app.core.db import get_db

router = APIRouter()

# The smallest group the dashboard may show (k-anonymity, k at least 10). StatsRow also refuses n under 10, so a
# regression in the query fails closed with an error instead of leaking a small group.
K_MIN = 10


@router.get("/anonymised", response_model=list[StatsRow])
def anonymised(db: sqlite3.Connection = Depends(get_db)) -> list[StatsRow]:
    """Counts by case type × outcome; groups under K_MIN are omitted."""
    rows = db.execute(
        "SELECT case_type, outcome, COUNT(*) FROM outcome GROUP BY case_type, outcome"
        " HAVING COUNT(*) >= ? ORDER BY case_type, outcome",
        (K_MIN,),
    ).fetchall()
    return [StatsRow(caseType=t, outcome=o, n=n) for t, o, n in rows]
