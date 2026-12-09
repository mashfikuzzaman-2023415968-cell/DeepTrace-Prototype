"""Routes of `monitoring` (p2-salwa, spec 4.5, proposal 6.7): survivor-controlled monitoring, simulated.

Only pHashes ever arrive: never pixels, never a URL of the survivor's picture. The watchlist lives in
`monitoring_watch` only while monitoring is on; DELETE removes it (proposal 14.3). Alerts are computed on request
from `fixtures/feed.json`, and only for the hashes this watch sent, so nothing is crawled and nothing is pooled
across cases (Q-N2, Q-N5).
"""
import json
import re
import sqlite3
import uuid
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Response

from app.core.contracts import LinkWatchRequest, LinkWatchResult, MonitoringAlert, WatchRequest, WatchResponse
from app.core.db import get_db
from app.core.demo_hashes import hamming, resolve_phash

router = APIRouter()

FIXTURES = Path(__file__).parent / "fixtures"
# The two similarity bands of apps/web/src/core/hash/constants.ts (spec 4.2). Mirrored, not imported: the web
# constants are TypeScript and shared/ is frozen. Change both together, by contract patch only.
HAMMING_LIKELY = 10
HAMMING_POSSIBLE = 14
MAX_DAYS = 90  # the longest watch a survivor can choose (proposal 6.7, spec 4.5)
CLOCK_SLACK = timedelta(hours=1)  # a phone clock a little ahead must not turn a 90-day watch into a 422
MAX_PHASHES = 200  # far above any real case; bounds the work one request can cause
_HEX16 = re.compile(r"[0-9a-f]{16}")


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(d: datetime) -> str:
    """The same shape as JavaScript's toISOString()."""
    return d.isoformat(timespec="milliseconds").replace("+00:00", "Z")


def _parse(value: str) -> datetime | None:
    """An ISO time with a zone, or None when it cannot be read (a time without a zone is refused)."""
    try:
        d = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return d if d.tzinfo else None


@lru_cache(maxsize=1)
def _feed() -> list[dict]:
    """The simulated public feed, each key resolved to its locked 16-hex pHash once."""
    posts = json.loads((FIXTURES / "feed.json").read_text(encoding="utf-8"))["posts"]
    return [{**p, "phash": resolve_phash(p["phash"])} for p in posts]


@lru_cache(maxsize=1)
def _link_status() -> dict[str, str]:
    """Fixture statuses of known demo URLs (status only, nothing is ever fetched)."""
    return json.loads((FIXTURES / "linkwatch.json").read_text(encoding="utf-8"))["status"]


def _unprocessable(msg: str) -> HTTPException:
    return HTTPException(status_code=422, detail=msg)


@router.post("/watch", response_model=WatchResponse)
def create_watch(body: WatchRequest, conn: sqlite3.Connection = Depends(get_db)) -> WatchResponse:
    """Starts a watch: stores the hashes, the sources and the end date; returns the id to poll and to delete."""
    if len(body.phashes) > MAX_PHASHES or not all(_HEX16.fullmatch(p) for p in body.phashes):
        raise _unprocessable("phashes must be 16 lowercase hex characters each, at most 200")
    until = _parse(body.until)
    now = _now()
    if until is None or until <= now or until > now + timedelta(days=MAX_DAYS) + CLOCK_SLACK:
        raise _unprocessable(f"until must be in the future and at most {MAX_DAYS} days ahead")
    watch_id = str(uuid.uuid4())
    conn.execute(
        "INSERT INTO monitoring_watch (id, phashes, sources, until, created) VALUES (?, ?, ?, ?, ?)",
        (watch_id, json.dumps(sorted(set(body.phashes))), json.dumps(sorted(set(body.sources))), _iso(until), _iso(now)),
    )
    return WatchResponse(watchId=watch_id)


@router.get("/alerts", response_model=list[MonitoringAlert])
def list_alerts(watchId: str, conn: sqlite3.Connection = Depends(get_db)) -> list[MonitoringAlert]:  # noqa: N803 (contract name)
    """Potential matches for this watch's hashes only, each `simulated: true`. Unknown or expired watch: 404."""
    row = conn.execute("SELECT phashes, sources, until FROM monitoring_watch WHERE id = ?", (watchId,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="unknown watch")
    if (_parse(row["until"]) or _now()) <= _now():
        # The chosen period is over: the watchlist goes, as if the survivor had stopped it (proposal 14.3).
        conn.execute("DELETE FROM monitoring_watch WHERE id = ?", (watchId,))
        conn.commit()  # get_db commits only on success, and this path answers 404
        raise HTTPException(status_code=404, detail="watch ended")
    if "simulated_public_feed" not in json.loads(row["sources"]):
        return []  # link watch alone never produces matches; it only reports live or removed
    sent = json.loads(row["phashes"])
    found_at = _iso(_now())
    alerts = []
    for post in _feed():
        distance = min(hamming(post["phash"], p) for p in sent)
        if distance > HAMMING_POSSIBLE:
            continue
        alerts.append(MonitoringAlert(
            id=f"{watchId[:8]}-{post['id']}", foundAt=found_at, url=post["url"], channel=post["channel"],
            similarity="likely_same" if distance <= HAMMING_LIKELY else "possibly_same", phash=post["phash"],
        ))
    return alerts


@router.delete("/watch/{watch_id}", status_code=204)
def delete_watch(watch_id: str, conn: sqlite3.Connection = Depends(get_db)) -> Response:
    """Stops monitoring on the server: the watchlist row is deleted. The survivor's local evidence is untouched."""
    if conn.execute("DELETE FROM monitoring_watch WHERE id = ?", (watch_id,)).rowcount == 0:
        raise HTTPException(status_code=404, detail="unknown watch")
    return Response(status_code=204)


@router.post("/linkwatch", response_model=list[LinkWatchResult])
def link_watch(body: LinkWatchRequest) -> list[LinkWatchResult]:
    """Live, removed or unknown for each case URL, from fixtures. Nothing is fetched and nothing is stored."""
    checked_at = _iso(_now())
    status = _link_status()
    return [LinkWatchResult(url=u, status=status.get(u, "unknown"), checkedAt=checked_at) for u in body.urls]
