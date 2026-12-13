"""Read models: the exposure graph, the timeline, analytics with denominators, coverage and action flags
(spec 11, 12, 14.4, 26, 28.12, 28.13). Everything is computed from stored records at request time."""
import json
import sqlite3

from . import config, domain, sources
from .policy import evaluate_source_access
from .util import now, parse

MATCH_EDGE = {"sha256": "exact_match", "phash": "phash_match", "embedding": "embedding_candidate"}


def _occs(conn, case_id: str) -> list[dict]:
    return [dict(r) for r in conn.execute("SELECT o.*, s.name AS source_name, s.platform AS platform FROM exp_occurrence o"
                                          " JOIN exp_source s ON s.id=o.source_id WHERE o.case_id=? ORDER BY o.first_observed_at", (case_id,))]


def occurrence_view(o: dict, earliest_ids: set[str] = frozenset(), tie: bool = False) -> dict:
    """The public shape of an occurrence. Never the reference fingerprint values."""
    keep = ("id", "source_id", "source_name", "platform", "canonical_url", "title", "container_ref", "container_kind",
            "external_item_id", "source_reported_published_at", "first_observed_at", "last_observed_at", "last_checked_at",
            "match_method", "sha256_match", "phash_distance", "embedding_similarity", "embedding_model_version",
            "algorithm_version", "threshold_version", "match_explanation", "review_status", "availability_status",
            "accepted_at", "family_id", "family_reason", "forwarded_from_url", "access_mode", "first_scan_id", "last_scan_id",
            "report_status", "report_updated_at")
    v = {k: o.get(k) for k in keep}
    v["simulated"] = bool(o["simulated"])
    v["sha256_match"] = bool(o["sha256_match"])
    v["earliest_observed"] = o["id"] in earliest_ids
    v["earliest_tie"] = tie and o["id"] in earliest_ids
    return v


def graph(conn, case_id: str, f: dict) -> dict:
    """Nodes and edges with their evidence basis (spec 26.2). The frontend never guesses relationships."""
    occs = _occs(conn, case_id)
    review = set(f.get("review") or ["ACCEPTED"] + (["PENDING_REVIEW", "UNCERTAIN"] if f.get("include_pending") else []))
    keep = [o for o in occs if o["review_status"] in review
            and (not f.get("platform") or o["platform"] in f["platform"])
            and (not f.get("method") or o["match_method"] in f["method"])
            and (not f.get("availability") or o["availability_status"] in f["availability"])
            and (f.get("simulated", True) or not o["simulated"])
            and (not f.get("family") or o["family_id"] == f["family"])
            and (not f.get("date_from") or o["first_observed_at"] >= f["date_from"])
            and (not f.get("date_to") or o["first_observed_at"] <= f["date_to"] + "T23:59:59.999Z")]
    accepted = [o for o in occs if o["review_status"] == "ACCEPTED"]
    first, tie = domain.earliest(accepted)
    ids = {o["id"] for o in keep}
    nodes = [{"id": "ref", "type": "case_reference", "label": "Case reference fingerprint", "simulated": False}]
    edges = []
    containers: dict[str, dict] = {}
    for o in keep:
        cid = f"src:{o['source_id']}:{o['container_ref'] or o['source_id']}"
        if cid not in containers:
            containers[cid] = {"id": cid, "type": {"channel": "channel", "page": "page", "website": "website",
                                                   "repository": "repository", "account": "collection"}.get(o["container_kind"] or "", "source"),
                               "label": o["container_ref"] or o["source_name"], "source_id": o["source_id"],
                               "source_name": o["source_name"], "platform": o["platform"], "simulated": bool(o["simulated"])}
        nodes.append({**occurrence_view(o, first, tie), "type": "occurrence", "container": cid})
        edges.append({"id": f"m:{o['id']}", "source": cid, "target": o["id"], "type": "source_membership",
                      "basis": f"This item is on {o['container_ref'] or o['source_name']}. Membership is not a forwarding claim."})
        if o["review_status"] != "ACCEPTED" and o["match_method"] in MATCH_EDGE:
            edges.append({"id": f"c:{o['id']}", "source": "ref", "target": o["id"], "type": MATCH_EDGE[o["match_method"]],
                          "pending": True, "basis": o["match_explanation"]})
    nodes[1:1] = list(containers.values())
    for r in conn.execute("SELECT * FROM exp_relationship WHERE case_id=?", (case_id,)):
        s = r["source_occurrence_id"] or "ref"
        if r["target_occurrence_id"] in ids and (s == "ref" or s in ids):
            edges.append({"id": r["id"], "source": s, "target": r["target_occurrence_id"], "type": r["relationship_type"],
                          "basis": r["evidence_basis"], "attribution": r["source_attribution_reference"], "created_at": r["created_at"]})
    fams = [dict(x) for x in conn.execute("SELECT id, label, anchor, split_from FROM exp_family WHERE case_id=?", (case_id,))]
    return {"nodes": nodes, "edges": edges, "families": fams, "earliest_tie": tie,
            "earliest_rule": "Earliest observed by DeepTrace = the earliest first-observed time among accepted occurrences "
                             "(ties within one second are shown as ties). It never means the first upload."}


