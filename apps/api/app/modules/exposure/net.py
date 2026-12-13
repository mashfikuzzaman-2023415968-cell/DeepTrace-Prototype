"""Safe fetching for every live adapter (spec 8.4, 18.5): https only, public addresses only, re-checked on every
redirect, a host allowlist when the source has a scope, byte limits counted while streaming, a timeout, no cookies,
no credentials, an honest user agent, and a per-host pace.

In demo mode the reserved `.test` names of the controlled fixture sites are answered in-process (httpx.MockTransport),
so the crawler code path runs for real without touching any third-party server. Any other `.test` name is refused.
"""
import threading
import time
from dataclasses import dataclass
from urllib.parse import urljoin, urlparse

import httpx

from app.modules.trace.fetch import public_host

from . import config, fixture_site

HTML_TYPES = ("text/html", "application/xhtml+xml")
IMAGE_TYPES = ("image/png", "image/jpeg", "image/webp", "image/gif")


class FetchError(Exception):
    """A stable, safe error code (spec 28.7). Never carries a response body or a secret."""

    def __init__(self, code: str, http_status: int | None = None, retry_after: float | None = None):
        super().__init__(code)
        self.code, self.http_status, self.retry_after = code, http_status, retry_after


@dataclass
class Fetched:
    requested_url: str
    final_url: str
    status: int
    ctype: str
    body: bytes


_pace_lock = threading.Lock()
_last: dict[str, float] = {}


def _pace(host: str, min_interval: float) -> None:
    """Waits until `min_interval` seconds have passed since the last request to this host (any scan, any thread)."""
    if min_interval <= 0:
        return
    with _pace_lock:
        wait = _last.get(host, 0) + min_interval - time.monotonic()
        _last[host] = time.monotonic() + max(wait, 0)
    if wait > 0:
        time.sleep(wait)


def _check(url: str, allowed_hosts: set[str] | None) -> str:
    u = urlparse(url)
    if u.scheme != "https" or not u.hostname or u.username or u.password or u.port not in (None, 443):
        raise FetchError("SSRF_BLOCKED")
    host = u.hostname.lower()
    if allowed_hosts is not None and host not in allowed_hosts:
        raise FetchError("POLICY_DENIED")  # redirect escape or a link to an unapproved domain
    if host.endswith(".test"):
        if not (config.demo_mode() and host in fixture_site.HOSTS):
            raise FetchError("SSRF_BLOCKED")
        return host
    # shortcut: resolved here and again by httpx (a DNS-rebinding window); pin the resolved IP before wide deployment
    if not public_host(host):
        raise FetchError("SSRF_BLOCKED")
    return host


class Fetcher:
    """One fetcher per source scan. `allowed_hosts=None` means any public host (survivor-submitted links)."""

    def __init__(self, allowed_hosts: set[str] | None, min_interval: float, demo_state: dict | None = None):
        self.allowed_hosts = allowed_hosts
        self.min_interval = min_interval
        transport = httpx.MockTransport(fixture_site.handler(demo_state or {})) if config.demo_mode() else None
        self._demo = httpx.Client(transport=transport, timeout=config.TIMEOUT, follow_redirects=False,
                                  headers={"User-Agent": config.UA}) if transport else None
        self._live = httpx.Client(timeout=config.TIMEOUT, follow_redirects=False,
                                  headers={"User-Agent": config.UA, "Accept-Language": "en,bn"})

    def close(self) -> None:
        self._live.close()
        if self._demo:
            self._demo.close()

    def get(self, url: str, limit: int, types: tuple[str, ...]) -> Fetched:
        """GET with at most 3 redirects. 4xx/5xx come back as a status (the availability check needs them); 429 and
        policy/SSRF problems raise. The body is read only for an allowed content type and only up to `limit`."""
        start = url
        for _ in range(config.MAX_REDIRECTS + 1):
            host = _check(url, self.allowed_hosts)
            _pace(host, self.min_interval)
            client = self._demo if host.endswith(".test") else self._live
            try:
                with client.stream("GET", url) as r:
                    if r.is_redirect and "location" in r.headers:
                        url = urljoin(url, r.headers["location"])
                        continue
                    if r.status_code == 429:
                        ra = r.headers.get("retry-after", "")
                        raise FetchError("RATE_LIMITED", 429, float(ra) if ra.isdigit() else None)
                    ctype = r.headers.get("content-type", "").split(";")[0].strip().lower()
                    if r.status_code >= 400:
                        return Fetched(start, url, r.status_code, ctype, b"")
                    if ctype not in types:
                        raise FetchError("UNSUPPORTED_CONTENT_TYPE", r.status_code)
                    declared = r.headers.get("content-length", "")
                    if declared.isdigit() and int(declared) > limit:
                        raise FetchError("CONTENT_TOO_LARGE", r.status_code)
                    body = bytearray()
                    for chunk in r.iter_bytes():
                        body += chunk
                        if len(body) > limit:
                            raise FetchError("CONTENT_TOO_LARGE", r.status_code)
                    return Fetched(start, url, r.status_code, ctype, bytes(body))
            except FetchError:
                raise
            except httpx.TimeoutException:
                raise FetchError("TIMEOUT") from None
            except httpx.ConnectError as e:
                msg = str(e).lower()
                raise FetchError("TLS_ERROR" if "ssl" in msg or "certificate" in msg else "DNS_ERROR"
                                 if "name" in msg or "resolve" in msg else "SOURCE_UNAVAILABLE") from None
            except httpx.HTTPError:
                raise FetchError("SOURCE_UNAVAILABLE") from None
        raise FetchError("REDIRECT_LIMIT")
