"""Module 2: Pollution Hotspot Mapping & Scoring Routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database.connection import get_db
from backend.models.entities import Hotspot, User
from backend.models.schemas import HotspotResponse
from backend.services.auth_service import require_roles
from backend.services.hotspot_sync import refresh_hotspots_and_recommendations

router = APIRouter(prefix="/api/hotspots", tags=["Hotspots"])


@router.get("", response_model=list[HotspotResponse])
def list_hotspots(db: Session = Depends(get_db)):
    """List ranked pollution hotspots along the Narmada River."""
    return db.query(Hotspot).order_by(Hotspot.hotspot_score.desc()).all()


@router.post("/recompute", response_model=list[HotspotResponse])
def recompute_hotspots(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("authority", "admin")),
):
    """Recalculate hotspot scores from current pollution reports."""
    return refresh_hotspots_and_recommendations(db)
