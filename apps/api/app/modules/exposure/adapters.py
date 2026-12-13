"""Source adapters behind one interface (spec 7, 28.7). An adapter only finds items and opens them; the orchestrator
asks the policy first, runs the matching, and stores results. Adapters never write to the database.

Each discovered item is an `Item`; its pictures come from `images()`, a generator, so the orchestrator holds one
picture's bytes at a time and drops them right after matching.
"""
import json
import os
import re
from collections.abc import Callable, Iterator
from dataclasses import dataclass, field
from urllib import robotparser
from urllib.parse import urldefrag, urljoin, urlparse

from app.modules.trace import page

from . import config, platform_fixtures
from .images import picture
from .net import HTML_TYPES, IMAGE_TYPES, Fetcher, FetchError

COLLECTION = os.path.join(os.path.dirname(__file__), "..", "discover", "data", "collection.json")


@dataclass
class Item:
    source_item_id: str | None
    canonical_url: str | None
    platform: str
    published_at: str | None = None
    title: str | None = None
    container_ref: str | None = None
    container_kind: str | None = None
    forwarded_from: str | None = None
    access_status: str = "ACCESSIBLE"
    images: Callable[[], Iterator[bytes]] | None = None
    precomputed: dict | None = None  # fixture collection: fingerprints shipped with the record, no bytes
    warnings: list[str] = field(default_factory=list)


@dataclass
class Availability:
    status: str               # ACCESSIBLE | NOT_FOUND | LOGIN_REQUIRED | ACCESS_RESTRICTED | UNREACHABLE | REMOVAL_CONFIRMED | UNKNOWN
    method: str
    http_status: int | None = None
    platform_status: str | None = None
    error_code: str | None = None


class Ctx:
    """What a running source scan gives its adapter: the source row, the policy decision, progress and cancel hooks."""

    def __init__(self, src: dict, decision: dict, demo_state: dict, note: Callable[[str, dict], None],
                 cancelled: Callable[[], bool], submitted: list[dict] | None = None):
        self.src, self.decision, self.demo_state = src, decision, demo_state
        self.note, self.cancelled = note, cancelled
        self.submitted = submitted or []


def canonical(url: str) -> str:
    """Lower-case scheme and host, no fragment, no trailing slash (query kept: it can name the post)."""
    url = urldefrag(url)[0]
    u = urlparse(url)
    path = u.path.rstrip("/") or "/"
    return f"{u.scheme.lower()}://{(u.hostname or '').lower()}{path}" + (f"?{u.query}" if u.query else "")


def _status_from_http(code: int) -> str:
    if code in (404, 410):
        return "NOT_FOUND"
    if code in (401, 403, 451):
        return "ACCESS_RESTRICTED"
    if code >= 500:
        return "UNREACHABLE"
    return "UNKNOWN"


class Adapter:
    id = "base"
    version = "1"
    live = False
    can_discover = False
    media = False
    availability = False

    def capabilities(self, src: dict) -> dict:
        return {"adapter_id": self.id, "adapter_version": self.version, "live": self.live and not src["simulated"],
                "simulated": bool(src["simulated"]), "discovers_new_items": self.can_discover, "media_access": self.media,
                "phash_allowed": bool(src["allow_phash"]), "embedding_allowed": bool(src["allow_embedding"]) and src["platform"] != "telegram",
                "availability_checks": self.availability, "max_items": src["max_pages"], "max_depth": src["max_depth"]}

    def discover(self, ctx: Ctx) -> Iterator[Item]:
        raise FetchError("SOURCE_DISABLED")

    def check_availability(self, src: dict, occ: dict, demo_state: dict) -> Availability:
        return Availability("UNKNOWN", "no availability check for this source", error_code="SOURCE_DISABLED")


