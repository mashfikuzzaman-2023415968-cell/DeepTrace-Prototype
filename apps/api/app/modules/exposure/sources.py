"""The Source Access Policy Registry (spec 3, 4): every source DeepTrace knows, what it may do there, and why.

A row records WHAT is authorised, by whom, for what scope and until when. A source with no APPROVED record, an
expired review date, a suspension, or an integration that is not configured is never fetched. Demo sources (fictional
fixtures and the in-process `.test` sites) exist only in demo mode and say so on every screen.
"""
import json
import os
import sqlite3
from datetime import datetime, timedelta, timezone

from . import config

APPROVER = "DeepTrace demo administrator (fictional)"
TODAY = "2026-12-13T00:00:00.000Z"
REVIEW_DUE = "2027-03-13T00:00:00.000Z"
TG_TERMS = "https://telegram.org/tos/content-licensing"


def _row(**kw) -> dict:
    base = dict(
        demo_only=0, simulated=0, authorization_basis=None, permission_reference=None, terms_url=None,
        terms_reviewed_at=None, robots_checked_at=None, robots_allowed=None, allowed_methods=["discover", "inspect", "check_availability", "monitor"],
        allow_page_metadata=1, allow_image_fetch=1, allow_phash=1, allow_embedding=0, allow_external_provider=0,
        min_interval_seconds=2.0, max_concurrency=1, max_pages=20, max_depth=1, max_page_bytes=config.PAGE_MAX,
        max_image_bytes=config.IMAGE_MAX, approved_by=None, approved_at=None, review_due_at=None, suspended_reason=None,
    )
    return {**base, **kw}


def _approved(basis: str, ref: str, **kw) -> dict:
    return _row(authorization_status="APPROVED", authorization_basis=basis, permission_reference=ref,
                approved_by=APPROVER, approved_at=TODAY, review_due_at=REVIEW_DUE, **kw)


FIXTURE_BASIS = "Fictional fixture data created by the DeepTrace team for demonstration; no third party is involved."
LOCAL_SITE_BASIS = ("Controlled local test site served inside the DeepTrace server on a reserved .test name (RFC 6761); "
                    "owned by the DeepTrace team; written permission on file for the demo.")

# The in-process fixture sites need no rate limit for the sake of a third party (there is none); 0.3 s still makes the
# crawler pace itself visibly, and the per-host limiter code path is the same as for a real approved domain (2 s).
DEMO_INTERVAL = 0.3

