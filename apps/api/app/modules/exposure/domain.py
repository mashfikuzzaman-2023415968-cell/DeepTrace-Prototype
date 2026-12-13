"""Occurrences, review, availability, recurrence and copy families (spec 6.3, 6.4, 12.4, 12.5, 28.9-28.11).

Two independent dimensions per occurrence: `review_status` (PENDING_REVIEW → ACCEPTED | REJECTED | UNCERTAIN) and
`availability_status` (ACCESSIBLE, NOT_FOUND, LOGIN_REQUIRED, ...). Neither overwrites history: reviews go to
exp_review, checks to exp_status_check, everything to exp_event. Nothing here infers who posted anything.
"""
import json
import sqlite3

from . import adapters, config, sources
from .matching import Match
from .util import event, new_id, now, parse

REVIEW_MOVES = {"PENDING_REVIEW": {"ACCEPTED", "REJECTED", "UNCERTAIN"}, "UNCERTAIN": {"ACCEPTED", "REJECTED"}}
UNAVAILABLE = ("NOT_FOUND", "REMOVAL_CONFIRMED")
RELATION_FOR = {"exact": "exact_match", "phash": "phash_match", "embedding": "embedding_candidate"}


class Conflict(Exception):
    """An invalid state transition (the API answers 409)."""


def reference(conn: sqlite3.Connection, case_id: str) -> dict:
    out = {}
    for r in conn.execute("SELECT algorithm, fingerprint_value FROM exp_fingerprint WHERE case_id=? AND status='ACTIVE'", (case_id,)):
        out[r["algorithm"]] = json.loads(r["fingerprint_value"]) if r["algorithm"] == "embedding" else r["fingerprint_value"]
    return out


def occurrence(conn: sqlite3.Connection, case_id: str, occ_id: str) -> dict | None:
    r = conn.execute("SELECT * FROM exp_occurrence WHERE id=? AND case_id=?", (occ_id, case_id)).fetchone()
    return dict(r) if r else None


def default_family(conn: sqlite3.Connection, case_id: str) -> str:
    r = conn.execute("SELECT id FROM exp_family WHERE case_id=? AND split_from IS NULL ORDER BY created_at LIMIT 1", (case_id,)).fetchone()
    if r:
        return r["id"]
    fid = new_id("fam")
    conn.execute("INSERT INTO exp_family (id, case_id, label, anchor, created_at) VALUES (?,?,?,?,?)",
                 (fid, case_id, "Family 1", "case_reference", now()))
    return fid


def identity(source_id: str, item: adapters.Item) -> str:
    """Spec 6.4: a platform-native id first, else the canonical URL. Same item twice = same occurrence."""
    if item.source_item_id:
        return f"item:{item.source_item_id}"
    return f"url:{item.canonical_url}"


def _status_check(conn, case_id: str, occ_id: str, a: adapters.Availability, at: str | None = None) -> None:
    conn.execute("INSERT INTO exp_status_check (id, case_id, occurrence_id, checked_at, availability_status, http_status,"
                 " platform_status, verification_method, error_code) VALUES (?,?,?,?,?,?,?,?,?)",
                 (new_id("chk"), case_id, occ_id, at or now(), a.status, a.http_status, a.platform_status, a.method, a.error_code))