class FixtureCollection(Adapter):
    """The existing built-in fictional collection (CP-14): its records ship with fingerprints, so nothing is fetched."""
    id, live, can_discover, availability = "fixture_collection", True, True, True

    def discover(self, ctx: Ctx) -> Iterator[Item]:
        with open(COLLECTION, encoding="utf-8") as f:
            posts = json.load(f)["posts"]
        for p in posts[: ctx.src["max_pages"]]:
            if ctx.cancelled():
                return
            yield Item(source_item_id=f"collection:{p['id']}", canonical_url=canonical(p["url"]), platform=p["platform"],
                       published_at=p.get("postedAt"), title=p.get("handle"), container_ref=p.get("handle"),
                       container_kind="account", precomputed={"sha256": p["sha256"], "phash": p["phash"], "embedding": p.get("embedding")})

    def check_availability(self, src, occ, demo_state):
        return Availability("ACCESSIBLE", "fixture collection: the fictional record is still listed")


class SimulatedPlatform(Adapter):
    """Fictional Telegram / Facebook / repository records (spec 7.8). Every result is SIMULATED."""
    id, version, can_discover, media, availability = "simulated_platform", "1", True, True, True

    def discover(self, ctx: Ctx) -> Iterator[Item]:
        for it in platform_fixtures.ITEMS.get(ctx.src["id"], [])[: ctx.src["max_pages"]]:
            if ctx.cancelled():
                return
            if it["status"] != "accessible":
                ctx.note("skip", {"reason": "NOT_LISTED_NOW"})
                continue
            key = it["image"]
            yield Item(source_item_id=f"{ctx.src['platform']}:{it['id']}", canonical_url=canonical(it["url"]),
                       platform=ctx.src["platform"], published_at=it["published_at"], title=it["title"],
                       container_ref=it["container"], container_kind={"telegram": "channel", "facebook": "page"}.get(ctx.src["platform"], "repository"),
                       forwarded_from=it.get("forwarded_from"), images=lambda k=key: iter([picture(k)]))

    def check_availability(self, src, occ, demo_state):
        item_id = (occ.get("external_item_id") or "").split(":", 1)[-1]
        it = platform_fixtures.find(src["id"], item_id)
        if it is None:
            return Availability("NOT_FOUND", "simulated platform: item not listed", platform_status="not_listed")
        if it["status"] == "removed_by_platform":
            return Availability("REMOVAL_CONFIRMED", "simulated platform removal signal (fixture field removal_signal)",
                                platform_status="removed_by_platform")
        if it["status"] == "not_found":
            return Availability("NOT_FOUND", "simulated platform: post not found", platform_status="not_found")
        return Availability("ACCESSIBLE", "simulated platform: post listed", platform_status="listed")


def _robots(fetcher: Fetcher, base: str) -> robotparser.RobotFileParser | None:
    rp = robotparser.RobotFileParser()
    try:
        r = fetcher.get(urljoin(base, "/robots.txt"), 100_000, ("text/plain",))
    except FetchError:
        rp.parse([])  # no readable robots.txt: allowed, as the robots convention says
        return rp
    rp.parse(r.body.decode("utf-8", "replace").splitlines() if r.status == 200 else [])
    return rp


def _links(base: str, html: str) -> list[str]:
    return [urljoin(base, h) for h in re.findall(r'<a[^>]+href=["\']([^"\'#]+)', html, re.I)]


def _images_of(fetcher: Fetcher, urls: list[str], limit: int, ctx: Ctx | None) -> Iterator[bytes]:
    for u in urls:
        try:
            r = fetcher.get(u, limit, IMAGE_TYPES)
        except FetchError as e:
            if ctx:
                ctx.note("skip", {"reason": f"IMAGE_{e.code}"})
            continue
        if r.status == 200 and r.body:
            yield r.body


