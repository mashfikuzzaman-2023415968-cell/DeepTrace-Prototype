"""Routes of `trace` (p7-taeen, CP-15): follow a picture across the live, public internet, link by link.

/check opens ONE public link the person gave (or one web-search result they chose), reads the page's own metadata
(its pictures, date and, on Telegram, "forwarded from"), fingerprints each picture IN MEMORY and compares it with the
case's fingerprint. Nothing is stored, no picture is sent back, and no login, cookie or private group is ever used.
/web sends the person's picture to a reverse-image search provider, only with its own consent header (guard CP-15)
and only when the server has DEEPTRACE_GOOGLE_VISION_KEY. It asks for copies of the picture, never for faces or
"similar looking" people (visuallySimilarImages is never requested back to the person).
Words, never proof: "likely the same image", "possibly an edited copy". Earliest observed is never the creator.
"""
import base64
import re
import math
import os
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import Field

from app.core.contracts import PHash, Strict
from app.core.demo_hashes import hamming
from app.core.guard import CONSENT_HEADER, WEB_SEARCH_CONSENT
from app.modules.analysis import model as ai
from app.modules.discover.phash import phash as phash_of

from . import fetch, page

router = APIRouter()

HAMMING_LIKELY = 10  # core/hash constants (spec 4.2)
EDIT_COSINE = 0.61   # discover/router.py, calibrated on the collection
PLATFORMS = {"facebook.com": "facebook", "fb.com": "facebook", "m.facebook.com": "facebook", "instagram.com": "instagram",
             "t.me": "telegram", "telegram.me": "telegram", "x.com": "x", "twitter.com": "x", "tiktok.com": "tiktok",
             "whatsapp.com": "whatsapp"}


class CheckRequest(Strict):
    url: str = Field(pattern=r"^https://", max_length=2048)
    phash: str = PHash()
    sha256: str | None = None
    embedding: list[float] | None = Field(default=None, min_length=768, max_length=768)


class CheckResult(Strict):
    url: str
    finalUrl: str | None = None
    status: Literal["likely_same", "possibly_edited", "no_match", "no_picture", "login_required", "gone", "unreachable",
                    "refused"]
    platform: str
    title: str | None = None
    postedAt: str | None = None
    forwardedFrom: str | None = None
    phashDistance: int | None = None
    pictures: int = 0
    simulated: Literal[False] = False


class WebHit(Strict):
    url: str
    title: str | None = None
    match: Literal["full", "partial"]


class WebResult(Strict):
    available: bool
    hits: list[WebHit] = []


class TraceInfo(Strict):
    web: bool


def _platform(url: str) -> str:
    host = (httpx.URL(url).host or "").lower().removeprefix("www.")
    return next((p for d, p in PLATFORMS.items() if host == d or host.endswith("." + d)), "website")


def _cos(a, b) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na, nb = math.sqrt(sum(x * x for x in a)), math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if na and nb else 0.0


def check_one(body: CheckRequest) -> CheckResult:
    """Open the link, compare its pictures with the case's fingerprint, forget everything but the verdict words."""
    base = {"url": body.url, "platform": _platform(body.url)}
    target = page.telegram_preview(body.url) or body.url
    try:
        final, ctype, raw = fetch.get(target, fetch.PAGE_MAX)
    except fetch.Refused:
        return CheckResult(**base, status="refused")
    except Exception as e:  # offline, login wall, too large, too many redirects
        # 404 and 410 mean the page itself was taken down: the one answer that lets a report be marked removed.
        code = getattr(getattr(e, "response", None), "status_code", None)
        return CheckResult(**base, status="gone" if code in (404, 410) else "unreachable")
    if ctype.startswith("image/"):
        meta, images = {"images": [final], "postedAt": None, "title": None, "forwardedFrom": None}, [raw]
    else:
        text = raw.decode("utf-8", "replace")
        if "tgme_widget_message_error" in text:  # Telegram's preview of a deleted post ("Post not found")
            return CheckResult(**base, status="gone")
        if page.login_wall(final, text):  # say so plainly: DeepTrace never signs in
            return CheckResult(**base, status="login_required")
        meta = page.parse(final, text)
        images = []
        for u in meta["images"]:
            try:
                _, t, b = fetch.get(u, fetch.IMAGE_MAX)
                if t.startswith("image/"):
                    images.append(b)
            except Exception:
                continue
    info = {**base, "finalUrl": final if final != target else None, "title": meta["title"], "postedAt": meta["postedAt"],
            "forwardedFrom": meta["forwardedFrom"], "pictures": len(images)}
    if not images:
        return CheckResult(**info, status="no_picture")
    best = None
    for b in images:
        try:
            d = hamming(phash_of(b), body.phash)
        except Exception:  # not a picture PIL can read
            continue
        best = d if best is None else min(best, d)
        if d <= HAMMING_LIKELY:
            return CheckResult(**info, status="likely_same", phashDistance=d)
    # Telegram's API terms restrict using its data in machine-learning models [42]: pictures read from Telegram get
    # fingerprint arithmetic only, never the AI embedding (proposal 6.8).
    if body.embedding and base["platform"] != "telegram" and ai.available():
        for b in images:
            rgb = ai.decode(b)
            if rgb is not None and min(rgb.shape[:2]) >= ai.MIN_SIDE and _cos(ai.infer(rgb)[1], body.embedding) >= EDIT_COSINE:
                return CheckResult(**info, status="possibly_edited", phashDistance=best)
    return CheckResult(**info, status="no_match", phashDistance=best)