def apply_availability(conn, case_id: str, occ: dict, a: adapters.Availability, *, scan_id: str | None = None,
                       at: str | None = None) -> str:
    """Records one check and moves the availability state. Returns the new state.
    A timeout, a 403 or a login wall is never removal; a 404 is 'not found', never 'removal confirmed'."""
    t = at or now()
    _status_check(conn, case_id, occ["id"], a, t)
    prev = occ["availability_status"]
    new = a.status
    if prev in UNAVAILABLE and new == "ACCESSIBLE":
        new = "REAPPEARED"
        event(conn, case_id, "occurrence_reappeared", occurrence_id=occ["id"], scan_id=scan_id, at=t, previous=prev)
        _recurrence(conn, case_id, "same_item_accessible_again", occ["id"], occ["id"], occ.get("family_id"), t,
                    basis=f"Previously {prev}; a check at {t} found it accessible again ({a.method}).")
    elif prev == "REAPPEARED" and new == "ACCESSIBLE":
        new = "REAPPEARED"  # stays flagged until it becomes unavailable again
    elif new == "NOT_FOUND" and prev != "NOT_FOUND":
        event(conn, case_id, "occurrence_unavailable", occurrence_id=occ["id"], scan_id=scan_id, at=t,
              http_status=a.http_status, method=a.method)
    elif new == "REMOVAL_CONFIRMED" and prev != "REMOVAL_CONFIRMED":
        event(conn, case_id, "removal_confirmed", occurrence_id=occ["id"], scan_id=scan_id, at=t, method=a.method)
    conn.execute("UPDATE exp_occurrence SET availability_status=?, last_checked_at=?, updated_at=? WHERE id=? AND case_id=?",
                 (new, t, t, occ["id"], case_id))
    return new


def check_now(conn, case: dict, occ_id: str) -> dict:
    """POST /occurrences/{id}/check: the policy first, then the source's own availability check."""
    from .policy import evaluate_source_access
    occ = occurrence(conn, case["id"], occ_id)
    if occ is None:
        raise KeyError(occ_id)
    dec = evaluate_source_access(conn, case, occ["source_id"], "check_availability")
    if not dec["allowed"]:
        a = adapters.Availability("UNKNOWN", "not checked: source policy", error_code=dec["denial_reason"])
    else:
        src = sources.load(conn, occ["source_id"])
        try:
            a = adapters.get(src["adapter"]).check_availability(src, occ, demo_state(conn))
        except Exception:  # noqa: BLE001: a failing source is an unknown status, never a crash or a "removed"
            a = adapters.Availability("UNKNOWN", "check failed", error_code="ADAPTER_ERROR")
    event(conn, case["id"], "availability_rechecked", occurrence_id=occ_id, result=a.status, policy_decision=dec["decision_id"])
    new = apply_availability(conn, case["id"], occ, a)
    return {"availability_status": new, "check": a.__dict__}


def demo_state(conn) -> dict:
    return {r["key"]: r["value"] for r in conn.execute("SELECT key, value FROM exp_demo_state")}


AVAILABILITY = ("ACCESSIBLE", "NOT_FOUND", "LOGIN_REQUIRED", "ACCESS_RESTRICTED")


def access_to_availability(code: str) -> str:
    """An adapter's access result → an availability state. Network trouble is UNREACHABLE; policy/SSRF is UNKNOWN."""
    if code in AVAILABILITY:
        return code
    if code in ("TIMEOUT", "DNS_ERROR", "TLS_ERROR", "SOURCE_UNAVAILABLE", "UNREACHABLE"):
        return "UNREACHABLE"
    return "UNKNOWN"