class WebCrawler(Adapter):
    """The case-anchored, allowlisted crawler (spec 8): same host only, robots respected, bounded depth and pages."""
    id, version, live, can_discover, media, availability = "web_crawler", "1", True, True, True, True

    def _host(self, src: dict) -> str:
        return urlparse(src["domain_or_scope"].split(" ")[0]).hostname or ""

    def discover(self, ctx: Ctx) -> Iterator[Item]:
        src, host = ctx.src, self._host(ctx.src)
        f = Fetcher({host}, src["min_interval_seconds"], ctx.demo_state)
        try:
            start = f"https://{host}/"
            rp = _robots(f, start)
            queue, seen, pages = [(start, 0)], {canonical(start)}, 0
            while queue and pages < src["max_pages"]:
                if ctx.cancelled():
                    return
                url, depth = queue.pop(0)
                if not rp.can_fetch(config.UA.split("/")[0], url):
                    ctx.note("skip", {"reason": "ROBOTS_DISALLOWED"})
                    continue
                try:
                    r = f.get(url, src["max_page_bytes"], HTML_TYPES)
                except FetchError as e:
                    if e.code == "RATE_LIMITED":
                        raise
                    ctx.note("skip", {"reason": "REDIRECT_ESCAPE_BLOCKED" if e.code == "POLICY_DENIED" else e.code})
                    continue
                pages += 1
                ctx.note("page", {})
                if r.status in (403, 429):
                    ctx.note("block", {"status": r.status})
                if r.status != 200:
                    ctx.note("skip", {"reason": _status_from_http(r.status)})
                    continue
                html = r.body.decode("utf-8", "replace")
                if depth < src["max_depth"]:
                    for link in _links(r.final_url, html):
                        c = canonical(link)
                        if c in seen:
                            continue
                        seen.add(c)
                        if (urlparse(link).hostname or "").lower() != host:
                            ctx.note("skip", {"reason": "OUT_OF_SCOPE_DOMAIN"})  # never followed without its own approval
                            continue
                        queue.append((link, depth + 1))
                meta = page.parse(r.final_url, html)
                if not meta["images"]:
                    continue  # a listing page: crawled for links, not an occurrence
                imgs = [u for u in meta["images"] if (urlparse(u).hostname or "") == host]
                yield Item(source_item_id=None, canonical_url=canonical(r.final_url), platform="website",
                           published_at=meta["postedAt"], title=meta["title"], container_ref=host, container_kind="website",
                           images=lambda u=imgs: _images_of(f, u, src["max_image_bytes"], ctx))
        finally:
            f.close()

    def check_availability(self, src, occ, demo_state):
        f = Fetcher({self._host(src)}, src["min_interval_seconds"], demo_state)
        try:
            return _http_availability(f, occ["canonical_url"], src["max_page_bytes"])
        finally:
            f.close()


def _http_availability(f: Fetcher, url: str, limit: int) -> Availability:
    try:
        r = f.get(url, limit, HTML_TYPES + IMAGE_TYPES)
    except FetchError as e:
        st = "UNREACHABLE" if e.code in ("TIMEOUT", "DNS_ERROR", "TLS_ERROR", "SOURCE_UNAVAILABLE") else "UNKNOWN"
        return Availability(st, "https request", http_status=e.http_status, error_code=e.code)
    if r.status == 200:
        html = r.body.decode("utf-8", "replace") if r.ctype in HTML_TYPES else ""
        if "tgme_widget_message_error" in html:
            return Availability("NOT_FOUND", "https request", 200, "telegram_post_not_found")
        if html and page.login_wall(r.final_url, html):
            return Availability("LOGIN_REQUIRED", "https request (no login attempted)", 200)
        return Availability("ACCESSIBLE", "https request", 200)
    return Availability(_status_from_http(r.status), "https request", r.status)


