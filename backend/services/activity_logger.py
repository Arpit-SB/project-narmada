"""Activity logging helper for audit trails."""

from typing import Optional
from sqlalchemy.orm import Session

from backend.models.entities import ActivityLog


def log_activity(
    db: Session,
    action: str,
    entity_type: str,
    entity_id: Optional[int] = None,
    user_id: Optional[int] = None,
    details: Optional[str] = None,
) -> ActivityLog:
    """Record an immutable audit entry in the activity_logs table."""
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
    return entry