def record_observation(conn, case: dict, src: dict, item: adapters.Item, m: Match | None, scan_id: str,
                       access_mode: str) -> tuple[str | None, bool]:
    """Stores a match candidate or refreshes a known occurrence. Returns (occurrence id, created?).
    A known item gets last_observed_at updated; it is never counted twice (spec 6.4, 12.1)."""
    t = now()
    key = identity(src["id"], item)
    row = conn.execute("SELECT * FROM exp_occurrence WHERE case_id=? AND identity_key=?", (case["id"], key)).fetchone()
    if row is not None:
        occ = dict(row)
        conn.execute("UPDATE exp_occurrence SET last_observed_at=?, last_scan_id=?, updated_at=? WHERE id=?", (t, scan_id, t, occ["id"]))
        if m is not None and m.category != "none" and occ["match_method"] == "survivor_reported":
            _set_match(conn, occ["id"], m)
        status = access_to_availability(item.access_status)
        if status != occ["availability_status"] and not (status == "ACCESSIBLE" and occ["availability_status"] == "REAPPEARED"):
            apply_availability(conn, case["id"], occ, adapters.Availability(
                status, f"observed during scan {scan_id}", error_code=None if status in AVAILABILITY else item.access_status), scan_id=scan_id)
        return occ["id"], False
    if m is None or m.category == "none":
        return None, False
    oid = new_id("occ")
    conn.execute(
        "INSERT INTO exp_occurrence (id, case_id, source_id, identity_key, external_item_id, canonical_url, title, container_ref,"
        " container_kind, source_reported_published_at, first_observed_at, last_observed_at, last_checked_at, match_method,"
        " sha256_match, phash_distance, embedding_similarity, embedding_model_version, algorithm_version, threshold_version,"
        " match_explanation, review_status, availability_status, forwarded_from_url, simulated, access_mode, first_scan_id,"
        " last_scan_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (oid, case["id"], src["id"], key, item.source_item_id, item.canonical_url, item.title, item.container_ref,
         item.container_kind, item.published_at, t, t, t, {"exact": "sha256"}.get(m.category, m.category), int(m.sha256_match),
         m.phash_distance, m.embedding_similarity, m.embedding_model_version, config.ALGORITHM_VERSION,
         config.THRESHOLD_VERSION, m.explanation, "PENDING_REVIEW", "ACCESSIBLE", item.forwarded_from, src["simulated"],
         access_mode, scan_id, scan_id, t, t))
    _status_check(conn, case["id"], oid, adapters.Availability("ACCESSIBLE", f"observed during scan {scan_id}"), t)
    event(conn, case["id"], "candidate_detected", occurrence_id=oid, scan_id=scan_id, at=t, method=m.category, source=src["id"])
    return oid, True


def _set_match(conn, occ_id: str, m: Match) -> None:
    conn.execute("UPDATE exp_occurrence SET sha256_match=?, phash_distance=?, embedding_similarity=?, embedding_model_version=?,"
                 " match_explanation=?, algorithm_version=?, threshold_version=? WHERE id=?",
                 (int(m.sha256_match), m.phash_distance, m.embedding_similarity, m.embedding_model_version,
                  m.explanation, config.ALGORITHM_VERSION, config.THRESHOLD_VERSION, occ_id))


def link_forwards(conn, case_id: str) -> int:
    """Platform-reported forwards (solid edges) between occurrences already stored, from the source's own attribution
    only. Never inferred from visual similarity (spec 1.3)."""
    made = 0
    for o in conn.execute("SELECT id, forwarded_from_url FROM exp_occurrence WHERE case_id=? AND forwarded_from_url IS NOT NULL", (case_id,)).fetchall():
        src = conn.execute("SELECT id FROM exp_occurrence WHERE case_id=? AND canonical_url=?",
                           (case_id, adapters.canonical(o["forwarded_from_url"]))).fetchone()
        if src and add_relationship(conn, case_id, src["id"], o["id"], "observed_forward",
                                    "The platform's own 'forwarded from' attribution on the later post.", o["forwarded_from_url"]):
            made += 1
    return made


def add_relationship(conn, case_id: str, src_occ: str | None, tgt_occ: str, kind: str, basis: str, attribution: str | None = None) -> bool:
    cur = conn.execute("INSERT OR IGNORE INTO exp_relationship (id, case_id, source_occurrence_id, target_occurrence_id,"
                       " relationship_type, evidence_basis, source_attribution_reference, created_at) VALUES (?,?,?,?,?,?,?,?)",
                       (new_id("rel"), case_id, src_occ, tgt_occ, kind, basis, attribution, now()))
    if cur.rowcount:
        event(conn, case_id, "relationship_created", occurrence_id=tgt_occ, kind=kind)
    return bool(cur.rowcount)


