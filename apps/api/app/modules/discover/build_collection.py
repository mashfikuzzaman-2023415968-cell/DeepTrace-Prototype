"""Builds data/collection.json, the small authorised collection that Find copies searches (spec 5.5).

Run once from the repository root (needs the AI layer, `npm run setup:ai`):

    node scripts/py.mjs apps/api/app/modules/discover/build_collection.py

Every post is fictional and badged Simulated. The pictures are the fictional, non-explicit demo pictures of the app;
the script reads them, makes the "edited" variants below in memory, and keeps only fingerprints: SHA-256, pHash and
the 768-number embedding of the same model the AI check uses. No picture is written and none is ever served.
It also prints the calibration of EDIT_COSINE: the lowest similarity of a planted variant and the highest of a decoy.
"""
import hashlib
import io
import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageOps

API = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(API))

from app.modules.analysis import model  # noqa: E402
from app.modules.discover.phash import phash  # noqa: E402

WEB = API.parent / "web"
IMG = WEB / "src/core/demo/img"
OUT = Path(__file__).resolve().parent / "data/collection.json"


def png(im: Image.Image) -> bytes:
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return buf.getvalue()


def jpeg(im: Image.Image, q: int) -> bytes:
    buf = io.BytesIO()
    im.convert("RGB").save(buf, "JPEG", quality=q)
    return buf.getvalue()


def crop(im: Image.Image, keep: float) -> Image.Image:
    """Centre crop keeping `keep` of each side."""
    w, h = im.size
    dw, dh = int(w * (1 - keep) / 2), int(h * (1 - keep) / 2)
    return im.crop((dw, dh, w - dw, h - dh))


def caption_bar(im: Image.Image) -> Image.Image:
    """A dark bar with light "text" strokes drawn on the lower part, as reposting pages often add."""
    im = im.convert("RGB").copy()
    w, h = im.size
    d = ImageDraw.Draw(im)
    d.rectangle((0, int(h * 0.82), w, h), fill=(20, 20, 20))
    for i in range(4):
        y = int(h * 0.86) + i * int(h * 0.03)
        d.line((int(w * 0.08), y, int(w * (0.9 - 0.12 * i)), y), fill=(235, 235, 235), width=3)
    return im


def colour_border(im: Image.Image) -> Image.Image:
    """A warm colour shift and a thick border."""
    r, g, b = im.convert("RGB").split()
    shifted = Image.merge("RGB", (r.point(lambda v: min(255, v + 30)), g, b.point(lambda v: max(0, v - 25))))
    return ImageOps.expand(shifted, border=24, fill=(240, 200, 60))


def source(name: str) -> Image.Image:
    return Image.open(IMG / name).convert("RGBA")


def photo(name: str) -> bytes:
    return (WEB / "public/home" / name).read_bytes()