REGISTRY: list[dict] = [
    # --- working sources -------------------------------------------------------------------------------------------
    _approved("DeepTrace's own authorised collection of fictional public-style posts (existing feature, CP-14).",
              "collection.json 2026-12-12", id="fixture-collection", name="Built-in fictional collection",
              source_type="collection", platform="other", adapter="fixture_collection", access_mode="fixture_collection",
              simulated=1, domain_or_scope="16 fictional posts shipped with the demo", allow_embedding=1,
              scope_description="Compares the case fingerprint with every post of the existing fictional collection.",
              limitation="Fictional posts only. A match here says nothing about any real platform.", min_interval_seconds=0),
    _approved("The survivor submits each link herself; DeepTrace opens it once, without login or cookies (existing CP-15).",
              "existing tracing workflow", id="submitted-urls", name="Links you submitted", source_type="submitted_url",
              platform="website", adapter="submitted_url", access_mode="user_submitted", domain_or_scope="Only the https links you added (at most 30)",
              scope_description="One request per link, no login, no cookies, at most 3 redirects, 3 MB page, 5 MB picture, 10 s.",
              allow_embedding=1, max_pages=config.MAX_SUBMITTED_URLS, max_depth=0, min_interval_seconds=1.0,
              limitation="A submitted link is a lead you gave us, not permission to crawl that website."),
    # --- demo fixture platforms (fictional, simulated) ------------------------------------------------------------
    _approved(FIXTURE_BASIS, "demo fixture tg-alpha", id="demo-tg-alpha", name="Demo Telegram Channel Alpha",
              source_type="channel", platform="telegram", adapter="simulated_platform", access_mode="simulated_fixture",
              simulated=1, demo_only=1, domain_or_scope="Fictional channel demo_alpha_channel (2 posts)",
              scope_description="Simulated Telegram data. Fingerprint arithmetic only: no AI on Telegram-derived content.",
              terms_url=TG_TERMS, allow_embedding=0, min_interval_seconds=0,
              limitation="Simulated Telegram data. Not a live Telegram discovery."),
    _approved(FIXTURE_BASIS, "demo fixture tg-beta", id="demo-tg-beta", name="Demo Telegram Channel Beta",
              source_type="channel", platform="telegram", adapter="simulated_platform", access_mode="simulated_fixture",
              simulated=1, demo_only=1, domain_or_scope="Fictional channel demo_beta_repost (3 posts)",
              scope_description="Simulated Telegram data. Fingerprint arithmetic only: no AI on Telegram-derived content.",
              terms_url=TG_TERMS, allow_embedding=0, min_interval_seconds=0,
              limitation="Simulated Telegram data. Not a live Telegram discovery."),
    _approved(FIXTURE_BASIS, "demo fixture fb-page-one", id="demo-fb-page-one", name="Demo Facebook Page One",
              source_type="page", platform="facebook", adapter="simulated_platform", access_mode="simulated_meta_fixture",
              simulated=1, demo_only=1, domain_or_scope="Fictional Page 'Demo Page One' (3 posts)", allow_embedding=1,
              scope_description="SIMULATED_META_FIXTURE: fictional records shaped like Graph API Page posts.",
              limitation="Simulated Meta data. DeepTrace has no live Meta integration.", min_interval_seconds=0),
    _approved(FIXTURE_BASIS, "demo fixture image-repo", id="demo-image-repo", name="Demo Image Repository",
              source_type="repository", platform="other", adapter="simulated_platform", access_mode="simulated_fixture",
              simulated=1, demo_only=1, domain_or_scope="Fictional public image repository (2 images)", allow_embedding=1,
              scope_description="Simulated repository listing.", limitation="Simulated data.", min_interval_seconds=0),
    _approved(LOCAL_SITE_BASIS, "LOCAL-TEST-001", id="demo-web-one", name="Demo Public Website One",
              source_type="website", platform="website", adapter="web_crawler", access_mode="approved_crawler",
              simulated=1, demo_only=1, domain_or_scope="https://demo-site-one.test/ (all paths; robots.txt applies)",
              scope_description="Case-anchored crawl from the home page, depth 1, same domain only.",
              terms_url="https://demo-site-one.test/terms.html", terms_reviewed_at=TODAY, robots_checked_at=TODAY,
              robots_allowed=1, allow_embedding=1, min_interval_seconds=DEMO_INTERVAL,
              limitation="A local test site with fictional pages. Robots-disallowed paths are skipped."),
    _approved(LOCAL_SITE_BASIS, "LOCAL-TEST-002", id="local-test-two", name="Approved Local Test Domain Two",
              source_type="website", platform="website", adapter="web_crawler", access_mode="approved_crawler",
              simulated=1, demo_only=1, domain_or_scope="https://approved-two.test/ (all paths)",
              scope_description="Case-anchored crawl from the home page, depth 1, same domain only.",
              terms_url="https://approved-two.test/terms.html", terms_reviewed_at=TODAY, robots_checked_at=TODAY,
              robots_allowed=1, allow_embedding=1, min_interval_seconds=DEMO_INTERVAL,
              limitation="A local test site with fictional pages."),
    _row(id="demo-web-three", name="Local Test Domain Three (not approved)", source_type="website", platform="website",
         adapter="web_crawler", access_mode="approved_crawler", simulated=1, demo_only=1,
         authorization_status="PENDING_REVIEW", domain_or_scope="https://unapproved-three.test/",
         scope_description="Linked from Website One. Never crawled until its own approval is recorded.",
         limitation="No permission is recorded for this domain, so DeepTrace does not crawl it.", min_interval_seconds=DEMO_INTERVAL),
    # --- real platforms: gated ------------------------------------------------------------------------------------
    _row(id="telegram-live", name="Telegram public channels (live)", source_type="channel", platform="telegram",
         adapter="telegram_public", access_mode="platform_public", authorization_status="PENDING_REVIEW",
         domain_or_scope=f"Up to {config.TG_MAX_CHANNELS} public channels, {config.TG_MAX_PAGES} pages each, {config.TG_MAX_HOPS} forward hops",
         scope_description="The existing bounded channel scan. Disabled here until counsel records the access basis.",
         terms_url=TG_TERMS, allow_embedding=0,
         limitation="Telegram's Content Licensing Terms restrict scraping and aggregation and any AI use of its data. "
                    "Live channel scanning stays off until the access basis is reviewed. Private groups are never accessible."),
    _row(id="meta-graph", name="Meta Graph API (official)", source_type="page", platform="facebook", adapter="meta_graph",
         access_mode="official_api", authorization_status="PENDING_REVIEW",
         domain_or_scope="Only Pages and fields the approved app token permits", allow_image_fetch=0,
         scope_description="Official endpoints only; tokens stay on the server; no HTML scraping as a fallback.",
         terms_url="https://developers.facebook.com/terms/",
         limitation="Needs an approved Meta app, Page access and a valid token. It can never search all of Facebook."),
    _row(id="meta-content-library", name="Meta Content Library (research)", source_type="research", platform="facebook",
         adapter="meta_content_library", access_mode="research_environment", authorization_status="PENDING_REVIEW",
         domain_or_scope="Controlled-access research environment only", allow_image_fetch=0, allow_phash=0,
         scope_description="Runs only inside Meta's secure research environment; not an ordinary production API.",
         terms_url="https://developers.facebook.com/documentation/meta-content-library",
         limitation="Research access required. DeepTrace cannot call it from its own server."),
    _row(id="google-vision", name="Google Cloud Vision Web Detection", source_type="provider", platform="website",
         adapter="google_vision", access_mode="external_provider", authorization_status="APPROVED",
         authorization_basis="Optional provider; runs only from Find copies with its own unticked consent (existing CP-15).",
         allowed_methods=["provider_lookup"], allow_external_provider=1,
         domain_or_scope="Web pages Google has indexed with a matching picture",
         scope_description="Your picture leaves the phone and goes to Google. Results are leads, not verified occurrences.",
         terms_url="https://cloud.google.com/vision/docs/detecting-web",
         limitation="Never automatic, never for someone under 18, never with Telegram content. Not complete coverage."),
    # --- not accessible ---------------------------------------------------------------------------------------------
    *[_row(id=i, name=n, source_type="unsupported", platform=p, adapter="none", access_mode="not_accessible",
           authorization_status="NOT_SUPPORTED", domain_or_scope="—", allowed_methods=[], allow_page_metadata=0,
           allow_image_fetch=0, allow_phash=0, scope_description=d, limitation=d)
      for i, n, p, d in [
          ("whatsapp-private", "WhatsApp private chats", "whatsapp", "Private messages are not accessible. DeepTrace never reads them."),
          ("imo-private", "imo messages", "imo", "Private messages are not accessible."),
          ("viber-private", "Viber private messages", "other", "Private messages are not accessible."),
          ("telegram-private", "Private Telegram groups", "telegram", "Private groups are not accessible and are never joined."),
          ("login-only", "Content behind a login", "other", "DeepTrace never signs in, so login-only content is not checked."),
      ]],
]
JSON_FIELDS = ("allowed_methods",)


