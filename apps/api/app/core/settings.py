"""Server settings, read once from the environment and `apps/api/.env` (spec 4.5)."""
import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

API_DIR = Path(__file__).resolve().parents[2]  # apps/api
REPO_DIR = API_DIR.parents[1]
VERSION = "0.1.0"

# DEMO ONLY: the signing secret used when no .env sets one. It equals the Appendix E test vector, so the
# seeded S1 receipt verifies. Any real deployment must set DEEPTRACE_SECRET in apps/api/.env (git-ignored).
DEMO_SECRET = "demo-only-secret"
# DEMO ONLY: the partner access key for the inbox and hand-over pages. Set DEEPTRACE_PARTNER_KEY for real use.
DEMO_PARTNER_KEY = "partner-demo"


@dataclass(frozen=True)
class Settings:
    """Everything configurable about the server. Frozen so nothing changes it at runtime."""

    secret: str
    db_path: Path
    serve_web: bool
    web_dist: Path
    partner_key: str = DEMO_PARTNER_KEY
    version: str = VERSION


def load_settings() -> Settings:
    """Reads the settings now (not at import), so tests can point DEEPTRACE_DB at a temporary file."""
    load_dotenv(API_DIR / ".env")  # never overrides variables already set in the environment
    return Settings(
        secret=os.getenv("DEEPTRACE_SECRET") or DEMO_SECRET,
        db_path=Path(os.getenv("DEEPTRACE_DB") or API_DIR / "deeptrace.db"),
        serve_web=os.getenv("DEEPTRACE_SERVE_WEB") == "1",
        web_dist=Path(os.getenv("DEEPTRACE_WEB_DIST") or REPO_DIR / "apps/web/dist"),
        partner_key=os.getenv("DEEPTRACE_PARTNER_KEY") or DEMO_PARTNER_KEY,
    )