def variants() -> list[dict]:
    """The planted families and the decoys, with their fictional post details (oldest first per family)."""
    a, b = source("s1-screenshot.png"), source("s5-screenshot.png")
    a_bytes, b_bytes = (IMG / "s1-screenshot.png").read_bytes(), (IMG / "s5-screenshot.png").read_bytes()
    half = a.resize((a.width // 2, a.height // 2), Image.Resampling.LANCZOS)
    b60 = b.resize((int(b.width * 0.6), int(b.height * 0.6)), Image.Resampling.LANCZOS)
    rows = [
        # family A: the S1 picture
        ("A", "original", a_bytes, "facebook", "https://facebook.com/fake.page.demo/posts/1001", "fake.page.demo", "2026-11-20T09:12:00Z", "Look who this is"),
        ("A", "resized_50", png(half), "telegram", "https://t.me/demo_campus_whispers/214", "demo_campus_whispers", "2026-11-20T13:40:00Z", None),
        ("A", "jpeg_q35", jpeg(a, 35), "instagram", "https://instagram.com/demo_reposts_bd/p/A3x7", "demo_reposts_bd", "2026-11-21T08:05:00Z", None),
        ("A", "crop_75", png(crop(a, 0.75)), "x", "https://x.com/demo_gossip_feed/status/5501", "demo_gossip_feed", "2026-11-21T19:30:00Z", "Again"),
        ("A", "crop_caption", png(caption_bar(crop(a, 0.85))), "tiktok", "https://tiktok.com/@demo_trend_clips/photo/7702", "demo_trend_clips", "2026-11-22T11:00:00Z", None),
        ("A", "mirror_bright", png(ImageEnhance.Brightness(ImageOps.mirror(a.convert("RGB"))).enhance(1.25)), "website", "https://demo-forum.example/t/8812", "guest_4417", "2026-11-23T22:45:00Z", None),
        # family B: the S5 picture (its first post is the earliest Telegram fixture of spec 5.3)
        ("B", "original", b_bytes, "telegram", "https://t.me/demo_dhaka_gossip/412", "demo_dhaka_gossip", "2026-11-02T18:20:00Z", None),
        ("B", "resized_60", png(b60), "facebook", "https://facebook.com/fake.page.demo/posts/2002", "fake.page.demo", "2026-11-03T10:15:00Z", None),
        ("B", "crop_70", png(crop(b, 0.70)), "instagram", "https://instagram.com/demo_city_mirror/p/B3c2", "demo_city_mirror", "2026-11-04T16:50:00Z", None),
        ("B", "colour_border", png(colour_border(b)), "website", "https://demo-forum.example/t/9120", "guest_2290", "2026-11-06T07:25:00Z", None),
        # decoys: other fictional pictures; none may match family A or B
        ("U", "decoy", photo("dhaka-lake-dusk.webp"), "instagram", "https://instagram.com/demo_travel_bd/p/U1a", "demo_travel_bd", "2026-11-05T12:00:00Z", "Evening walk"),
        ("U", "decoy", photo("dhaka-skyline-night.webp"), "facebook", "https://facebook.com/demo.city.photos/posts/3003", "demo.city.photos", "2026-11-08T20:10:00Z", None),
        ("U", "decoy", (IMG / "s2-threat-1.png").read_bytes(), "whatsapp", "https://demo-forum.example/t/7001", "guest_1188", "2026-11-09T09:40:00Z", None),
        ("U", "decoy", (IMG / "s2-threat-2.png").read_bytes(), "x", "https://x.com/demo_news_bits/status/6610", "demo_news_bits", "2026-11-12T14:05:00Z", None),
        ("U", "decoy", (IMG / "s4-threat.png").read_bytes(), "telegram", "https://t.me/demo_night_feed/61", "demo_night_feed", "2026-11-04T23:40:00Z", None),
        ("U", "decoy", (IMG / "s6-post.png").read_bytes(), "facebook", "https://facebook.com/demo.campus.notice/posts/4004", "demo.campus.notice", "2026-11-15T08:30:00Z", None),
    ]
    out = []
    for i, (fam, var, data, platform, url, handle, posted, caption) in enumerate(rows, 1):
        rgb = model.decode(data)
        _, emb = model.infer(rgb)
        post = {"id": f"c{i:02d}", "family": fam, "variant": var, "platform": platform, "url": url, "handle": handle,
                "postedAt": posted, "sha256": hashlib.sha256(data).hexdigest(), "phash": phash(data), "embedding": emb}
        if caption:
            post["caption"] = caption
        out.append(post)
    return out


def cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))


def main() -> int:
    if not model.available():
        sys.exit("the AI layer is not installed: run npm run setup:ai first")
    posts = variants()
    origin = {p["family"]: p for p in posts if p["variant"] == "original"}
    print("post  fam variant        phash-dist  cosine-to-own-origin  max-cosine-to-other-origins")
    lows, highs = [], []
    for p in posts:
        own = origin.get(p["family"])
        others = [o for f, o in origin.items() if f != p["family"]]
        d = bin(int(p["phash"], 16) ^ int(own["phash"], 16)).count("1") if own else None
        c_own = cosine(p["embedding"], own["embedding"]) if own else None
        c_other = max(cosine(p["embedding"], o["embedding"]) for o in others)
        if own and p is not own:
            lows.append(c_own)
        highs.append(c_other)
        print(f"{p['id']}   {p['family']}   {p['variant']:<14} {d if d is not None else '-':>4}        "
              f"{c_own if c_own is not None else float('nan'):.4f}                {c_other:.4f}")
    print(f"\nlowest planted variant cosine: {min(lows):.4f}; highest decoy/other-family cosine: {max(highs):.4f}")
    OUT.write_text(json.dumps({"name": "DeepTrace demo collection (fictional)", "version": "2026-12-12",
                               "posts": posts}, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"wrote {OUT.relative_to(API.parent.parent)} ({len(posts)} posts)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