def review(conn, case_id: str, occ_id: str, new_state: str, reviewer: str, reason: str | None) -> dict:
    """The review state machine of spec 28.9. A rejected candidate cannot become accepted by an ordinary action."""
    occ = occurrence(conn, case_id, occ_id)
    if occ is None:
        raise KeyError(occ_id)
    prev = occ["review_status"]
    if new_state not in REVIEW_MOVES.get(prev, set()):
        raise Conflict(f"{prev} → {new_state} is not allowed")
    t = now()
    conn.execute("BEGIN")
    try:
        conn.execute("INSERT INTO exp_review (id, case_id, occurrence_id, previous_state, new_state, reviewer, reason, at) VALUES (?,?,?,?,?,?,?,?)",
                     (new_id("rev"), case_id, occ_id, prev, new_state, reviewer, (reason or "")[:500] or None, t))
        fam = occ["family_id"]
        if new_state == "ACCEPTED" and occ["match_method"] in ("sha256", "phash", "embedding"):
            fam = fam or default_family(conn, case_id)
        conn.execute("UPDATE exp_occurrence SET review_status=?, accepted_at=?, family_id=?, family_reason=?, updated_at=? WHERE id=? AND case_id=?",
                     (new_state, t if new_state == "ACCEPTED" else occ["accepted_at"], fam if new_state == "ACCEPTED" else occ["family_id"],
                      occ["match_explanation"] if new_state == "ACCEPTED" else occ["family_reason"], t, occ_id, case_id))
        event(conn, case_id, {"ACCEPTED": "candidate_accepted", "REJECTED": "candidate_rejected", "UNCERTAIN": "candidate_uncertain"}[new_state],
              occurrence_id=occ_id, at=t, previous=prev, reviewer=reviewer)
        if new_state == "ACCEPTED":
            kind = RELATION_FOR.get({"sha256": "exact"}.get(occ["match_method"], occ["match_method"]))
            if kind:
                add_relationship(conn, case_id, None, occ_id, kind, occ["match_explanation"])
            event(conn, case_id, "occurrence_added", occurrence_id=occ_id, at=t)
            link_forwards(conn, case_id)
            _recurrence_on_accept(conn, case_id, occurrence(conn, case_id, occ_id), t)
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    return occurrence(conn, case_id, occ_id)


def _recurrence(conn, case_id: str, kind: str, prev_id: str, new_id_: str, family: str | None, at: str, basis: str) -> None:
    event(conn, case_id, "recurrence_detected", occurrence_id=new_id_, at=at, recurrence_type=kind, previous_occurrence_id=prev_id,
          new_occurrence_id=new_id_, family_id=family, evidence_basis=basis, human_review_required=True)


def _recurrence_on_accept(conn, case_id: str, occ: dict, at: str) -> None:
    """Type B (spec 28.11): a NEW distinct occurrence accepted after another member of its family became unavailable.
    Says nothing about who posted it."""
    if not occ.get("family_id"):
        return
    gone = conn.execute(
        "SELECT o.id, o.availability_status, (SELECT MIN(c.checked_at) FROM exp_status_check c WHERE c.occurrence_id=o.id"
        " AND c.case_id=o.case_id AND c.availability_status IN ('NOT_FOUND','REMOVAL_CONFIRMED')) AS gone_at"
        " FROM exp_occurrence o WHERE o.case_id=? AND o.family_id=? AND o.id<>? AND o.review_status='ACCEPTED'"
        " AND o.availability_status IN ('NOT_FOUND','REMOVAL_CONFIRMED')", (case_id, occ["family_id"], occ["id"])).fetchall()
    for g in gone:
        if g["gone_at"] and g["gone_at"] <= occ["first_observed_at"]:
            _recurrence(conn, case_id, "new_occurrence_after_unavailable", g["id"], occ["id"], occ["family_id"], at,
                        basis=f"A copy in the same family was {g['availability_status']} from {g['gone_at']}; this new item "
                              f"was first observed at {occ['first_observed_at']}.")
            return  # one event per accepted occurrence is enough


