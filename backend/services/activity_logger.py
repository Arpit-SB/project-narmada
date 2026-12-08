"""Activity and report-generation audit logging helper."""

import json
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session

from backend.config import BASE_DIR
from backend.models.entities import ActivityLog

LOG_DIR = BASE_DIR / "logs"
LOG_DIR.mkdir(parents=True, exist_ok=True)
REPORT_AUDIT_FILE = LOG_DIR / "reports_audit.jsonl"

REPORT_LOGGED_ACTIONS = {"report_created", "pdf_exported", "report_status_updated"}


def log_activity(
    db: Session,
    action: str,
    entity_type: str,
    entity_id: Optional[int] = None,
    user_id: Optional[int] = None,
    details: Optional[str] = None,
) -> ActivityLog:
    """Record an immutable audit entry in activity_logs and append report events to disk."""
    entry = ActivityLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    if action in REPORT_LOGGED_ACTIONS:
        try:
            record = {
                "log_id": entry.id,
                "timestamp": (entry.timestamp or datetime.now(timezone.utc)).isoformat(),
                "action": action,
                "entity_type": entity_type,
                "entity_id": entity_id,
                "user_id": user_id,
                "details": details,
            }
            with REPORT_AUDIT_FILE.open("a", encoding="utf-8") as fh:
                fh.write(json.dumps(record, ensure_ascii=False) + "\n")
        except OSError:
            pass

    return entry
