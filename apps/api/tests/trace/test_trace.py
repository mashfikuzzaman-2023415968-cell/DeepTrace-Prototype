"""T-TRACE: live tracing opens only public https links, compares pictures in memory, reads Telegram's "forwarded
from", returns words not proof, and the web search needs its own consent and a configured key."""
import io

import pytest
from PIL import Image

from app.modules.discover.phash import phash
from app.modules.trace import fetch, page, router as trace

TG_HTML = """<div class="tgme_widget_message_forwarded_from">Forwarded from
<a class="tgme_widget_message_forwarded_from_name" href="https://t.me/firstchannel/42">First</a></div>
<a class="tgme_widget_message_photo_wrap" style="width:800px;background-image:url('https://cdn.example.org/p.jpg')"></a>
<time datetime="2026-11-02T08:15:00+00:00" class="time">08:15</time>"""


def _jpeg(color=(200, 30, 30), stripe=True) -> bytes:
    im = Image.new("RGB", (256, 256), color)
    if stripe:
        for x in range(0, 256, 32):
            im.paste((20, 20, 20), (x, 0, x + 12, 256))
    b = io.BytesIO()
    im.save(b, "JPEG")
    return b.getvalue()


def test_telegram_post_becomes_its_public_preview():
    assert page.telegram_preview("https://t.me/somechannel/123") == "https://t.me/somechannel/123?embed=1&mode=tme"
    assert page.telegram_preview("https://t.me/s/somechannel/123") == "https://t.me/somechannel/123?embed=1&mode=tme"
    assert page.telegram_preview("https://example.org/somechannel/123") is None


def test_page_metadata_is_read():
    m = page.parse("https://t.me/a/1", TG_HTML)
    assert m["forwardedFrom"] == "https://t.me/firstchannel/42"
    assert m["images"] == ["https://cdn.example.org/p.jpg"]
    assert m["postedAt"] == "2026-11-02T08:15:00+00:00"
    og = page.parse("https://news.example.org/a", '<meta property="og:image" content="/img/a.jpg"><title>A</title>')
    assert og["images"] == ["https://news.example.org/img/a.jpg"] and og["title"] == "A"


@pytest.mark.parametrize("url", ["http://example.org/", "https://localhost/", "https://127.0.0.1/", "https://10.1.2.3/",
                                 "https://169.254.169.254/latest/meta-data", "https://user:pw@example.org/",
                                 "https://example.org:8443/"])
def test_private_or_odd_links_are_refused_unopened(url):
    with pytest.raises(fetch.Refused):
        fetch.check_url(url)


def _fake_web(monkeypatch, pages: dict):
    def get(url, limit):
        if url not in pages:
            raise ValueError("404")
        ctype, body = pages[url]
        return url, ctype, body
    monkeypatch.setattr(fetch, "get", get)


def test_same_picture_on_a_forwarded_telegram_post(client, monkeypatch):
    pic = _jpeg()
    _fake_web(monkeypatch, {"https://t.me/secondchannel/7?embed=1&mode=tme": ("text/html", TG_HTML.encode()),
                            "https://cdn.example.org/p.jpg": ("image/jpeg", pic)})
    r = client.post("/api/trace/check", json={"url": "https://t.me/secondchannel/7", "phash": phash(pic)}).json()
    assert r["status"] == "likely_same" and r["platform"] == "telegram" and r["simulated"] is False
    assert r["forwardedFrom"] == "https://t.me/firstchannel/42" and r["postedAt"].startswith("2026-11-02")
    assert "image" not in str(r).lower().replace("no_picture", "")  # no picture or picture link goes back


def test_other_picture_is_no_match_and_dead_link_is_unreachable(client, monkeypatch):
    _fake_web(monkeypatch, {"https://news.example.org/a": ("text/html", b'<meta property="og:image" content="https://news.example.org/x.jpg">'),
                            "https://news.example.org/x.jpg": ("image/jpeg", _jpeg((10, 120, 200), stripe=False))})
    target = phash(_jpeg())
    assert client.post("/api/trace/check", json={"url": "https://news.example.org/a", "phash": target}).json()["status"] == "no_match"
    assert client.post("/api/trace/check", json={"url": "https://news.example.org/gone", "phash": target}).json()["status"] == "unreachable"