def split_family(conn, case_id: str, occ_id: str, reviewer: str) -> str:
    """Moves one occurrence into a new family (a reviewer corrects a false grouping). The old link stays in events."""
    occ = occurrence(conn, case_id, occ_id)
    if occ is None:
        raise KeyError(occ_id)
    if not occ["family_id"]:
        raise Conflict("not in a family")
    fid = new_id("fam")
    n = conn.execute("SELECT COUNT(*) n FROM exp_family WHERE case_id=?", (case_id,)).fetchone()["n"]
    conn.execute("INSERT INTO exp_family (id, case_id, label, anchor, split_from, created_at) VALUES (?,?,?,?,?,?)",
                 (fid, case_id, f"Family {n + 1}", f"occurrence:{occ_id}", occ["family_id"], now()))
    conn.execute("UPDATE exp_occurrence SET family_id=?, family_reason=?, updated_at=? WHERE id=?",
                 (fid, f"Split from {occ['family_id']} by a reviewer", now(), occ_id))
    event(conn, case_id, "family_split", occurrence_id=occ_id, previous_family=occ["family_id"], new_family=fid, reviewer=reviewer)
    return fid


def set_report_status(conn, case_id: str, occ_id: str, status: str) -> dict:
    """The survivor's own record: she prepared a report, or she says she sent it. DeepTrace never submits anything."""
    occ = occurrence(conn, case_id, occ_id)
    if occ is None:
        raise KeyError(occ_id)
    if occ["review_status"] != "ACCEPTED":
        raise Conflict("only an occurrence in the case can be reported")
    order = ["none", "prepared", "sent", "response_received"]
    if status not in order or order.index(status) < order.index(occ["report_status"]):
        raise Conflict("report status moves forward only")
    t = now()
    conn.execute("UPDATE exp_occurrence SET report_status=?, report_updated_at=?, updated_at=? WHERE id=?", (status, t, t, occ_id))
    event(conn, case_id, {"prepared": "report_prepared", "sent": "report_marked_sent", "response_received": "report_response_recorded"}[status],
          occurrence_id=occ_id, at=t, by="survivor")
    return occurrence(conn, case_id, occ_id)


def add_submitted_links(conn, case: dict, urls: list[str]) -> list[dict]:
    """The survivor's own links join the case as survivor-reported (dotted edge). They are checked at the next scan."""
    out = []
    t = now()
    for raw in urls:
        url = adapters.canonical(raw.strip())
        key = f"url:{url}"
        row = conn.execute("SELECT id FROM exp_occurrence WHERE case_id=? AND identity_key=?", (case["id"], key)).fetchone()
        if row:
            out.append({"id": row["id"], "url": url, "created": False})
            continue
        oid = new_id("occ")
        host = url.split("/")[2]
        platform = next((p for d, p in (("facebook", "facebook"), ("t.me", "telegram"), ("telegram", "telegram"),
                                        ("instagram", "instagram"), ("tiktok", "tiktok"), ("x.com", "x")) if d in host), "website")
        conn.execute(
            "INSERT INTO exp_occurrence (id, case_id, source_id, identity_key, external_item_id, canonical_url, container_ref,"
            " container_kind, first_observed_at, last_observed_at, match_method, algorithm_version, threshold_version,"
            " match_explanation, review_status, availability_status, accepted_at, simulated, access_mode, created_at, updated_at)"
            " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (oid, case["id"], "submitted-urls", key, f"{platform}:{url}", url, host, "website", t, t, "survivor_reported",
             config.ALGORITHM_VERSION, config.THRESHOLD_VERSION, "You added this link. DeepTrace has not matched it yet.",
             "ACCEPTED", "UNKNOWN", t, int(host.endswith(".test")), "user_submitted", t, t))
        add_relationship(conn, case["id"], None, oid, "survivor_reported", "You added this link yourself; DeepTrace did not verify the connection.")
        event(conn, case["id"], "occurrence_added", occurrence_id=oid, at=t, by="survivor", via="submitted_link")
        out.append({"id": oid, "url": url, "created": True})
    return out


def earliest(occs: list[dict]) -> tuple[set[str], bool]:
    """Ids of the occurrence(s) observed first by DeepTrace, and whether that is a tie within one second (spec 26.5).
    Uses first_observed_at only: never the source's publication time, never a claim about the first upload."""
    times = [(parse(o["first_observed_at"]), o["id"]) for o in occs if o.get("first_observed_at")]
    if not times:
        return set(), False
    first = min(t for t, _ in times)
    tied = {i for t, i in times if (t - first).total_seconds() < 1}
    return tied, len(tied) > 1
