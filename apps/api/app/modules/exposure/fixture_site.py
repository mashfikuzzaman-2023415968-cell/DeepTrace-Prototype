"""Controlled local test websites for the demo (spec 3 D, 7.6, 17): fictional pages on reserved `.test` names, answered
inside the server process. The crawler fetches them through the same Fetcher, robots, scope and size checks it would
use on an approved real domain. Pictures are the synthetic abstract images of images.py.

demo-site-one.test     approved; robots.txt disallows /private/; links out to unapproved-three.test (must be skipped)
approved-two.test      approved; a redirect that escapes to unapproved-three.test (must be refused); a repost page
                       that exists only after the demo "publish a repost" step
unapproved-three.test  no approval: never fetched
social-sim.test        a login wall, for a survivor-submitted link
"""
from collections.abc import Callable
from html import escape

import httpx

from .images import picture

HOSTS = {"demo-site-one.test", "approved-two.test", "unapproved-three.test", "social-sim.test"}
JPEG_KEYS = {"compressed", "watermark_jpeg"}


def _page(host: str, title: str, *, image: str | None = None, time: str | None = None, links: list[str] = ()) -> httpx.Response:
    img = f'<meta property="og:image" content="https://{host}/img/{image}.{"jpg" if image in JPEG_KEYS else "png"}">' if image else ""
    t = f'<time datetime="{time}">{time[:10]}</time>' if time else ""
    a = "".join(f'<li><a href="{escape(h)}">{escape(h)}</a></li>' for h in links)
    html = (f"<!doctype html><html><head><title>{escape(title)}</title>{img}</head><body>"
            f"<h1>{escape(title)}</h1><p>Fictional test page for DeepTrace. No real person.</p>{t}<ul>{a}</ul></body></html>")
    return httpx.Response(200, headers={"content-type": "text/html; charset=utf-8"}, text=html)


def _text(body: str) -> httpx.Response:
    return httpx.Response(200, headers={"content-type": "text/plain"}, text=body)


def handler(state: dict) -> Callable[[httpx.Request], httpx.Response]:
    """The fixture web, given the demo state (e.g. whether the repost was published)."""

    def handle(req: httpx.Request) -> httpx.Response:
        host, path = req.url.host, req.url.path
        if path.startswith("/img/"):
            key = path[5:].rsplit(".", 1)[0]
            try:
                data = picture(key)
            except KeyError:
                return httpx.Response(404)
            return httpx.Response(200, headers={"content-type": "image/jpeg" if key in JPEG_KEYS else "image/png"}, content=data)

        if host == "demo-site-one.test":
            if path == "/robots.txt":
                return _text("User-agent: *\nDisallow: /private/\n")
            if path in ("/", "/index.html"):
                return _page(host, "Demo Public Website One", links=[
                    "/gallery/1.html", "/gallery/2.html", "/gallery/3.html", "/about.html", "/private/hidden.html",
                    "https://unapproved-three.test/copy.html", "/terms.html"])
            pages = {
                "/gallery/1.html": ("Gallery post 1 (fictional)", "resized", "2026-11-27T12:00:00Z"),
                "/gallery/2.html": ("A different dusk photo (fictional)", "lookalike", "2026-11-29T18:20:00Z"),
                "/gallery/3.html": ("Gallery post 3 (fictional)", "crop", "2026-11-30T07:45:00Z"),
                "/about.html": ("About this test site", "negative_a", None),
                "/private/hidden.html": ("Robots-disallowed page", "exact", None),
            }
            if path in pages:
                t, img, when = pages[path]
                return _page(host, t, image=img, time=when)
            if path == "/terms.html":
                return _text("Fictional test site owned by the DeepTrace team. Automated checks by DeepTrace permitted.")
            return httpx.Response(404, text="not found")  # includes /gallery/old-post.html: taken down

        if host == "approved-two.test":
            published = state.get("repost_published_at")
            if path == "/robots.txt":
                return _text("User-agent: *\nAllow: /\n")
            if path in ("/", "/index.html"):
                links = ["/posts/a.html", "/posts/b.html", "/go/elsewhere"] + (["/posts/new-repost.html"] if published else [])
                return _page(host, "Approved Local Test Domain Two", links=links)
            if path == "/posts/a.html":
                return _page(host, "Post A (fictional)", image="watermark", time="2026-12-01T10:00:00Z")
            if path == "/posts/b.html":
                return _page(host, "Post B (fictional)", image="negative_b", time="2026-12-02T10:00:00Z")
            if path == "/go/elsewhere":
                return httpx.Response(302, headers={"location": "https://unapproved-three.test/copy.html"})
            if path == "/posts/new-repost.html" and published:
                return _page(host, "New repost (fictional)", image="watermark_jpeg", time=published)
            if path == "/terms.html":
                return _text("Fictional test site. Automated checks by DeepTrace permitted.")
            return httpx.Response(404, text="not found")

        if host == "unapproved-three.test":
            return _page(host, "Unapproved copy", image="exact")  # reaching this would be a policy failure (tested)

        if host == "social-sim.test":
            if path == "/login":
                return httpx.Response(200, headers={"content-type": "text/html"},
                                      text="<html><head><title>Log in to continue</title></head><body>Log in</body></html>")
            return httpx.Response(302, headers={"location": f"https://social-sim.test/login?next={path}"})

        return httpx.Response(404)

    return handle
