"""Survivor-controlled monitoring (spec 5 stage 7, 11.6, 13). Off by default, per case, per source, time-bounded,
revocable. This prototype has NO durable scheduler, so the mode is honestly "on demand": the configuration and the
due time are stored, and a check runs only when the survivor (or caseworker) presses "Run the check now". Nothing
claims to run in the background. Notifications are content-free.
"""
import json
import sqlite3
from datetime import timedelta

from . import sources
from .policy import evaluate_source_access
from .util import consent, event, now, parse

MODE = "on_demand"
NOTIFICATION_TEXT = "DeepTrace has a new case update. Open the app to review it."
PREFS = ("none", "in_app")
MIN_INTERVAL = {"simulated_platform": 5, "fixture_collection": 5, "web_crawler": 60, "submitted_url": 360}  # minutes
MAX_DAYS = 90


def get(conn: sqlite3.Connection, case_id: str) -> dict:
    r = conn.execute("SELECT * FROM exp_monitoring WHERE case_id=?", (case_id,)).fetchone()
    if r is None:
        return {"enabled": False, "paused": False, "state": "off", "selected_source_ids": [], "mode": MODE,
                "scheduler_running": False, "notification_text": NOTIFICATION_TEXT}
    d = dict(r)
    d["selected_source_ids"] = json.loads(d["selected_source_ids"])
    end = parse(d["end_at"])
    t = parse(now())
    expired = bool(d["enabled"] and end and end <= t)
    last = parse(d["last_run_at"]) or parse(d["start_at"])
    due_at = (last + timedelta(minutes=d["interval_minutes"])) if last else None
    d.update(state="expired" if expired else "paused" if d["paused"] else "active" if d["enabled"] else "off",
             mode=MODE, scheduler_running=False, next_scheduled_scan=None,
             check_due=bool(d["enabled"] and not d["paused"] and not expired and due_at and due_at <= t),
             due_at=due_at.isoformat(timespec="milliseconds").replace("+00:00", "Z") if due_at else None,
             notification_text=NOTIFICATION_TEXT,
             history=[dict(e) for e in conn.execute("SELECT event_type, event_timestamp FROM exp_event WHERE case_id=? AND event_type LIKE 'monitoring_%'"
                                                    " ORDER BY event_timestamp DESC LIMIT 20", (case_id,))])
    d["enabled"], d["paused"] = bool(d["enabled"]), bool(d["paused"])
    return d


def enable(conn, case: dict, source_ids: list[str], days: int, notification: str) -> dict:
    if notification not in PREFS:
        raise ValueError("notification preference")
    if not 1 <= days <= MAX_DAYS:
        raise ValueError(f"days must be 1..{MAX_DAYS}")
    ok = []
    for s in dict.fromkeys(source_ids):
        d = evaluate_source_access(conn, case, s, "monitor")
        if d["allowed"]:
            ok.append(s)
    if not ok:
        raise ValueError("no selected source may be monitored")
    adapters_used = [sources.load(conn, s)["adapter"] for s in ok]
    interval = max(MIN_INTERVAL.get(a, 60) for a in adapters_used)
    cid = consent(conn, case["id"], "monitoring of selected sources", ["case fingerprints", "selected source ids"],
                  "DeepTrace server (this case only)", "mon-1")
    t = now()
    end = (parse(t) + timedelta(days=days)).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    conn.execute("INSERT OR REPLACE INTO exp_monitoring (case_id, enabled, paused, selected_source_ids, start_at, end_at, interval_minutes,"
                 " notification_preference, consent_id, last_run_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                 (case["id"], 1, 0, json.dumps(ok), t, end, interval, notification, cid, None, t))
    event(conn, case["id"], "monitoring_enabled", sources=ok, end_at=end, interval_minutes=interval, mode=MODE)
    return get(conn, case["id"])


def set_state(conn, case_id: str, action: str) -> dict:
    cur = get(conn, case_id)
    if action == "pause" and cur["state"] == "active":
        conn.execute("UPDATE exp_monitoring SET paused=1, updated_at=? WHERE case_id=?", (now(), case_id))
    elif action == "resume" and cur["state"] == "paused":
        conn.execute("UPDATE exp_monitoring SET paused=0, updated_at=? WHERE case_id=?", (now(), case_id))
    elif action == "stop" and cur["enabled"]:
        # Sealed evidence and accepted occurrences stay; only the monitoring configuration ends.
        conn.execute("UPDATE exp_monitoring SET enabled=0, paused=0, updated_at=? WHERE case_id=?", (now(), case_id))
        conn.execute("UPDATE exp_consent SET withdrawn_at=? WHERE id=(SELECT consent_id FROM exp_monitoring WHERE case_id=?)", (now(), case_id))
    else:
        raise ValueError(f"cannot {action} from {cur['state']}")
    event(conn, case_id, {"pause": "monitoring_paused", "resume": "monitoring_resumed", "stop": "monitoring_stopped"}[action])
    return get(conn, case_id)


def runnable(conn, case_id: str) -> list[str]:
    cur = get(conn, case_id)
    if cur["state"] != "active":
        raise ValueError(f"monitoring is {cur['state']}")
    return cur["selected_source_ids"]
