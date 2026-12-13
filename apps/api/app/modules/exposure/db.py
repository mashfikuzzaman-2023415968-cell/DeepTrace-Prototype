"""Tables of `exposure` (spec 15). The repository's convention: stdlib sqlite3, CREATE TABLE IF NOT EXISTS at start-up,
no ORM and no migration tool (core/db.py). Adding a column later means a new `ALTER TABLE` here, guarded by PRAGMA.

What is NEVER stored: picture bytes, thumbnails, page bodies, provider credentials, the case key itself (only its
SHA-256). Every case-scoped row carries `case_id`, and every query in this module filters on it.
Times are UTC ISO-8601 strings with milliseconds and "Z".
"""
import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS exp_case (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, key_hash TEXT NOT NULL, demo INTEGER NOT NULL DEFAULT 0,
  minor INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS exp_fingerprint (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES exp_case(id) ON DELETE CASCADE, algorithm TEXT NOT NULL,
  fingerprint_value TEXT NOT NULL, algorithm_version TEXT NOT NULL, threshold_version TEXT NOT NULL,
  origin TEXT NOT NULL, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'ACTIVE');
CREATE INDEX IF NOT EXISTS exp_fingerprint_case ON exp_fingerprint(case_id);

CREATE TABLE IF NOT EXISTS exp_source (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, source_type TEXT NOT NULL, platform TEXT NOT NULL, adapter TEXT NOT NULL,
  access_mode TEXT NOT NULL, simulated INTEGER NOT NULL, demo_only INTEGER NOT NULL DEFAULT 0,
  domain_or_scope TEXT NOT NULL, scope_description TEXT NOT NULL,
  authorization_status TEXT NOT NULL, authorization_basis TEXT, permission_reference TEXT, terms_url TEXT,
  terms_reviewed_at TEXT, robots_checked_at TEXT, robots_allowed INTEGER, allowed_methods TEXT NOT NULL,
  allow_page_metadata INTEGER NOT NULL, allow_image_fetch INTEGER NOT NULL, allow_phash INTEGER NOT NULL,
  allow_embedding INTEGER NOT NULL, allow_external_provider INTEGER NOT NULL,
  min_interval_seconds REAL NOT NULL, max_concurrency INTEGER NOT NULL, max_pages INTEGER NOT NULL,
  max_depth INTEGER NOT NULL, max_page_bytes INTEGER NOT NULL, max_image_bytes INTEGER NOT NULL,
  approved_by TEXT, approved_at TEXT, review_due_at TEXT, suspended_reason TEXT, limitation TEXT NOT NULL,
  consecutive_blocks INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS exp_policy_decision (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL, source_id TEXT NOT NULL, operation TEXT NOT NULL,
  allowed INTEGER NOT NULL, denial_reason TEXT, permitted_operations TEXT NOT NULL, permitted_methods TEXT NOT NULL,
  min_interval_seconds REAL, max_items INTEGER, policy_version TEXT NOT NULL, authorization_record_id TEXT,
  decided_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS exp_policy_case ON exp_policy_decision(case_id, decided_at);

CREATE TABLE IF NOT EXISTS exp_scan (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES exp_case(id) ON DELETE CASCADE, status TEXT NOT NULL,
  scan_mode TEXT NOT NULL, requested_by TEXT NOT NULL, created_at TEXT NOT NULL, started_at TEXT, completed_at TEXT,
  sources_requested TEXT NOT NULL, sources_allowed TEXT NOT NULL, sources_denied TEXT NOT NULL,
  items_examined INTEGER NOT NULL DEFAULT 0, exact_match_count INTEGER NOT NULL DEFAULT 0,
  phash_candidate_count INTEGER NOT NULL DEFAULT 0, embedding_candidate_count INTEGER NOT NULL DEFAULT 0,
  skipped_count INTEGER NOT NULL DEFAULT 0, error_summary TEXT, policy_snapshot TEXT NOT NULL,
  algorithm_version TEXT NOT NULL, threshold_version TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS exp_scan_case ON exp_scan(case_id, created_at);

CREATE TABLE IF NOT EXISTS exp_scan_source (
  id TEXT PRIMARY KEY, scan_id TEXT NOT NULL REFERENCES exp_scan(id) ON DELETE CASCADE, case_id TEXT NOT NULL,
  source_id TEXT NOT NULL, policy_decision_id TEXT, adapter_id TEXT NOT NULL, adapter_version TEXT NOT NULL,
  status TEXT NOT NULL, phase TEXT, started_at TEXT, completed_at TEXT,
  items_enumerated INTEGER NOT NULL DEFAULT 0, items_inspected INTEGER NOT NULL DEFAULT 0,
  images_inspected INTEGER NOT NULL DEFAULT 0, exact_matches INTEGER NOT NULL DEFAULT 0,
  phash_candidates INTEGER NOT NULL DEFAULT 0, embedding_candidates INTEGER NOT NULL DEFAULT 0,
  duplicates_suppressed INTEGER NOT NULL DEFAULT 0, items_skipped INTEGER NOT NULL DEFAULT 0,
  skipped_reasons TEXT NOT NULL DEFAULT '{}', failure_code TEXT, failure_message TEXT);
CREATE INDEX IF NOT EXISTS exp_scan_source_scan ON exp_scan_source(scan_id);

CREATE TABLE IF NOT EXISTS exp_family (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES exp_case(id) ON DELETE CASCADE, label TEXT NOT NULL,
  anchor TEXT NOT NULL, split_from TEXT, created_at TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS exp_occurrence (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES exp_case(id) ON DELETE CASCADE, source_id TEXT NOT NULL,
  identity_key TEXT NOT NULL, external_item_id TEXT, canonical_url TEXT, title TEXT, container_ref TEXT,
  container_kind TEXT, source_reported_published_at TEXT, first_observed_at TEXT NOT NULL,
  last_observed_at TEXT NOT NULL, last_checked_at TEXT, match_method TEXT NOT NULL, sha256_match INTEGER NOT NULL DEFAULT 0,
  phash_distance INTEGER, embedding_similarity REAL, embedding_model_version TEXT, algorithm_version TEXT NOT NULL,
  threshold_version TEXT NOT NULL, match_explanation TEXT NOT NULL, review_status TEXT NOT NULL,
  availability_status TEXT NOT NULL, accepted_at TEXT, family_id TEXT, family_reason TEXT,
  forwarded_from_url TEXT, provider_match_type TEXT, report_status TEXT NOT NULL DEFAULT 'none', report_updated_at TEXT, simulated INTEGER NOT NULL, access_mode TEXT NOT NULL,
  first_scan_id TEXT, last_scan_id TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  UNIQUE (case_id, identity_key));
CREATE INDEX IF NOT EXISTS exp_occ_case ON exp_occurrence(case_id, review_status);
CREATE INDEX IF NOT EXISTS exp_occ_source ON exp_occurrence(case_id, source_id);
CREATE INDEX IF NOT EXISTS exp_occ_url ON exp_occurrence(case_id, canonical_url);

CREATE TABLE IF NOT EXISTS exp_review (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL, occurrence_id TEXT NOT NULL, previous_state TEXT NOT NULL,
  new_state TEXT NOT NULL, reviewer TEXT NOT NULL, reason TEXT, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS exp_review_occ ON exp_review(case_id, occurrence_id);

CREATE TABLE IF NOT EXISTS exp_relationship (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES exp_case(id) ON DELETE CASCADE,
  source_occurrence_id TEXT, target_occurrence_id TEXT NOT NULL, relationship_type TEXT NOT NULL,
  evidence_basis TEXT NOT NULL, source_attribution_reference TEXT, created_at TEXT NOT NULL,
  UNIQUE (case_id, source_occurrence_id, target_occurrence_id, relationship_type));
CREATE INDEX IF NOT EXISTS exp_rel_case ON exp_relationship(case_id);

CREATE TABLE IF NOT EXISTS exp_event (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES exp_case(id) ON DELETE CASCADE, occurrence_id TEXT,
  scan_id TEXT, event_type TEXT NOT NULL, event_timestamp TEXT NOT NULL, event_metadata TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS exp_event_case ON exp_event(case_id, event_timestamp);

CREATE TABLE IF NOT EXISTS exp_status_check (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL, occurrence_id TEXT NOT NULL, checked_at TEXT NOT NULL,
  availability_status TEXT NOT NULL, http_status INTEGER, platform_status TEXT, verification_method TEXT NOT NULL,
  error_code TEXT);
CREATE INDEX IF NOT EXISTS exp_check_occ ON exp_status_check(case_id, occurrence_id, checked_at);

CREATE TABLE IF NOT EXISTS exp_monitoring (
  case_id TEXT PRIMARY KEY REFERENCES exp_case(id) ON DELETE CASCADE, enabled INTEGER NOT NULL, paused INTEGER NOT NULL,
  selected_source_ids TEXT NOT NULL, start_at TEXT, end_at TEXT, interval_minutes INTEGER NOT NULL,
  notification_preference TEXT NOT NULL, consent_id TEXT, last_run_at TEXT, last_failure TEXT, updated_at TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS exp_consent (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL, purpose TEXT NOT NULL, data_categories TEXT NOT NULL,
  recipient TEXT NOT NULL, disclosure_version TEXT NOT NULL, granted_at TEXT NOT NULL, withdrawn_at TEXT);

CREATE TABLE IF NOT EXISTS exp_demo_state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""


def init(conn: sqlite3.Connection) -> None:
    """Creates the module's tables and the source registry rows (idempotent), and closes scans a restart cut off."""
    conn.executescript(SCHEMA)
    from .sources import ensure_registry  # late import: sources imports nothing from here at module load
    ensure_registry(conn)
    # A scan runs in a worker thread of this process. If the process stopped, that work is gone: say so, never "running".
    conn.execute("UPDATE exp_scan SET status='FAILED', error_summary='INTERRUPTED: the server restarted during this scan',"
                 " completed_at=COALESCE(completed_at, created_at) WHERE status IN ('QUEUED','POLICY_CHECK','RUNNING','CANCEL_REQUESTED')")
    conn.execute("UPDATE exp_scan_source SET status='FAILED', failure_code='ADAPTER_ERROR',"
                 " failure_message='Interrupted by a server restart' WHERE status IN ('PENDING','RUNNING')")
