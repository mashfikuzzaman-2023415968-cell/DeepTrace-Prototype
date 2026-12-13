"""The one fingerprint service of the module (spec 6.1, 28.6): bytes in memory → exact / pHash / embedding verdict words.

Order: validate the picture (format, pixel count: decompression bombs), SHA-256, pHash + Hamming, and only when the
source policy lists "embedding" the existing on-server visual model. Scores are distances and similarities, never
probabilities, and never combined into one "confidence". The caller drops the bytes right after.
"""
import hashlib
import io
import math
import time
from dataclasses import dataclass

from PIL import Image

from app.core.demo_hashes import hamming
from app.modules.discover.phash import phash

from . import config

FORMATS = ("PNG", "JPEG", "WEBP", "GIF")


class BadImage(Exception):
    """Not a picture we will read (format, size or a decompression bomb)."""


@dataclass
class Match:
    category: str                # exact | phash | embedding | none
    sha256_match: bool
    phash_distance: int | None
    embedding_similarity: float | None
    embedding_model_version: str | None
    explanation: str
    millis: int


def validate(data: bytes) -> None:
    """Checks the header only (no full decode) so an oversized or hostile file is refused before any pixel work."""
    if len(data) > config.IMAGE_MAX:
        raise BadImage("CONTENT_TOO_LARGE")
    try:
        with Image.open(io.BytesIO(data)) as im:
            if im.format not in FORMATS:
                raise BadImage("UNSUPPORTED_CONTENT_TYPE")
            w, h = im.size
    except BadImage:
        raise
    except Exception as e:  # truncated, not a picture, PIL's own bomb error
        raise BadImage("UNSUPPORTED_CONTENT_TYPE") from e
    if w * h > config.MAX_PIXELS or w < 8 or h < 8:
        raise BadImage("CONTENT_TOO_LARGE" if w * h > config.MAX_PIXELS else "UNSUPPORTED_CONTENT_TYPE")


def _cos(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na, nb = math.sqrt(sum(x * x for x in a)), math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if na and nb else 0.0


def embed(data: bytes) -> list[float] | None:
    """The analysis module's embedding of a picture, or None when the model is not installed or the picture too small."""
    from app.modules.analysis import model as ai
    if not (config.embedding_enabled() and ai.available()):
        return None
    rgb = ai.decode(data)
    if rgb is None or min(rgb.shape[:2]) < ai.MIN_SIDE:
        return None
    return ai.infer(rgb)[1]


def fingerprints(data: bytes, with_embedding: bool) -> dict:
    """The reference fingerprints of a picture (used only for the synthetic demo reference; real cases send their own)."""
    validate(data)
    out = {"sha256": hashlib.sha256(data).hexdigest(), "phash": phash(data)}
    if with_embedding:
        e = embed(data)
        if e is not None:
            out["embedding"] = e
    return out


def compare(data: bytes, ref: dict, methods: list[str]) -> Match:
    """`ref` = {'sha256', 'phash', 'embedding'?}. `methods` = what the policy permits for this source."""
    t0 = time.perf_counter()
    validate(data)
    ms = lambda: int((time.perf_counter() - t0) * 1000)  # noqa: E731
    if "sha256" in methods and ref.get("sha256") and hashlib.sha256(data).hexdigest() == ref["sha256"]:
        return Match("exact", True, 0, None, None, "Byte-identical to the case picture (SHA-256 equal).", ms())
    d = None
    if "phash" in methods and ref.get("phash"):
        d = hamming(phash(data), ref["phash"])
        if d <= config.HAMMING_LIKELY:
            return Match("phash", False, d, None, None,
                         f"Perceptual fingerprint differs in {d} of 64 bits (threshold {config.HAMMING_LIKELY}): likely the same picture.", ms())
    if "embedding" in methods and ref.get("embedding"):
        e = embed(data)
        if e is not None:
            s = round(_cos(e, ref["embedding"]), 3)
            if s >= config.EDIT_COSINE:
                return Match("embedding", False, d, s, config.EMBEDDING_MODEL,
                             f"Visual embedding similarity {s} (threshold {config.EDIT_COSINE}): possibly an edited copy. Not a probability.", ms())
            return Match("none", False, d, s, config.EMBEDDING_MODEL, "No method matched.", ms())
    note = "No method matched." if "embedding" in methods or "phash" not in methods else \
        "No fingerprint match. Visual embeddings are not permitted for this source, so edited copies may be missed."
    return Match("none", False, d, None, None, note, ms())
