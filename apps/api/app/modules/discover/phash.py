"""The phone's pHash recipe (spec 4.2, `core/hash`) in Python, for the build script of the authorised collection.

Chrome draws a picture onto the 32x32 canvas by sampling it bilinearly at each target pixel's centre; this port does
the same, so the two give identical bits for the demo pictures (checked in tests/discover). Then: luma, 2-D DCT-II,
the top-left 8x8, median of the 63 non-DC values, first bit most significant, 16 hex characters.
"""
import io
import math

N, K = 32, 8
_COS = [[math.cos(math.pi * (2 * n + 1) * k / (2 * N)) for n in range(N)] for k in range(K)]


def _grid(data: bytes):
    """Picture bytes → 32x32x3 floats, transparent parts on white, sampled like the browser's canvas."""
    import numpy as np
    from PIL import Image

    im = Image.open(io.BytesIO(data)).convert("RGBA")
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    a = np.asarray(bg.convert("RGB"), dtype=np.float64)
    h, w = a.shape[:2]
    ys = np.clip((np.arange(N) + 0.5) * h / N - 0.5, 0, h - 1)
    xs = np.clip((np.arange(N) + 0.5) * w / N - 0.5, 0, w - 1)
    y0, x0 = np.floor(ys).astype(int), np.floor(xs).astype(int)
    y1, x1 = np.minimum(y0 + 1, h - 1), np.minimum(x0 + 1, w - 1)
    fy, fx = (ys - y0)[:, None, None], (xs - x0)[None, :, None]
    top = a[y0][:, x0] * (1 - fx) + a[y0][:, x1] * fx
    bottom = a[y1][:, x0] * (1 - fx) + a[y1][:, x1] * fx
    return np.round(top * (1 - fy) + bottom * fy)  # the canvas stores whole 0-255 values


def phash(data: bytes) -> str:
    """16 lowercase hex characters, identical to `core/hash` phash() in the browser."""
    g = _grid(data)
    luma = 0.299 * g[:, :, 0] + 0.587 * g[:, :, 1] + 0.114 * g[:, :, 2]
    coef = [sum(luma[y][x] * _COS[u][x] * _COS[v][y] for y in range(N) for x in range(N))
            for v in range(K) for u in range(K)]
    rest = sorted(coef[1:])
    median = (rest[31] + rest[32]) / 2
    bits = 0
    for c in coef:
        bits = (bits << 1) | (1 if c > median else 0)
    return f"{bits:016x}"