def ensure_registry(conn: sqlite3.Connection) -> None:
    """Inserts each registry row once. Rows already present keep their current approval state (it may have changed)."""
    now = TODAY
    for r in REGISTRY:
        cols = {**r, "allowed_methods": json.dumps(r["allowed_methods"]), "created_at": now, "updated_at": now}
        names = ",".join(cols)
        conn.execute(f"INSERT OR IGNORE INTO exp_source ({names}) VALUES ({','.join('?' * len(cols))})", tuple(cols.values()))


def load(conn: sqlite3.Connection, source_id: str) -> dict | None:
    r = conn.execute("SELECT * FROM exp_source WHERE id=?", (source_id,)).fetchone()
    if r is None:
        return None
    d = dict(r)
    d["allowed_methods"] = json.loads(d["allowed_methods"])
    return d


def all_sources(conn: sqlite3.Connection, include_demo: bool) -> list[dict]:
    rows = [load(conn, r["id"]) for r in conn.execute("SELECT id FROM exp_source").fetchall()]
    order = {r["id"]: i for i, r in enumerate(REGISTRY)}
    return sorted([r for r in rows if r and (include_demo or not r["demo_only"])], key=lambda r: order.get(r["id"], 999))


def integration_status(src: dict) -> str:
    """The integration's own state, separate from the approval record (spec 3 C2, 7.5, 7.7)."""
    a = src["adapter"]
    if a == "meta_graph":
        if not (os.getenv("META_APP_ID") and os.getenv("META_ACCESS_TOKEN_SECRET_REF")):
            return "NOT_CONFIGURED"
        return "CONNECTED_LIMITED_SCOPE" if src["authorization_status"] == "APPROVED" else "AWAITING_META_REVIEW"
    if a == "meta_content_library":
        return "RESEARCH_ACCESS_REQUIRED"
    if a == "google_vision":
        return "AVAILABLE_WITH_CONSENT" if os.getenv("DEEPTRACE_GOOGLE_VISION_KEY") else "NOT_CONFIGURED"
    if a == "telegram_public":
        return "AUTHORIZATION_REQUIRED" if src["authorization_status"] != "APPROVED" else "READY"
    if a == "none":
        return "NOT_SUPPORTED"
    return "READY"


