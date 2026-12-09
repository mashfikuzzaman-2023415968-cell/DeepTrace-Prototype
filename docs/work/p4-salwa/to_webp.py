"""Encodes the captured phone screens to small WebP files for the homepage (p4-salwa). Pillow is already installed
in the API venv. Usage: python to_webp.py <pngDir> <outDir>"""
import sys
from pathlib import Path

from PIL import Image

WIDTH = 360  # about 2x the largest phone frame on the page (144 CSS px), so it stays sharp on a phone screen
QUALITY = 70

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
dst.mkdir(parents=True, exist_ok=True)
for png in sorted(src.glob("s[1-7].png")):
    img = Image.open(png).convert("RGB")
    img = img.resize((WIDTH, round(img.height * WIDTH / img.width)), Image.LANCZOS)
    out = dst / f"{png.stem}.webp"
    img.save(out, "WEBP", quality=QUALITY, method=6)
    print(out.name, img.size, out.stat().st_size, "bytes")
