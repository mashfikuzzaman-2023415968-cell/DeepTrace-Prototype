"""Photo prep for the homepage (spec 7.1): resize to a 1600 px long edge, drop all metadata (EXIF, GPS), save WebP
under 250 KB, print width, height and size. Usage: prep_photos.py <in.jpg|png> ... <out_dir>"""
import sys
from pathlib import Path
from PIL import Image

LIMIT = 250 * 1024

def prep(src: Path, out_dir: Path) -> None:
    full = Image.open(src).convert('RGB')  # a fresh RGB image carries no EXIF or GPS
    dst = out_dir / (src.stem + '.webp')
    for edge in (1600, 1280, 1024):  # fine textures (kantha) need a smaller edge to fit
        im = full.copy()
        im.thumbnail((edge, edge))
        for q in (80, 72, 64, 56):
            im.save(dst, 'WEBP', quality=q, method=6)
            if dst.stat().st_size <= LIMIT:
                break
        if dst.stat().st_size <= LIMIT:
            break
    assert dst.stat().st_size <= LIMIT, f'{dst} still over 250 KB'
    print(f'{dst.name} {im.width}x{im.height} {dst.stat().st_size // 1024} KB q{q}')

if __name__ == '__main__':
    *srcs, out = sys.argv[1:]
    Path(out).mkdir(parents=True, exist_ok=True)
    for s in srcs:
        prep(Path(s), Path(out))
