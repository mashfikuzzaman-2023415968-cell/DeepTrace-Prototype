"""What a public page says about itself: its pictures, its date and, for Telegram, where a post was forwarded from.
Read from the page's own metadata (Open Graph, <time>, Telegram's public post preview); never from a login."""
import re
from html import unescape
from urllib.parse import urljoin, urlparse

TG_POST = re.compile(r"^/(?:s/)?([A-Za-z0-9_]{4,32})/(\d+)/?$")


def telegram_preview(url: str) -> str | None:
    """t.me/<channel>/<post> → Telegram's public embed of that post (it shows the picture, time and "forwarded from")."""
    u = urlparse(url)
    m = TG_POST.match(u.path) if u.hostname in ("t.me", "telegram.me") else None
    return f"https://t.me/{m[1]}/{m[2]}?embed=1&mode=tme" if m else None


def _meta(html: str, *names: str) -> list[str]:
    out = []
    for n in names:
        for a, b in ((rf'(?:property|name)=["\']{re.escape(n)}["\'][^>]*content=["\']([^"\']+)', None),
                     (rf'content=["\']([^"\']+)["\'][^>]*(?:property|name)=["\']{re.escape(n)}["\']', None)):
            out += re.findall(a, html, re.I)
    return [unescape(x) for x in out]


def parse(url: str, html: str, max_images: int = 8) -> dict:
    """{'images': [...absolute urls], 'postedAt': str|None, 'title': str|None, 'forwardedFrom': str|None}."""
    imgs = _meta(html, "og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src")
    imgs += re.findall(r"background-image:url\(['\"]?([^'\")]+)", html)  # Telegram's photo tiles
    imgs += re.findall(r"<img[^>]+src=[\"']([^\"']+)", html, re.I)
    # Facebook puts a public post's photo only in its embedded JSON (escaped slashes); content photos are /v/t39 or /v/t1.
    imgs += [u.replace("\\/", "/") for u in re.findall(r'https:\\/\\/scontent[^"\s]*?fbcdn\.net\\/v\\/t(?:39|1)\.[^"\s]*', html)]
    seen, images = set(), []
    for i in imgs:
        a = urljoin(url, unescape(i))
        if a.startswith("https://") and a not in seen and not a.endswith(".svg"):
            seen.add(a)
            images.append(a)
    times = _meta(html, "article:published_time", "og:published_time", "datePublished")
    times += re.findall(r"<time[^>]+datetime=[\"']([^\"']+)", html, re.I)
    title = (_meta(html, "og:title", "twitter:title") or re.findall(r"<title[^>]*>([^<]{1,300})", html, re.I) or [None])[0]
    fwd = re.search(r'class="tgme_widget_message_forwarded_from_name"[^>]*href="([^"]+)"', html) \
        or re.search(r'href="([^"]+)"[^>]*class="tgme_widget_message_forwarded_from_name"', html)
    return {"images": images[:max_images], "postedAt": times[0] if times else None,
            "title": unescape(title).strip()[:300] if title else None, "forwardedFrom": unescape(fwd[1]) if fwd else None}


def login_wall(final_url: str, html: str) -> bool:
    """True when the platform answered with a sign-in page instead of the post (Facebook, Instagram, X)."""
    path = final_url.split("?", 1)[0].lower()
    return any(k in path for k in ("/login", "/checkpoint", "/accounts/login", "/i/flow/login")) \
        or bool(re.search(r"<title>[^<]*(log in|sign up|লগ ইন)[^<]*</title>", html[:20000], re.I))


def telegram_channel(url: str) -> str | None:
    """The channel name of any public t.me link (post, s/ preview or channel page)."""
    u = urlparse(url)
    if u.hostname not in ("t.me", "telegram.me"):
        return None
    m = re.match(r"^/(?:s/)?([A-Za-z0-9_]{4,32})(?:/\d+)?/?$", u.path)
    return m[1] if m and m[1].lower() not in ("joinchat", "share", "addstickers", "proxy") else None


def channel_posts(html: str) -> list[dict]:
    """The posts of a public channel preview page (t.me/s/<channel>): link, time, photos and "forwarded from"."""
    out = []
    for block in html.split('class="tgme_widget_message_wrap')[1:]:
        post = re.search(r'data-post="([A-Za-z0-9_]{4,32}/\d+)"', block)
        if not post:
            continue
        photos = re.findall(r"tgme_widget_message_photo_wrap[^>]*background-image:url\(['\"]?([^'\")]+)", block)
        when = re.search(r'<time[^>]+datetime="([^"]+)"', block)
        fwd = re.search(r'class="tgme_widget_message_forwarded_from_name"[^>]*href="([^"]+)"', block) \
            or re.search(r'href="([^"]+)"[^>]*class="tgme_widget_message_forwarded_from_name"', block)
        out.append({"url": f"https://t.me/{post[1]}", "postedAt": when[1] if when else None, "photos": photos[:10],
                    "forwardedFrom": unescape(fwd[1]) if fwd else None, "id": int(post[1].split("/")[1])})
    return out
