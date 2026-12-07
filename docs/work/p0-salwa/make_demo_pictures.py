"""Draws the six neutral demo pictures of apps/web/src/core/demo/img/ (spec 5.4) and sanity-checks their pHash.

Run from the repo root:  apps/api/.venv/bin/python docs/work/p0-salwa/make_demo_pictures.py
Every picture is a flat-colour illustration (landscape, shapes, abstract chat bubbles): no person, no text,
nothing explicit. Lossless PNG, at most 30 KB. Several shapes and gradients give the pHash real structure, so
no DCT coefficient ties with the median. The Python pHash here only approximates the browser's (different
resampling); the authoritative values come from the `gen hashes` Playwright test.
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path("apps/web/src/core/demo/img")
W, H = 270, 480  # a phone screenshot shape, small on purpose


def vgradient(top, bottom, w=W, h=H):
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / (h - 1)
        d.line([(0, y), (w, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return img


def phone_chrome(d, bar=(38, 70, 58)):
    d.rectangle([0, 0, W, 34], fill=bar)                         # app header bar
    d.ellipse([10, 7, 30, 27], fill=(220, 230, 222))              # avatar circle (a plain disc)
    for i, w in enumerate((120, 80)):
        d.rounded_rectangle([40, 9 + i * 10, 40 + w, 14 + i * 10], 3, fill=(200, 214, 205))


def text_lines(d, y, n, x0=16, colour=(190, 196, 192)):
    for i in range(n):  # grey bars that stand for text, so there is no readable text at all
        d.rounded_rectangle([x0, y + i * 14, W - 16 - (i * 37) % 90, y + i * 14 + 7], 3, fill=colour)


def s1():
    """S1: a social post with a landscape photo card (mountains, sun, lake)."""
    img = Image.new("RGB", (W, H), (244, 241, 234))
    d = ImageDraw.Draw(img)
    phone_chrome(d)
    text_lines(d, 46, 2)
    card = vgradient((120, 170, 210), (250, 214, 160), W - 24, 250)
    c = ImageDraw.Draw(card)
    c.ellipse([160, 30, 220, 90], fill=(250, 190, 80))
    c.polygon([(0, 190), (70, 90), (130, 170), (190, 70), (246, 160), (246, 250), (0, 250)], fill=(62, 104, 84))
    c.polygon([(0, 220), (90, 150), (170, 210), (246, 180), (246, 250), (0, 250)], fill=(40, 78, 64))
    c.rectangle([0, 225, 246, 250], fill=(90, 140, 170))
    img.paste(card, (12, 80))
    text_lines(d, 345, 5)
    d.rounded_rectangle([16, 430, 120, 456], 10, fill=(214, 224, 218))
    return img


def s5():
    """S5: a channel post with an abstract night scene (moon, rings, diagonal bands)."""
    img = vgradient((24, 30, 58), (92, 64, 110))
    d = ImageDraw.Draw(img)
    for i in range(6):
        y = 300 + i * 22
        d.polygon([(0, y), (W, y - 140), (W, y - 128), (0, y + 12)], fill=(60 + i * 18, 50 + i * 10, 120 - i * 8))
    d.ellipse([30, 50, 130, 150], fill=(236, 228, 196))
    d.ellipse([58, 40, 150, 132], fill=(30, 36, 66))             # crescent
    for r in (30, 52, 74):
        d.ellipse([190 - r, 120 - r, 190 + r, 120 + r], outline=(180, 160, 220), width=4)
    d.rectangle([0, 400, W, H], fill=(18, 22, 40))
    text_lines(d, 414, 4, colour=(90, 96, 130))
    return img


def chat(seed: int, bg_top, bg_bottom, left, right):
    """Threat-message screenshots, abstract: alternating chat bubbles with no words in them."""
    img = vgradient(bg_top, bg_bottom)
    d = ImageDraw.Draw(img)
    phone_chrome(d, bar=(60, 60, 72))
    y = 48
    for i in range(9):
        w = 90 + (seed * 53 + i * 71) % 120
        h = 26 + (seed * 17 + i * 29) % 34
        if (i + seed) % 3:
            d.rounded_rectangle([12, y, 12 + w, y + h], 12, fill=left)
        else:
            d.rounded_rectangle([W - 12 - w, y, W - 12, y + h], 12, fill=right)
        y += h + 10
        if y > H - 60:
            break
    d.rectangle([0, H - 44, W, H], fill=(236, 236, 240))
    d.rounded_rectangle([10, H - 36, W - 50, H - 8], 14, fill=(255, 255, 255))
    d.ellipse([W - 42, H - 38, W - 10, H - 6], fill=right)
    return img


def s6():
    """S6: a campus-style scene: buildings, trees and a path."""
    img = vgradient((170, 210, 230), (236, 240, 220))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 300, W, H], fill=(120, 170, 100))
    for x, w, h, col in ((20, 80, 150, (200, 150, 120)), (110, 60, 190, (180, 130, 110)), (180, 75, 120, (210, 170, 140))):
        d.rectangle([x, 300 - h, x + w, 300], fill=col)
        for wy in range(300 - h + 14, 290, 22):
            for wx in range(x + 8, x + w - 10, 18):
                d.rectangle([wx, wy, wx + 9, wy + 11], fill=(240, 236, 220))
    for tx in (30, 140, 230):
        d.rectangle([tx - 4, 320, tx + 4, 370], fill=(100, 70, 50))
        d.ellipse([tx - 28, 280, tx + 28, 336], fill=(50, 120, 70))
    d.polygon([(110, H), (160, H), (150, 300), (140, 300)], fill=(220, 210, 180))
    return img


def save(img: Image.Image, name: str) -> Path:
    path = OUT / name
    img.quantize(colors=48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(path, optimize=True)
    return path


def phash(path: Path) -> int:
    """Spec 4.2 pHash, approximately: 32x32 luma, DCT-II, top-left 8x8, median without DC, bit = above median."""
    g = Image.open(path).convert("RGB").resize((32, 32), Image.Resampling.BILINEAR)
    px = [[0.299 * r + 0.587 * gg + 0.114 * b for r, gg, b in (g.getpixel((x, y)) for x in range(32))] for y in range(32)]
    cos = [[math.cos(math.pi * (2 * n + 1) * k / 64) for n in range(32)] for k in range(8)]
    coef = [[sum(cos[u][x] * cos[v][y] * px[y][x] for y in range(32) for x in range(32)) for u in range(8)] for v in range(8)]
    flat = [c for row in coef for c in row]
    rest = sorted(flat[1:])
    median = (rest[31] + rest[32]) / 2
    bits = 0
    for c in flat:
        bits = (bits << 1) | (c > median)
    return bits


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    pictures = {
        "s1-screenshot.png": s1(),
        "s5-screenshot.png": s5(),
        "s2-threat-1.png": chat(1, (236, 232, 244), (214, 220, 236), (255, 255, 255), (186, 214, 196)),
        "s2-threat-2.png": chat(4, (244, 236, 226), (226, 214, 204), (255, 252, 246), (200, 190, 222)),
        "s4-threat.png": chat(7, (222, 236, 240), (200, 214, 226), (250, 250, 252), (232, 200, 170)),
        "s6-post.png": s6(),
    }
    hashes = {}
    for name, img in pictures.items():
        p = save(img, name)
        h = phash(p)
        hashes[name] = h
        size = p.stat().st_size
        ones = bin(h).count("1")
        print(f"{name:20} {size:6} B  phash {h:016x}  bits set {ones}")
        assert size <= 30_000, f"{name} is over 30 KB"
        assert 20 <= ones <= 44, f"{name} has a degenerate hash; redraw it"
    gap = bin(hashes["s1-screenshot.png"] ^ hashes["s5-screenshot.png"]).count("1")
    print("A_origin to B_origin (approx.):", gap)
    assert gap > 14, "the two origins are too close; redraw one"