TIMELINE_TYPES = None  # all event types are shown; the client groups them


def timeline(conn, case_id: str, limit: int, before: str | None) -> dict:
    q = "SELECT * FROM exp_event WHERE case_id=?" + (" AND event_timestamp < ?" if before else "") + " ORDER BY event_timestamp DESC, rowid DESC LIMIT ?"
    rows = [dict(r) for r in conn.execute(q, (case_id, *([before] if before else []), limit + 1))]
    more = len(rows) > limit
    rows = rows[:limit]
    for r in rows:
        r["event_metadata"] = json.loads(r["event_metadata"])
    occ_ids = {r["occurrence_id"] for r in rows if r["occurrence_id"]}
    times = {}
    for o in _occs(conn, case_id):
        if o["id"] in occ_ids:
            times[o["id"]] = {"label": o["title"] or o["canonical_url"], "source_name": o["source_name"], "simulated": bool(o["simulated"]),
                              "source_reported_published_at": o["source_reported_published_at"],
                              "first_observed_at": o["first_observed_at"], "last_checked_at": o["last_checked_at"]}
    return {"events": rows, "occurrences": times, "next_before": rows[-1]["event_timestamp"] if more else None}


def _pct(n: int, d: int) -> dict:
    return {"numerator": n, "denominator": d, "value": round(n / d, 3) if d else None,
            "note": None if d else "Not available: the denominator is zero."}


