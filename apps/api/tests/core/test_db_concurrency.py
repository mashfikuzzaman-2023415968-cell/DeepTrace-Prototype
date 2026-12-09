"""CP-6: core `get_db` under concurrent requests (reported by p3-sara, D-P8).

FastAPI may open the connection (sync yield dependency) and run the sync endpoint on different worker threads, and
several writers may overlap. Twenty parallel requests must all succeed, quickly.
"""
import time
from concurrent.futures import ThreadPoolExecutor

PHASH = "0" * 16


def test_parallel_requests_all_succeed(client):
    def one(i: int) -> int:
        r = client.post("/api/monitoring/watch", json={"phashes": [PHASH], "sources": ["simulated_public_feed"],
                                                       "until": "2027-01-01T00:00:00Z"})
        return r.status_code if r.status_code != 200 else client.get("/api/stats/anonymised").status_code

    start = time.monotonic()
    with ThreadPoolExecutor(max_workers=20) as pool:
        codes = list(pool.map(one, range(40)))
    assert set(codes) == {200}, codes
    assert time.monotonic() - start < 5  # no request waits out SQLite's 5 s busy timeout
