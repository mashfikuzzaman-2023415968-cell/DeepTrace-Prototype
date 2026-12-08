"""Generates the p1-sara fixture pictures (spec 8.1): neutral, flat-colour, nobody in them.

Run from the repo root with the API's venv (it has Pillow):
    apps\\api\\.venv\\Scripts\\python.exe docs\\work\\p1-sara\\make_fixtures.py

One landscape in five versions, and four unrelated pictures. The measured pHashes and distances are written to
apps/web/src/modules/seal/fixtures/pairs.json by the e2e spec (GEN_PAIRS=1); this script only draws.
"""

import math
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, "../../../apps/web/src/modules/seal/fixtures"))  # docs/work/p1-sara -> repo root
W, H = 960, 640
PAPER = (246, 243, 236)
INK = (16, 21, 18)
PRIMARY = (14, 77, 58)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vgrad(w, h, top, bottom):
    """A vertical gradient, drawn one pixel wide and stretched."""
    column = Image.new("RGB", (1, h))
    px = column.load()
    for y in range(h):
        px[0, y] = lerp(top, bottom, y / max(1, h - 1))
    return column.resize((w, h))


def bird(d, x, y, ink=INK):
    """Two small arcs: a bird far away."""
    r = 9
    d.arc([x - 13, y - r, x, y + r], 200, 340, fill=ink, width=4)
    d.arc([x, y - r, x + 13, y + r], 200, 340, fill=ink, width=4)