def analytics(conn, case_id: str) -> dict:
    occs = _occs(conn, case_id)
    acc = [o for o in occs if o["review_status"] == "ACCEPTED"]
    by = lambda key, rows: {k: sum(1 for o in rows if o[key] == k) for k in sorted({o[key] for o in rows})}  # noqa: E731
    ev = [dict(r) for r in conn.execute("SELECT event_type, event_metadata, occurrence_id, event_timestamp FROM exp_event WHERE case_id=?", (case_id,))]
    scans = [dict(r) for r in conn.execute("SELECT status, completed_at FROM exp_scan WHERE case_id=? ORDER BY created_at", (case_id,))]
    ss = by("status", [dict(r) for r in conn.execute("SELECT status FROM exp_scan_source WHERE case_id=?", (case_id,))])
    last_ok = max((s["completed_at"] for s in scans if s["status"] in ("COMPLETED", "PARTIALLY_COMPLETED") and s["completed_at"]), default=None)
    checks: dict[str, list[dict]] = {}
    for c in conn.execute("SELECT occurrence_id, checked_at, availability_status FROM exp_status_check WHERE case_id=? ORDER BY checked_at", (case_id,)):
        checks.setdefault(c["occurrence_id"], []).append(dict(c))
    # Exposure Persistence Indicator (experimental, spec 12.7): observed accessible time per occurrence with >= 2 checks.
    durations, excluded = [], 0
    to_unavailable = []
    for o in acc:
        cs = checks.get(o["id"], [])
        if len(cs) < 2:
            excluded += 1
            continue
        start = parse(o["first_observed_at"])
        end = None
        for c in cs:
            if c["availability_status"] in ("NOT_FOUND", "REMOVAL_CONFIRMED"):
                end = parse(c["checked_at"])
                to_unavailable.append({"occurrence_id": o["id"], "hours": round((end - start).total_seconds() / 3600, 1),
                                       "basis": "first observed → first check that found it unavailable (check-interval precision)"})
                break
        if end is None:
            end = parse(max(c["checked_at"] for c in cs if c["availability_status"] in ("ACCESSIBLE", "REAPPEARED")) if any(
                c["availability_status"] in ("ACCESSIBLE", "REAPPEARED") for c in cs) else o["first_observed_at"])
        durations.append(max((end - start).total_seconds() / 3600, 0))
    mon = conn.execute("SELECT * FROM exp_monitoring WHERE case_id=?", (case_id,)).fetchone()
    active_mon = len(json.loads(mon["selected_source_ids"])) if mon and mon["enabled"] and not mon["paused"] else 0
    avail = by("availability_status", acc)
    return {
        "generated_at": now(),
        "window": {"from": min((o["first_observed_at"] for o in occs), default=None), "to": now(),
                   "note": "All records of this case since its first observation."},
        "occurrences": {"accepted": len(acc), "pending_review": sum(o["review_status"] == "PENDING_REVIEW" for o in occs),
                        "uncertain": sum(o["review_status"] == "UNCERTAIN" for o in occs),
                        "rejected": sum(o["review_status"] == "REJECTED" for o in occs),
                        "definition": "Distinct occurrence records; re-scanning the same item never adds one."},
        "distinct_sources": {"value": len({o["source_id"] for o in acc}), "denominator_label": "approved sources with an accepted occurrence"},
        "match_methods": {"sha256": sum(o["match_method"] == "sha256" for o in acc), "phash": sum(o["match_method"] == "phash" for o in acc),
                          "embedding": sum(o["match_method"] == "embedding" for o in acc),
                          "forward_only": sum(o["match_method"] == "forward_only" for o in acc),
                          "survivor_reported": sum(o["match_method"] == "survivor_reported" for o in acc), "denominator": len(acc)},
        "availability": {**avail, "denominator": len(acc)},
        "still_accessible_share": _pct(avail.get("ACCESSIBLE", 0) + avail.get("REAPPEARED", 0), len(acc)),
        "reported": {"prepared": sum(o["report_status"] == "prepared" for o in acc), "sent": sum(o["report_status"] in ("sent", "response_received") for o in acc),
                     "denominator": len(acc)},
        "reappeared_events": sum(e["event_type"] == "occurrence_reappeared" for e in ev),
        "recurrence_events": sum(e["event_type"] == "recurrence_detected" for e in ev),
        "source_scans": ss, "last_successful_scan": last_ok, "active_monitoring_sources": active_mon,
        "time_to_unavailable": to_unavailable,
        "epi": {"value_hours": round(sum(durations) / len(durations), 1) if durations else None, "included": len(durations),
                "excluded": excluded, "experimental": True,
                "definition": "Mean observed-accessible time per accepted occurrence with at least two status checks, "
                              "within DeepTrace's own checks. Not total exposure on the internet; never a viewer count."},
        "coverage_note": "Bounded to the sources checked. No percentage of 'internet coverage' exists or is shown.",
    }


