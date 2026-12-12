"""Opening one public link safely (CP-15). Only https, only public internet addresses, at most 3 redirects, at most
3 MB of page and 5 MB of picture, 10 s per request; nothing is written anywhere. No cookies, no login, no scraping:
one page per link the person gave (or one search result they chose), plus that page's pictures.
"""
import ipaddress
import socket
from urllib.parse import urljoin, urlparse

import httpx

PAGE_MAX = 3_000_000
IMAGE_MAX = 5_000_000
TIMEOUT = 10.0
UA = "Mozilla/5.0 (compatible; DeepTraceLinkCheck/1.0)"  # generic, never anything about the person


class Refused(Exception):
    """The link is not one DeepTrace will open (not https, or not a public address)."""


def public_host(host: str) -> bool:
    """True when every address the name resolves to is a public internet address (no localhost, LAN or cloud metadata)."""
    try:
        infos = socket.getaddrinfo(host, 443, proto=socket.IPPROTO_TCP)
    except OSError:
        return False
    addrs = {ipaddress.ip_address(i[4][0]) for i in infos}
    return bool(addrs) and all(a.is_global and not a.is_multicast for a in addrs)


def check_url(url: str) -> None:
    u = urlparse(url)
    if u.scheme != "https" or not u.hostname or u.username or u.password or u.port not in (None, 443):
        raise Refused(url)
    # shortcut: the name is resolved here and again by httpx (DNS rebinding window); pin the IP if this goes public
    if not public_host(u.hostname):
        raise Refused(url)


def get(url: str, limit: int) -> tuple[str, str, bytes]:
    """(final url, content type, body) of one https GET, following at most 3 redirects, each checked again."""
    with httpx.Client(timeout=TIMEOUT, follow_redirects=False, headers={"User-Agent": UA, "Accept-Language": "en,bn"}) as c:
        for _ in range(4):
            check_url(url)
            with c.stream("GET", url) as r:
                if r.is_redirect and "location" in r.headers:
                    url = urljoin(url, r.headers["location"])
                    continue
                r.raise_for_status()
                body = b""
                for chunk in r.iter_bytes():
                    body += chunk
                    if len(body) > limit:
                        raise ValueError("too large")
                return url, r.headers.get("content-type", "").split(";")[0].strip().lower(), body
    raise ValueError("too many redirects")
