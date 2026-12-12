"""Routes of `discover` (p6-taeen, CP-14, spec 4.5 and 5.5): Find copies in a small, authorised, fictional collection.

Only fingerprints come in (SHA-256, pHash, optionally the 768-number embedding of the AI check); only the
collection is searched. Nothing is crawled, no face is searched, no link is ever fetched, and no query is stored.
Words, never proof: `exact`/`near` are "likely the same image", `edited` is "possibly an edited copy". The earliest
matched post is flagged "earliest observed", which is never a claim about who made or first posted it.
"""
import json
import math
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.core.contracts import (ByUrlRequest, ByUrlResult, CollectionInfo, CollectionPost, DiscoverMatch,
                                DiscoverSearchRequest, DiscoverSearchResult)
from app.core.demo_hashes import hamming

router = APIRouter()

DATA = Path(__file__).resolve().parent / "data" / "collection.json"
HAMMING_LIKELY = 10  # core/hash constants (spec 4.2)
# Calibrated on the collection by build_collection.py (docs/work/p6-taeen/decisions.md): the lowest planted edited
# variant scores 0.757 against its family's original and the highest decoy 0.466; the threshold sits between them.
EDIT_COSINE = 0.61
POST_FIELDS = ("id", "platform", "url", "handle", "postedAt", "caption")


@lru_cache(maxsize=1)
def _collection() -> dict:
    """The committed collection, read once."""
    return json.loads(DATA.read_text(encoding="utf-8"))


def _post(p: dict) -> dict:
    """The public fields of a post (never its family, variant or fingerprints)."""
    return {k: p[k] for k in POST_FIELDS if p.get(k) is not None}


def _cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na, nb = math.sqrt(sum(x * x for x in a)), math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if na and nb else 0.0


def _norm(url: str) -> str:
    """Compare links without a trailing slash, a query or a fragment, and with a lower-case host."""
    url = url.split("#", 1)[0].split("?", 1)[0].rstrip("/")
    scheme, _, rest = url.partition("://")
    host, slash, path = rest.partition("/")
    return f"{scheme.lower()}://{host.lower()}{slash}{path}"


@router.post("/search", response_model=DiscoverSearchResult, response_model_exclude_none=True)
def search(body: DiscoverSearchRequest) -> DiscoverSearchResult:
    """Posts of the authorised collection that match these fingerprints, oldest first; the oldest is flagged."""
    found: list[tuple[dict, str, int]] = []
    for p in _collection()["posts"]:
        d = hamming(p["phash"], body.phash)
        if body.sha256 and p["sha256"] == body.sha256:
            found.append((p, "exact", d))
        elif d <= HAMMING_LIKELY:
            found.append((p, "near", d))
        elif body.embedding and _cosine(body.embedding, p["embedding"]) >= EDIT_COSINE:
            found.append((p, "edited", d))
    found.sort(key=lambda x: x[0]["postedAt"])
    matches = [
        DiscoverMatch(**_post(p), matchType=kind, phashDistance=d,
                      similarity="possibly_edited" if kind == "edited" else "likely_same", earliestObserved=i == 0)
        for i, (p, kind, d) in enumerate(found[: body.limit])
    ]
    c = _collection()
    return DiscoverSearchResult(matches=matches, collection=CollectionInfo(name=c["name"], size=len(c["posts"])))


@router.post("/by-url", response_model=ByUrlResult, response_model_exclude_none=True)
def by_url(body: ByUrlRequest) -> ByUrlResult:
    """A pasted link → its post in the authorised collection and that post's fingerprints. The link is never fetched."""
    want = _norm(body.url)
    for p in _collection()["posts"]:
        if _norm(p["url"]) == want:
            return ByUrlResult(post=CollectionPost(**_post(p)), phash=p["phash"], sha256=p["sha256"], embedding=p["embedding"])
    raise HTTPException(404, "not in the authorised collection")
