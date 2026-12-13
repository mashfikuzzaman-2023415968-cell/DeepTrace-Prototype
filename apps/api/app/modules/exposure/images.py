"""Synthetic, non-explicit demo pictures for DEMO-UTEI-001 (spec 17.1), drawn deterministically in memory.

Abstract shapes only: no person, no body, nothing intimate. Every variant is made from the reference with an ordinary
transformation (resize, JPEG, crop, recolour, watermark), so the fingerprints the scan computes are real ones.
Nothing here is written to disk.
"""
import io
from functools import lru_cache

from PIL import Image, ImageDraw, ImageOps

W, H = 640, 480


def _reference() -> Image.Image:
    im = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):  # dusk gradient
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(30 + 120 * t), int(60 + 40 * t), int(140 - 60 * t)))
    d.ellipse((380, 60, 560, 240), fill=(244, 190, 80))  # sun
    d.polygon([(0, 480), (180, 210), (360, 480)], fill=(24, 40, 70))  # hills
    d.polygon([(220, 480), (430, 260), (640, 480)], fill=(40, 70, 90))
    d.rectangle((60, 300, 140, 480), fill=(200, 90, 100))  # a kiosk-like block
    for k in range(6):  # kantha-like stitches
        d.line([(20 + k * 100, 40), (70 + k * 100, 40)], fill=(250, 240, 230), width=4)
    return im


def _negative_a() -> Image.Image:
    im = Image.new("RGB", (W, H), (235, 240, 230))
    d = ImageDraw.Draw(im)
    for k in range(10):
        d.rectangle((k * 64, 0, k * 64 + 30, H), fill=(20 + k * 20, 120, 200 - k * 15))
    d.ellipse((60, 260, 260, 460), fill=(30, 30, 30))
    return im


def _negative_b() -> Image.Image:
    im = Image.new("RGB", (W, H), (12, 18, 24))
    d = ImageDraw.Draw(im)
    for k in range(0, W, 40):
        d.line([(k, 0), (W - k, H)], fill=(90, 200, 160), width=6)
    d.rectangle((420, 40, 600, 200), fill=(250, 250, 250))
    return im


def _lookalike() -> Image.Image:
    """A DIFFERENT dusk scene with the same layout: a realistic false positive (pHash 10, embedding close) to reject."""
    im = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(40 + 110 * t), int(50 + 50 * t), int(130 - 50 * t)))
    d.ellipse((380, 80, 540, 240), fill=(250, 170, 90))
    d.polygon([(0, 480), (220, 230), (400, 480)], fill=(30, 45, 60))
    d.polygon([(260, 480), (470, 280), (640, 480)], fill=(50, 60, 80))
    d.rectangle((480, 320, 560, 480), fill=(120, 160, 90))
    return im


def _png(im: Image.Image) -> bytes:
    b = io.BytesIO()
    im.save(b, "PNG", optimize=False)
    return b.getvalue()


def _jpeg(im: Image.Image, q: int) -> bytes:
    b = io.BytesIO()
    im.save(b, "JPEG", quality=q)
    return b.getvalue()


def _watermark(im: Image.Image) -> Image.Image:
    im = im.copy()
    d = ImageDraw.Draw(im)
    d.rectangle((W - 230, H - 60, W - 10, H - 12), fill=(255, 255, 255))
    d.text((W - 220, H - 48), "reposted channel", fill=(0, 0, 0))
    return im


@lru_cache(maxsize=None)
def picture(key: str) -> bytes:
    """The bytes of one named demo picture. `reference` is the case's picture; the rest are its variants or negatives."""
    ref = _reference()
    make = {
        "reference": lambda: _png(ref),
        "exact": lambda: _png(ref),  # byte-identical copy
        "resized": lambda: _png(ref.resize((320, 240), Image.LANCZOS)),
        "compressed": lambda: _jpeg(ref, 35),
        "crop": lambda: _png(ref.crop((40, 30, 600, 450)).resize((W, H))),
        "recolour": lambda: _png(ImageOps.autocontrast(Image.merge("RGB", ref.split()[::-1]))),
        "watermark": lambda: _png(_watermark(ref)),
        "watermark_jpeg": lambda: _jpeg(_watermark(ref.resize((480, 360))), 60),
        "lookalike": lambda: _png(_lookalike()),
        "negative_a": lambda: _png(_negative_a()),
        "negative_b": lambda: _png(_negative_b()),
    }
    return make[key]()


KEYS = ("reference", "exact", "resized", "compressed", "crop", "recolour", "watermark", "watermark_jpeg", "lookalike", "negative_a", "negative_b")
