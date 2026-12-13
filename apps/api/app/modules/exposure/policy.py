"""The single policy decision point (spec 4.2): no adapter fetches anything before `evaluate_source_access` says yes.

Every decision is stored (exp_policy_decision) and every scan source keeps the id of the decision it ran under.
"""
import json
import sqlite3

from . import config, sources
from .util import new_id, now

DISCOVERY_OPS = ("discover", "inspect", "monitor")


def evaluate_source_access(conn: sqlite3.Connection, case: dict, source_id: str, operation: str,
                           requested_scope: str | None = None, record: bool = True) -> dict:
    """{allowed, denial_reason, permitted_operations, permitted_matching_methods, rate_limit, max_items,
    policy_version, authorization_record_id, decision_id}. Denials are recorded too; `record=False` only for display."""
    src = sources.load(conn, source_id)
    reason = None
    methods: list[str] = []
    if src is None:
        reason = "UNKNOWN_SOURCE"
    elif src["demo_only"] and not config.demo_mode():
        reason = "SOURCE_DISABLED"
    elif src["authorization_status"] == "NOT_SUPPORTED":
        reason = "NOT_SUPPORTED"
    elif src["authorization_status"] in ("SUSPENDED", "REVOKED"):
        reason = "POLICY_DENIED"
    elif src["authorization_status"] == "EXPIRED" or sources.expired(src):
        reason = "AUTHORIZATION_EXPIRED"
    elif src["authorization_status"] != "APPROVED":
        reason = "POLICY_DENIED"
    elif sources.integration_status(src) not in ("READY", "CONNECTED", "CONNECTED_LIMITED_SCOPE", "AVAILABLE_WITH_CONSENT"):
        reason = "SOURCE_DISABLED"
    elif operation not in src["allowed_methods"]:
        reason = "OPERATION_NOT_PERMITTED"
    elif case.get("minor") and operation in DISCOVERY_OPS:
        reason = "MINOR_CASE"  # spec 18.3: no image discovery in this module; the child path handles it
    elif src["access_mode"] == "external_provider":
        reason = "SEPARATE_CONSENT_REQUIRED"  # Google runs only from its own consented flow, never inside a scan
    if src and reason is None:
        if src["allow_image_fetch"]:
            methods.append("sha256")
        if src["allow_image_fetch"] and src["allow_phash"]:
            methods.append("phash")
        # Telegram: never ML, whatever a row says (Telegram Content Licensing Terms, spec 3 B4).
        if src["allow_image_fetch"] and src["allow_embedding"] and src["platform"] != "telegram" and config.embedding_enabled():
            methods.append("embedding")
    allowed = reason is None
    dec = {
        "decision_id": new_id("pd"), "allowed": allowed, "denial_reason": reason,
        "permitted_operations": src["allowed_methods"] if (src and allowed) else [],
        "permitted_matching_methods": methods, "rate_limit": {"min_interval_seconds": src["min_interval_seconds"]} if src else None,
        "max_items": src["max_pages"] if src else 0, "max_depth": src["max_depth"] if src else 0,
        "policy_version": config.POLICY_VERSION, "authorization_record_id": src["id"] if src else None,
        "authorization_status": src["authorization_status"] if src else None,
    }
    if not record:
        return dec
    conn.execute(
        "INSERT INTO exp_policy_decision (id, case_id, source_id, operation, allowed, denial_reason, permitted_operations,"
        " permitted_methods, min_interval_seconds, max_items, policy_version, authorization_record_id, decided_at)"
        " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (dec["decision_id"], case["id"], source_id, operation, int(allowed), reason, json.dumps(dec["permitted_operations"]),
         json.dumps(methods), src["min_interval_seconds"] if src else None, dec["max_items"], config.POLICY_VERSION,
         dec["authorization_record_id"], now()))
    return dec