def tree(d, x, y, s):
    """A fir: a trunk and two triangles."""
    d.rectangle([x - 7, y - s // 3, x + 7, y - 4], fill=(74, 90, 82))
    d.polygon([(x, y - s), (x - s // 2 - 14, y - s // 5), (x + s // 2 + 14, y - s // 5)], fill=(10, 58, 43))
    d.polygon([(x, y - s + 26), (x - s // 2 - 4, y - s // 3 + 6), (x + s // 2 + 4, y - s // 3 + 6)], fill=(10, 58, 43))


# --- the family: one landscape, then four versions of it -------------------------------------------------------
def landscape():
    """Sky, sun, two ranges with snow, a lake with a bank, firs, a house, birds: many shapes and gradients."""
    img = vgrad(W, H, (150, 196, 214), (246, 243, 236)).copy()
    d = ImageDraw.Draw(img)
    d.ellipse([640, 60, 800, 220], fill=(232, 163, 61))
    d.polygon([(0, 360), (130, 250), (270, 330), (420, 220), (570, 330), (720, 260), (960, 350), (960, H), (0, H)], fill=(111, 127, 117))
    d.polygon([(0, 450), (190, 330), (380, 440), (560, 300), (740, 440), (960, 380), (960, H), (0, H)], fill=PRIMARY)
    d.polygon([(560, 300), (520, 342), (545, 336), (575, 352), (600, 332)], fill=PAPER)
    d.polygon([(190, 330), (160, 360), (185, 352), (205, 366), (222, 350)], fill=PAPER)
    d.rectangle([0, 520, W, H], fill=(120, 170, 196))
    d.rectangle([330, 560, 960, 578], fill=(168, 203, 137))
    for y in (540, 584, 610):  # ripples
        d.line([(60 + (y % 30), y), (420 + (y % 90), y)], fill=(196, 222, 236), width=6)
    for x, y, s in [(120, 520, 96), (215, 538, 74), (760, 516, 104), (860, 540, 80)]:
        tree(d, x, y, s)
    d.rectangle([600, 456, 690, 520], fill=PAPER)
    d.polygon([(588, 456), (645, 418), (702, 456)], fill=(179, 38, 30))
    d.rectangle([632, 480, 658, 520], fill=INK)
    for x, y in [(250, 120), (300, 150), (190, 160), (430, 96)]:
        bird(d, x, y)
    return img


def crop(img, keep):
    """The middle `keep` of the picture, scaled back to the full size (what a trimmed repost looks like)."""
    w, h = img.size
    dx, dy = int(w * (1 - keep) / 2), int(h * (1 - keep) / 2)
    return img.crop((dx, dy, w - dx, h - dy)).resize((w, h), Image.LANCZOS)


def screenshot_of_post(img):
    """The picture inside a phone screenshot of a post: status bar, header, text, the picture, reactions, a bar."""
    sw, sh = 1080, 1920
    shot = Image.new("RGB", (sw, sh), PAPER)
    d = ImageDraw.Draw(shot)
    grey = (221, 216, 204)
    pale = (226, 239, 232)
    d.rectangle([0, 0, sw, 84], fill=PRIMARY)
    d.ellipse([28, 22, 62, 56], fill=PAPER)
    for x, w in [(80, 70), (150, 70), (220, 44)]:
        d.rounded_rectangle([x, 32, x + w, 46], radius=7, fill=pale)
    for x in (880, 930, 980):
        d.ellipse([x, 32, x + 28, 60], fill=pale)
    d.rectangle([0, 84, sw, 210], fill=(255, 255, 255))
    d.ellipse([36, 116, 104, 184], fill=grey)
    d.rounded_rectangle([130, 126, 520, 152], radius=13, fill=grey)
    d.rounded_rectangle([130, 162, 380, 180], radius=9, fill=grey)
    for i, r in enumerate((980, 900, 640)):
        d.rounded_rectangle([36, 240 + i * 44, 36 + r, 268 + i * 44], radius=14, fill=grey)
    pic_w = sw - 72
    pic_h = round(img.size[1] * pic_w / img.size[0])
    shot.paste(img.resize((pic_w, pic_h), Image.LANCZOS), (36, 392))
    y = 392 + pic_h + 36
    for i in range(4):
        d.ellipse([36 + i * 120, y, 88 + i * 120, y + 52], fill=pale)
    for i, r in enumerate((980, 900, 640, 860)):
        d.rounded_rectangle([36, y + 90 + i * 46, 36 + r, y + 118 + i * 46], radius=14, fill=grey)
    d.rectangle([0, sh - 150, sw, sh], fill=(255, 255, 255))
    for i in range(4):
        d.ellipse([90 + i * 270, sh - 112, 150 + i * 270, sh - 52], outline=PRIMARY, width=6)
    return shot


# --- four unrelated pictures -----------------------------------------------------------------------------------
def night_mountains():
    img = vgrad(W, H, (11, 16, 13), (58, 62, 92)).copy()
    d = ImageDraw.Draw(img)
    for x, y in [(80, 70), (190, 140), (330, 60), (470, 120), (620, 50), (800, 150), (880, 90), (260, 200), (720, 210)]:
        d.ellipse([x, y, x + 6, y + 6], fill=PAPER)
    moon = Image.new("L", (W, H), 0)  # a crescent: one disc minus another
    md = ImageDraw.Draw(moon)
    md.ellipse([700, 90, 850, 240], fill=255)
    md.ellipse([660, 70, 810, 220], fill=0)
    img.paste(Image.new("RGB", (W, H), (246, 243, 236)), (0, 0), moon)
    d.polygon([(0, 470), (200, 250), (360, 470)], fill=(42, 52, 70))
    d.polygon([(260, 520), (520, 200), (760, 520)], fill=(74, 70, 110))
    d.polygon([(520, 200), (490, 236), (520, 228), (548, 246), (560, 226)], fill=(226, 222, 240))
    d.polygon([(600, 500), (800, 300), (960, 460), (960, H), (0, H)], fill=(30, 34, 52))
    return img


def tea_garden():
    img = vgrad(W, H, (214, 228, 214), (246, 243, 236)).copy()
    d = ImageDraw.Draw(img)
    d.rectangle([0, 300, W, H], fill=(120, 170, 110))
    for i in range(14):  # rows of bushes curving over hills
        y0 = 310 + i * 26
        pts = [(x, y0 + 46 * math.sin(x / 150 + i * 0.25) + (i * i) / 22) for x in range(0, W + 20, 20)]
        d.line(pts, fill=(74, 128, 78) if i % 2 else (46, 104, 62), width=11, joint="curve")
    for x in (120, 520, 860):  # shade trees
        d.rectangle([x - 6, 236, x + 6, 300], fill=(74, 90, 82))
        d.ellipse([x - 60, 150, x + 60, 270], fill=(10, 58, 43))
    return img


def river_delta():
    img = Image.new("RGB", (W, H), (226, 203, 158))
    d = ImageDraw.Draw(img)
    water = (34, 110, 140)
    d.rectangle([0, 0, W, 150], fill=(150, 196, 214))
    d.line([(430, 150), (450, 260), (420, 380), (470, 500), (440, H)], fill=water, width=54, joint="curve")
    for pts, w in [
        ([(448, 270), (620, 330), (800, 350), (W, 330)], 30),
        ([(425, 380), (250, 430), (90, 470), (0, 450)], 30),
        ([(466, 500), (640, 560), (820, 590)], 24),
        ([(452, 250), (300, 290), (170, 250), (0, 270)], 20),
        ([(620, 330), (700, 440), (760, 560)], 14),
        ([(250, 430), (330, 540), (300, H)], 14),
    ]:
        d.line(pts, fill=water, width=w, joint="curve")
    for x, y, r in [(150, 190, 22), (760, 200, 26), (860, 440, 20), (60, 560, 24), (560, 150, 18)]:
        d.ellipse([x - r * 1.4, y - r, x + r * 1.4, y + r], fill=(128, 160, 96))
    return img


def pattern():
    """A geometric abstract in the spirit of rickshaw art: rings of dots. Nothing figurative."""
    img = Image.new("RGB", (W, H), PRIMARY)
    d = ImageDraw.Draw(img)
    cols = [(232, 163, 61), (226, 239, 232), (179, 38, 30), (246, 243, 236)]
    for row in range(4):
        for col in range(6):
            cx, cy = 80 + col * 160 + (80 if row % 2 else 0), 80 + row * 160
            d.ellipse([cx - 70, cy - 70, cx + 70, cy + 70], outline=cols[(row + col) % 4], width=10)
            for k in range(8):
                a = k * math.pi / 4
                px, py = cx + 46 * math.cos(a), cy + 46 * math.sin(a)
                d.ellipse([px - 16, py - 16, px + 16, py + 16], fill=cols[(k + row) % 4])
            d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=(232, 163, 61))
    return img


def save(img, name, **kwargs):
    path = os.path.join(OUT, name)
    img.save(path, optimize=True, **kwargs)
    with Image.open(path) as check:
        print(f"{os.path.getsize(path):>7} B  {check.size[0]}x{check.size[1]}  {check.format}  {name}")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    base = landscape()
    save(base, "original.png")
    save(base, "reencode-q60.jpg", quality=60)
    save(crop(base, 0.98), "crop.png")
    save(crop(base, 0.90), "crop-90.png")
    save(screenshot_of_post(base), "screenshot-of-screenshot.png")
    save(night_mountains(), "unrelated-1.png")
    save(tea_garden(), "unrelated-2.png")
    save(river_delta(), "unrelated-3.png")
    save(pattern(), "unrelated-4.png")
    sys.exit(0)
