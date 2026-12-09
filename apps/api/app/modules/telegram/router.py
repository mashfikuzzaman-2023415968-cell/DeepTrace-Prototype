"""Routes of `telegram` (p2-sara, spec 4.5, proposal 6.8): public-link intake and case-anchored "related posts".

Everything comes from fictional fixtures and says `simulated: true`. Nothing is crawled, nothing is indexed and no
pixel exists on the server, not even for the fixtures: a post has a pHash, never a picture. `related` looks only in
the channels the case already links to (the anchor), so a channel nobody linked is never searched (Q-N5, T-ANCHOR).
"""
import json
import re
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.core.contracts import TelegramPost, TelegramRelatedRequest, TelegramResolveRequest
from app.core.demo_hashes import hamming, resolve_phash

router = APIRouter()

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "channels.json"
HAMMING_LIKELY = 10  # the band of core/hash/constants.ts (spec 4.2), kept after the P1 calibration
MAX_ITEMS = 50  # a case links a handful of channels and pictures; more than this is not a case, so refuse it
_PHASH = re.compile(r"[0-9a-f]{16}")
_CHANNEL = re.compile(r"[A-Za-z0-9_]{4,32}")  # the channel part of the link pattern of spec 4.5


@lru_cache(maxsize=1)
def _posts() -> tuple[TelegramPost, ...]:
    """The fixture posts, read once. Each pHash key becomes its locked value (never typed in, spec 5.3)."""
    raw = json.loads(FIXTURES.read_text(encoding="utf-8"))["posts"]
    return tuple(TelegramPost(**{**p, "phash": resolve_phash(p["phash"]), "simulated": True}) for p in raw)


def _same_channel(a: str, b: str) -> bool:
    """Telegram channel names ignore case."""
    return a.lower() == b.lower()


@router.post("/resolve", response_model=TelegramPost, response_model_exclude_none=True)
def resolve(body: TelegramResolveRequest) -> TelegramPost:
    """One public post link → that post's public facts. The link's shape is checked by the model (422 otherwise)."""
    channel, post = body.url.removeprefix("https://t.me/").split("/")
    for p in _posts():
        if _same_channel(p.channel, channel) and p.post == int(post):
            return p
    raise HTTPException(404, "post not found in the fictional channels")


@router.post("/related", response_model=list[TelegramPost], response_model_exclude_none=True)
def related(body: TelegramRelatedRequest) -> list[TelegramPost]:
    """Fixture posts likely the same as one of this case's pHashes, **only in the channels given**, oldest first."""
    if len(body.phashes) > MAX_ITEMS or len(body.channels) > MAX_ITEMS:
        raise HTTPException(422, "too many pHashes or channels for one case")
    if not all(_PHASH.fullmatch(h) for h in body.phashes):
        raise HTTPException(422, "every pHash must be 16 lowercase hex characters")
    if not all(_CHANNEL.fullmatch(c) for c in body.channels):
        raise HTTPException(422, "every channel must be a public channel name")
    found = [
        p for p in _posts()
        if any(_same_channel(p.channel, c) for c in body.channels)  # the anchor: nothing outside the case's channels
        and min(hamming(p.phash, h) for h in body.phashes) <= HAMMING_LIKELY
    ]
    return sorted(found, key=lambda p: p.postedAt)
