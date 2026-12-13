"""Versions, thresholds and switches of the exposure module (spec 6.2, 28.19). One place, so scans record what they used."""
import os

from app.core.settings import DEMO_SECRET

ALGORITHM_VERSION = "sha256+phash-dct8x8/1"   # the phone's pHash recipe, ported in discover/phash.py
EMBEDDING_MODEL = "deepfake-v2-vit-b16-cls/1"  # the analysis module's on-server model (its CLS embedding)
THRESHOLD_VERSION = "t1-2026-12"               # change this string whenever a number below changes
HAMMING_LIKELY = 10      # existing: pHash Hamming distance <= 10 is "Likely the same"
EDIT_COSINE = 0.61       # existing: embedding cosine >= 0.61 is "Possibly an edited copy" (never a probability)
POLICY_VERSION = "p1-2026-12-13"

MAX_SUBMITTED_URLS = 30  # existing tracing limit
MAX_REDIRECTS = 3
PAGE_MAX = 3_000_000
IMAGE_MAX = 5_000_000
TIMEOUT = 10.0
MAX_PIXELS = 40_000_000  # decompression-bomb ceiling for any fetched picture
UA = "DeepTraceExposureCheck/1.0 (+https://deeptrace.example/crawler; survivor-authorised checks only)"

# Telegram (spec 1.3, 10): ceilings of the existing reviewed workflow, never raised here.
TG_MAX_HOPS, TG_MAX_CHANNELS, TG_MAX_PAGES = 5, 4, 2


def _flag(name: str) -> bool | None:
    v = os.getenv(name)
    return None if v is None else v.strip().lower() in ("1", "true", "yes", "on")


def demo_mode() -> bool:
    """Demo endpoints and the in-process fixture sites. Explicit env wins; otherwise on only with the demo signing secret,
    so a deployment that sets its own DEEPTRACE_SECRET gets no demo routes unless it asks for them."""
    explicit = _flag("DEEPTRACE_EXPOSURE_DEMO_MODE")
    if explicit is not None:
        return explicit
    return (os.getenv("DEEPTRACE_SECRET") or DEMO_SECRET) == DEMO_SECRET


def embedding_enabled() -> bool:
    return _flag("DEEPTRACE_EXPOSURE_EMBEDDING_ENABLED") is not False