class SubmittedUrls(Adapter):
    """The survivor's own links (existing CP-15 limits): each opened once, no login, no cookies, any public host."""
    id, version, live, media, availability = "submitted_url", "1", True, True, True

    def discover(self, ctx: Ctx) -> Iterator[Item]:
        f = Fetcher(None, ctx.src["min_interval_seconds"], ctx.demo_state)
        try:
            for link in ctx.submitted[: config.MAX_SUBMITTED_URLS]:
                if ctx.cancelled():
                    return
                url = link["canonical_url"]
                target = page.telegram_preview(url) or url
                platform = "telegram" if page.telegram_channel(url) else link.get("platform") or "website"
                try:
                    r = f.get(target, config.PAGE_MAX, HTML_TYPES + IMAGE_TYPES)
                except FetchError as e:
                    ctx.note("page", {})
                    yield Item(link["external_item_id"], url, platform, access_status=e.code)
                    continue
                ctx.note("page", {})
                if r.status != 200:
                    yield Item(link["external_item_id"], url, platform, access_status=_status_from_http(r.status))
                    continue
                if r.ctype in IMAGE_TYPES:
                    yield Item(link["external_item_id"], url, platform, images=lambda b=r.body: iter([b]))
                    continue
                html = r.body.decode("utf-8", "replace")
                if "tgme_widget_message_error" in html:
                    yield Item(link["external_item_id"], url, platform, access_status="NOT_FOUND")
                    continue
                if page.login_wall(r.final_url, html):
                    yield Item(link["external_item_id"], url, platform, access_status="LOGIN_REQUIRED")
                    continue
                meta = page.parse(r.final_url, html)
                yield Item(link["external_item_id"], url, platform, published_at=meta["postedAt"], title=meta["title"],
                           forwarded_from=meta["forwardedFrom"],
                           images=lambda u=meta["images"]: _images_of(f, u, config.IMAGE_MAX, ctx))
        finally:
            f.close()

    def check_availability(self, src, occ, demo_state):
        f = Fetcher(None, src["min_interval_seconds"], demo_state)
        try:
            url = occ["canonical_url"]
            return _http_availability(f, page.telegram_preview(url) or url, config.PAGE_MAX)
        finally:
            f.close()


class MetaGraph(Adapter):
    """Official Graph API boundary (spec 3 C2, 7.5). Discovery runs only when configured AND approved; even then it
    reads post metadata only, because media processing is off unless the permission basis says otherwise."""
    id, version, live, can_discover, availability = "meta_graph", "1", True, True, False

    def discover(self, ctx: Ctx) -> Iterator[Item]:
        token_ref = os.getenv("META_ACCESS_TOKEN_SECRET_REF")
        token = os.getenv(token_ref) if token_ref else None
        pages = [p for p in os.getenv("META_GRAPH_PAGE_IDS", "").split(",") if p]
        if not (token and pages):
            raise FetchError("SOURCE_DISABLED")
        import httpx
        version = os.getenv("META_GRAPH_API_VERSION", "v23.0")
        with httpx.Client(timeout=config.TIMEOUT) as c:  # token in the Authorization header, never in a URL we log
            for pid in pages:
                r = c.get(f"https://graph.facebook.com/{version}/{pid}/posts",
                          params={"fields": "id,created_time,permalink_url", "limit": 25},
                          headers={"Authorization": f"Bearer {token}"})
                if r.status_code == 401:
                    raise FetchError("TOKEN_EXPIRED", r.status_code)
                if r.status_code >= 400:
                    raise FetchError("ACCESS_RESTRICTED", r.status_code)
                for p in r.json().get("data", [])[: ctx.src["max_pages"]]:
                    yield Item(f"facebook:{p['id']}", canonical(p.get("permalink_url") or f"https://facebook.com/{p['id']}"),
                               "facebook", published_at=p.get("created_time"), container_ref=pid, container_kind="page",
                               warnings=["Media processing is not permitted for this connection: metadata only, no image matching."])


ADAPTERS: dict[str, Adapter] = {a.id: a for a in (FixtureCollection(), SimulatedPlatform(), WebCrawler(), SubmittedUrls(), MetaGraph())}


def get(adapter_id: str) -> Adapter:
    """Telegram live, Meta Content Library, Google Vision and unsupported sources have no discover path here: base Adapter."""
    return ADAPTERS.get(adapter_id, Adapter())