def flags(conn, case_id: str) -> list[dict]:
    """Transparent action flags (spec 14.4), each tied to records and a next step. No severity score."""
    out = []
    for o in _occs(conn, case_id):
        base = {"occurrence_id": o["id"], "label": o["title"] or o["canonical_url"], "simulated": bool(o["simulated"])}
        if o["review_status"] == "PENDING_REVIEW":
            out.append({**base, "flag": "candidate_awaiting_review", "next": "review"})
        elif o["review_status"] == "ACCEPTED":
            if o["availability_status"] == "REAPPEARED":
                out.append({**base, "flag": "reappeared", "next": "report"})
            elif o["availability_status"] == "ACCESSIBLE" and o["report_status"] == "none":
                out.append({**base, "flag": "still_accessible", "next": "report"})
            if o["report_status"] == "prepared":
                out.append({**base, "flag": "report_prepared_not_sent", "next": "send_report"})
            elif o["report_status"] == "sent" and o["availability_status"] in ("ACCESSIBLE", "REAPPEARED"):
                out.append({**base, "flag": "report_sent_pending", "next": "recheck"})
            if o["availability_status"] in ("UNKNOWN", "UNREACHABLE", "LOGIN_REQUIRED", "ACCESS_RESTRICTED"):
                out.append({**base, "flag": "status_unknown", "next": "recheck"})
    for s in sources.all_sources(conn, config.demo_mode()):
        if sources.ui_label(s) == "disabled_expired":
            out.append({"source_id": s["id"], "label": s["name"], "flag": "source_permission_expired", "next": "sources", "simulated": bool(s["simulated"])})
    return out


def coverage(conn, case: dict) -> list[dict]:
    """Every source with its label, permission, methods, last scan results and limitation (spec 11.7)."""
    out = []
    for s in sources.all_sources(conn, config.demo_mode()):
        last = {st: conn.execute("SELECT MAX(COALESCE(ss.completed_at, ss.started_at)) t FROM exp_scan_source ss WHERE ss.case_id=?"
                                 " AND ss.source_id=? AND ss.status IN (" + ",".join("?" * len(v)) + ")", (case["id"], s["id"], *v)).fetchone()["t"]
                for st, v in (("ok", ("COMPLETED",)), ("failed", ("FAILED", "PARTIAL")))}
        dec = _dry_policy(conn, case, s)
        from . import adapters
        out.append({
            "id": s["id"], "name": s["name"], "platform": s["platform"], "source_type": s["source_type"], "adapter": s["adapter"],
            "access_mode": s["access_mode"], "simulated": bool(s["simulated"]), "label": sources.ui_label(s),
            "authorization_status": s["authorization_status"], "integration_status": sources.integration_status(s),
            "authorization_basis": s["authorization_basis"], "permission_reference": s["permission_reference"],
            "approved_by": s["approved_by"], "approved_at": s["approved_at"], "review_due_at": s["review_due_at"],
            "terms_url": s["terms_url"], "robots_allowed": s["robots_allowed"], "scope": s["domain_or_scope"],
            "scope_description": s["scope_description"], "limitation": s["limitation"], "suspended_reason": s["suspended_reason"],
            "scannable": dec["allowed"], "denial_reason": dec["denial_reason"], "methods": dec["methods"],
            "limits": {"max_items": s["max_pages"], "max_depth": s["max_depth"], "min_interval_seconds": s["min_interval_seconds"],
                       "max_page_bytes": s["max_page_bytes"], "max_image_bytes": s["max_image_bytes"]},
            "capabilities": adapters.get(s["adapter"]).capabilities(s),
            "last_successful_scan": last["ok"], "last_failed_scan": last["failed"],
        })
    return out


def _dry_policy(conn, case: dict, s: dict) -> dict:
    """The same decision as the policy service, for display only (not recorded: no fetch follows)."""
    conn.execute("SAVEPOINT dry")
    try:
        d = evaluate_source_access(conn, case, s["id"], "discover")
    finally:
        conn.execute("ROLLBACK TO dry")
        conn.execute("RELEASE dry")
    return {"allowed": d["allowed"], "denial_reason": d["denial_reason"], "methods": d["permitted_matching_methods"]}