def test_web_search_needs_its_own_consent_and_a_key(client, monkeypatch):
    jpg = _jpeg()
    assert client.post("/api/trace/web", content=jpg, headers={"content-type": "image/jpeg"}).status_code == 428
    # the AI check's consent does not open the web search
    assert client.post("/api/trace/web", content=jpg, headers={"content-type": "image/jpeg",
                       "x-deepTrace-consent": "analyse-in-memory"}).status_code == 428
    monkeypatch.delenv("DEEPTRACE_GOOGLE_VISION_KEY", raising=False)
    ok = {"content-type": "image/jpeg", "x-deeptrace-consent": "search-the-web"}
    assert client.post("/api/trace/web", content=jpg, headers=ok).json() == {"available": False, "hits": []}
    assert client.get("/api/trace/info").json() == {"web": False}
    # and the web-search consent does not open the AI check
    assert client.post("/api/analysis/image", content=jpg, headers=ok).status_code == 428


def test_telegram_pictures_never_go_through_the_ai_model(client, monkeypatch):
    from app.modules.analysis import model as ai
    monkeypatch.setattr(ai, "available", lambda: True)
    monkeypatch.setattr(ai, "infer", lambda rgb: pytest.fail("ML used on a Telegram picture"))
    _fake_web(monkeypatch, {"https://t.me/secondchannel/9?embed=1&mode=tme": ("text/html", TG_HTML.encode()),
                            "https://cdn.example.org/p.jpg": ("image/jpeg", _jpeg((10, 120, 200), stripe=False))})
    r = client.post("/api/trace/check", json={"url": "https://t.me/secondchannel/9", "phash": phash(_jpeg()), "embedding": [0.1] * 768})
    assert r.json()["status"] == "no_match"


CHANNEL_HTML = """<div class="tgme_widget_message_wrap"><div class="tgme_widget_message" data-post="leakchan/5">
<a class="tgme_widget_message_photo_wrap" style="background-image:url('https://cdn.example.org/a.jpg')"></a>
<time datetime="2026-11-01T10:00:00+00:00"></time></div></div>
<div class="tgme_widget_message_wrap"><div class="tgme_widget_message" data-post="leakchan/6">
<a class="tgme_widget_message_forwarded_from_name" href="https://t.me/firstchannel/42">First</a>
<a class="tgme_widget_message_photo_wrap" style="background-image:url('https://cdn.example.org/b.jpg')"></a>
<time datetime="2026-11-02T10:00:00+00:00"></time></div></div>"""


def test_channel_scan_finds_reposts_with_fingerprints_only(client, monkeypatch):
    from app.modules.analysis import model as ai
    monkeypatch.setattr(ai, "infer", lambda rgb: pytest.fail("ML used on Telegram"))
    pic = _jpeg()
    _fake_web(monkeypatch, {"https://t.me/s/leakchan": ("text/html", CHANNEL_HTML.encode()),
                            "https://cdn.example.org/a.jpg": ("image/jpeg", _jpeg((10, 120, 200), stripe=False)),
                            "https://cdn.example.org/b.jpg": ("image/jpeg", pic)})
    r = client.post("/api/trace/channel", json={"url": "https://t.me/leakchan/1", "phash": phash(pic), "pages": 1}).json()
    assert r["status"] == "ok" and r["scanned"] == 2 and r["channel"] == "leakchan"
    assert [(h["url"], h["forwardedFrom"]) for h in r["hits"]] == [("https://t.me/leakchan/6", "https://t.me/firstchannel/42")]
    assert client.post("/api/trace/channel", json={"url": "https://example.org/x", "phash": phash(pic)}).json()["status"] == "not_telegram"


def test_login_wall_is_said_plainly(client, monkeypatch):
    _fake_web(monkeypatch, {"https://www.facebook.com/somepage/posts/1": ("text/html", b"<title>Log in or sign up to view</title>")})
    r = client.post("/api/trace/check", json={"url": "https://www.facebook.com/somepage/posts/1", "phash": phash(_jpeg())}).json()
    assert r["status"] == "login_required" and r["platform"] == "facebook"


def test_taken_down_page_and_deleted_telegram_post_are_gone(client, monkeypatch):
    """T-REMOVED: only a 404/410 or Telegram's "Post not found" counts as gone; an outage stays unreachable."""
    import httpx

    def get(url, limit):
        if url == "https://t.me/chan_x/5?embed=1&mode=tme":
            return url, "text/html", b'<div class="tgme_widget_message_error" dir="auto">Post not found</div>'
        code = {"https://news.example.org/removed": 404, "https://news.example.org/down": 503}[url]
        raise httpx.HTTPStatusError("x", request=httpx.Request("GET", url), response=httpx.Response(code))
    monkeypatch.setattr(fetch, "get", get)
    target = phash(_jpeg())
    st = lambda u: client.post("/api/trace/check", json={"url": u, "phash": target}).json()["status"]  # noqa: E731
    assert st("https://news.example.org/removed") == "gone"
    assert st("https://t.me/chan_x/5") == "gone"
    assert st("https://news.example.org/down") == "unreachable"