@router.get("/info", response_model=TraceInfo)
def info() -> TraceInfo:
    """Whether open-web search is configured on this server (the screen offers it only then)."""
    return TraceInfo(web=bool(os.environ.get("DEEPTRACE_GOOGLE_VISION_KEY")))


@router.post("/check", response_model=CheckResult, response_model_exclude_none=True)
async def check(body: CheckRequest) -> CheckResult:
    """One public link → does it show the case's picture, when was it posted, and where was it forwarded from."""
    return await run_in_threadpool(check_one, body)


@router.post("/web", response_model=WebResult)
async def web(request: Request) -> WebResult:
    """The picture → public pages that show it (Google Cloud Vision web detection). Only with consent; nothing kept."""
    if request.headers.get(CONSENT_HEADER) != WEB_SEARCH_CONSENT:  # the guard already refuses this; a second lock
        raise HTTPException(428, "Consent header required")
    key = os.environ.get("DEEPTRACE_GOOGLE_VISION_KEY")
    if not key:
        return WebResult(available=False)
    data = await request.body()
    req = {"requests": [{"image": {"content": base64.b64encode(data).decode()},
                         "features": [{"type": "WEB_DETECTION", "maxResults": 30}]}]}
    del data
    try:
        async with httpx.AsyncClient(timeout=20) as c:
            r = await c.post("https://vision.googleapis.com/v1/images:annotate", params={"key": key}, json=req)
        r.raise_for_status()
        wd = r.json()["responses"][0].get("webDetection", {})
    except Exception:
        raise HTTPException(502, "The web search did not answer")
    hits = [WebHit(url=p["url"], title=re.sub(r"<[^>]+>", "", p.get("pageTitle") or "")[:300] or None,
                   match="full" if p.get("fullMatchingImages") else "partial")
            for p in wd.get("pagesWithMatchingImages", []) if str(p.get("url", "")).startswith("https://")]
    return WebResult(available=True, hits=hits[:30])


class ChannelRequest(Strict):
    url: str = Field(pattern=r"^https://", max_length=2048)
    phash: str = PHash()
    pages: int = Field(default=2, ge=1, le=5)


class ChannelHit(Strict):
    url: str
    status: Literal["likely_same"]
    postedAt: str | None = None
    forwardedFrom: str | None = None
    phashDistance: int
    simulated: Literal[False] = False


class ChannelResult(Strict):
    channel: str | None
    scanned: int
    hits: list[ChannelHit] = []
    status: Literal["ok", "unreachable", "refused", "not_telegram"]


def scan_channel(body: ChannelRequest) -> ChannelResult:
    """The latest public posts of the channel a Telegram link belongs to (20 per page, newest first), each photo
    fingerprinted in memory: fingerprint arithmetic only, never ML (Telegram's API terms [42]). Nothing is kept."""
    ch = page.telegram_channel(body.url)
    if not ch:
        return ChannelResult(channel=None, scanned=0, status="not_telegram")
    hits, scanned, before = [], 0, None
    for _ in range(body.pages):
        try:
            _, _, raw = fetch.get(f"https://t.me/s/{ch}" + (f"?before={before}" if before else ""), fetch.PAGE_MAX)
        except fetch.Refused:
            return ChannelResult(channel=ch, scanned=0, status="refused")
        except Exception:
            if scanned:
                break
            return ChannelResult(channel=ch, scanned=0, status="unreachable")
        posts = page.channel_posts(raw.decode("utf-8", "replace"))
        if not posts:
            break
        for p in posts:
            scanned += 1
            for u in p["photos"]:
                try:
                    _, t, b = fetch.get(u, fetch.IMAGE_MAX)
                    d = hamming(phash_of(b), body.phash) if t.startswith("image/") else 64
                except Exception:
                    continue
                if d <= HAMMING_LIKELY:
                    hits.append(ChannelHit(url=p["url"], status="likely_same", postedAt=p["postedAt"],
                                           forwardedFrom=p["forwardedFrom"], phashDistance=d))
                    break
        before = min(p["id"] for p in posts)
    hits.sort(key=lambda h: h.postedAt or "")
    return ChannelResult(channel=ch, scanned=scanned, hits=hits, status="ok")


@router.post("/channel", response_model=ChannelResult, response_model_exclude_none=True)
async def channel(body: ChannelRequest) -> ChannelResult:
    """A Telegram link → every recent public post in its channel that shows the case's picture (oldest first)."""
    return await run_in_threadpool(scan_channel, body)
