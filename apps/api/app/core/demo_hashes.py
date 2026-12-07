"""Demo pHash values for the Python fixtures (spec 5.3). Reads `shared/demo-hashes.lock.json` only, the file the
browser generated with the real `phash()`, so Python and the web app always agree. Fixtures store keys such as
`"phash": "B_copy1"`; `resolve_phash` turns a key into its 16-hex value when a fixture loads.
"""
import json
import re
from functools import lru_cache
from pathlib import Path

# apps/api/app/core/demo_hashes.py -> repository root -> shared/
LOCK_FILE = Path(__file__).resolve().parents[4] / "shared" / "demo-hashes.lock.json"
_HEX16 = re.compile(r"[0-9a-f]{16}")


@lru_cache(maxsize=1)
def demo_hashes() -> dict[str, str]:
    """Every demo key and its 16-hex pHash. Fails loudly if the lock file is missing or malformed."""
    data = json.loads(LOCK_FILE.read_text(encoding="utf-8"))
    bad = [k for k, v in data.items() if not isinstance(v, str) or not _HEX16.fullmatch(v)]
    if bad:
        raise ValueError(f"demo-hashes.lock.json: not 16 lowercase hex: {bad}")
    return data


def resolve_phash(value: str) -> str:
    """A 16-hex pHash is returned as is; a demo key (for example `B_copy1`) becomes its locked value."""
    if _HEX16.fullmatch(value):
        return value
    try:
        return demo_hashes()[value]
    except KeyError:
        raise KeyError(f"unknown demo hash key {value!r}") from None


def hamming(a: str, b: str) -> int:
    """Number of differing bits between two 16-hex pHashes."""
    return bin(int(a, 16) ^ int(b, 16)).count("1")