def expired(src: dict, now: datetime | None = None) -> bool:
    due = src.get("review_due_at")
    if not due:
        return False
    now = now or datetime.now(timezone.utc)
    return datetime.fromisoformat(due.replace("Z", "+00:00")) <= now


def ui_label(src: dict) -> str:
    """One of the labels of spec 4.3. A simulated adapter is NEVER shown as connected."""
    integ = integration_status(src)
    if src["authorization_status"] == "NOT_SUPPORTED":
        return "disabled_platform"
    if src["authorization_status"] in ("SUSPENDED", "REVOKED"):
        return "error_unavailable" if (src.get("suspended_reason") or "").startswith("AUTO") else "disabled_permission"
    if expired(src) or src["authorization_status"] == "EXPIRED":
        return "disabled_expired"
    if src["authorization_status"] != "APPROVED" or integ in ("NOT_CONFIGURED", "AWAITING_META_REVIEW", "RESEARCH_ACCESS_REQUIRED", "AUTHORIZATION_REQUIRED"):
        return "disabled_platform" if src["adapter"] in ("telegram_public", "meta_content_library") else "disabled_permission"
    if src["simulated"]:
        return "demo_simulated"
    if src["access_mode"] == "user_submitted":
        return "live_user_links"
    if src["access_mode"] == "external_provider":
        return "live_provider_consent"
    return "live_approved"


def suspend(conn: sqlite3.Connection, source_id: str, reason: str) -> None:
    """Automatic suspension after repeated 403/429/explicit blocks (spec 3 D rule 15). Needs a human to lift it."""
    conn.execute("UPDATE exp_source SET authorization_status='SUSPENDED', suspended_reason=?, updated_at=? WHERE id=?",
                 (f"AUTO: {reason}", datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"), source_id))


def due_in(days: int) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat(timespec="milliseconds").replace("+00:00", "Z")
