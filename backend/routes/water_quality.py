"""Module 3: Water Quality Intelligence Routes."""

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from ai_engine.water_quality.analyzer import WATER_QUALITY_DISCLAIMER, WaterQualityAnalyzer
from backend.database.connection import get_db
from backend.models.entities import User, WaterReading
from backend.models.schemas import WaterReadingCreate, WaterReadingResponse
from backend.services.activity_logger import log_activity
from backend.services.auth_service import get_current_user_optional

router = APIRouter(prefix="/api/water-quality", tags=["Water Quality Intelligence"])
analyzer = WaterQualityAnalyzer()


@router.get("")
def list_water_readings(
    station: Optional[str] = Query(default=None),
    anomalies_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    """Return water-quality readings, anomaly flags, and safety disclaimer."""
    query = db.query(WaterReading)
    if station:
        query = query.filter(WaterReading.station_name.ilike(f"%{station.strip()}%"))
    if anomalies_only:
        query = query.filter(WaterReading.is_anomaly.is_(True))

    rows = query.order_by(WaterReading.reading_date.desc()).all()
    serialized = [WaterReadingResponse.model_validate(r).model_dump() for r in rows]
    return {
        "readings": serialized,
        "count": len(serialized),
        "anomaly_count": sum(1 for r in rows if r.is_anomaly),
        "disclaimer": WATER_QUALITY_DISCLAIMER,
    }


@router.post("", response_model=WaterReadingResponse, status_code=status.HTTP_201_CREATED)
def create_water_reading(
    payload: WaterReadingCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Record a new pH, dissolved oxygen, and turbidity reading and run IsolationForest anomaly detection."""
    historical = [
        {"ph": r.ph, "dissolved_oxygen": r.dissolved_oxygen, "turbidity": r.turbidity}
        for r in db.query(WaterReading).limit(100).all()
    ]
    eval_res = analyzer.evaluate_reading(
        ph=payload.ph,
        dissolved_oxygen=payload.dissolved_oxygen,
        turbidity=payload.turbidity,
        historical_readings=historical,
    )

    reading = WaterReading(
        station_name=payload.station_name.strip(),
        latitude=payload.latitude,
        longitude=payload.longitude,
        ph=payload.ph,
        dissolved_oxygen=payload.dissolved_oxygen,
        turbidity=payload.turbidity,
        temperature=payload.temperature,
        is_anomaly=eval_res.is_anomaly,
        anomaly_score=eval_res.anomaly_score,
        anomaly_reason="; ".join(eval_res.reasons) if eval_res.reasons else None,
        is_simulated=payload.is_simulated,
        reading_date=payload.reading_date or datetime.now(timezone.utc),
        recorded_by_id=current_user.id if current_user else None,
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)

    log_activity(
        db,
        action="water_reading_logged",
        entity_type="water_reading",
        entity_id=reading.id,
        user_id=current_user.id if current_user else None,
        details=f"{reading.station_name}: pH={reading.ph}, DO={reading.dissolved_oxygen}, Turb={reading.turbidity}, Anomaly={reading.is_anomaly}",
    )
    return reading
