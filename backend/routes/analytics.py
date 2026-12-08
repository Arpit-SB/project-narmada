"""Module 4 & Admin Analytics: Overview Stats, Recommendations, Activity Logs, and PDF Export."""

from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session, joinedload

from backend.database.connection import get_db
from backend.models.entities import (
    ActivityLog,
    Hotspot,
    PollutionReport,
    Recommendation,
    User,
    WaterReading,
)
from backend.models.schemas import ActivityLogResponse, RecommendationResponse
from backend.services.activity_logger import log_activity
from backend.services.auth_service import get_current_user_optional, require_roles
from backend.services.pdf_generator import generate_environmental_pdf

router = APIRouter(prefix="/api", tags=["Analytics, Admin & PDF Reports"])


@router.get("/analytics/overview")
def analytics_overview(db: Session = Depends(get_db)):
    """Return high-level KPI metrics and location breakdowns for the dashboard."""
    reports = db.query(PollutionReport).options(joinedload(PollutionReport.ai_result)).all()
    hotspots = db.query(Hotspot).order_by(Hotspot.hotspot_score.desc()).all()
    readings = db.query(WaterReading).all()

    status_counts = {"pending": 0, "verified": 0, "resolved": 0, "dismissed": 0}
    waste_categories: dict[str, int] = {}
    for rep in reports:
        status_counts[rep.status] = status_counts.get(rep.status, 0) + 1
        if rep.ai_result and rep.ai_result.primary_category:
            cat = rep.ai_result.primary_category
            waste_categories[cat] = waste_categories.get(cat, 0) + 1

    anomaly_count = sum(1 for r in readings if r.is_anomaly)
    avg_ph = round(sum(r.ph for r in readings) / len(readings), 2) if readings else 0.0
    avg_do = round(sum(r.dissolved_oxygen for r in readings) / len(readings), 2) if readings else 0.0
    avg_turbidity = round(sum(r.turbidity for r in readings) / len(readings), 2) if readings else 0.0

    return {
        "total_reports": len(reports),
        "status_counts": status_counts,
        "hotspot_count": len(hotspots),
        "critical_or_high_hotspots": sum(1 for h in hotspots if h.risk_category in ("critical", "high")),
        "total_water_readings": len(readings),
        "water_anomalies": anomaly_count,
        "water_averages": {
            "ph": avg_ph,
            "dissolved_oxygen": avg_do,
            "turbidity": avg_turbidity,
        },
        "waste_categories": waste_categories,
        "top_hotspots": [
            {
                "location_name": h.location_name,
                "hotspot_score": h.hotspot_score,
                "risk_category": h.risk_category,
                "report_count": h.report_count,
            }
            for h in hotspots[:6]
        ],
    }


@router.get("/recommendations", response_model=list[RecommendationResponse])
def list_recommendations(db: Session = Depends(get_db)):
    """List current AI-generated hotspot mitigation recommendations."""
    return db.query(Recommendation).order_by(Recommendation.created_at.desc()).all()


@router.get("/activity-logs", response_model=list[ActivityLogResponse])
def list_activity_logs(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("authority", "admin")),
):
    """Return recent audit activity logs (authority/admin only)."""
    return db.query(ActivityLog).order_by(ActivityLog.timestamp.desc()).limit(limit).all()


@router.get("/reports/export/pdf")
def export_environmental_pdf(
    location: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Generate and download a PDF environmental intelligence report."""
    reports_q = db.query(PollutionReport).options(joinedload(PollutionReport.ai_result))
    hotspots_q = db.query(Hotspot).order_by(Hotspot.hotspot_score.desc())
    readings_q = db.query(WaterReading).order_by(WaterReading.reading_date.desc())
    recs_q = db.query(Recommendation).order_by(Recommendation.created_at.desc())

    if location:
        pattern = f"%{location.strip()}%"
        reports_q = reports_q.filter(PollutionReport.location_name.ilike(pattern))
        hotspots_q = hotspots_q.filter(Hotspot.location_name.ilike(pattern))
        readings_q = readings_q.filter(WaterReading.station_name.ilike(pattern))
        recs_q = recs_q.filter(Recommendation.location_name.ilike(pattern))

    filtered_reports = reports_q.order_by(PollutionReport.report_date.desc()).all()
    filtered_hotspots = hotspots_q.all()
    filtered_readings = readings_q.all()
    filtered_recs = recs_q.all()

    pdf_bytes = generate_environmental_pdf(
        reports=filtered_reports,
        hotspots=filtered_hotspots,
        readings=filtered_readings,
        recommendations=filtered_recs,
        location_filter=location,
    )

    log_activity(
        db,
        action="pdf_exported",
        entity_type="report_pdf",
        user_id=current_user.id if current_user else None,
        details=(
            f"Generated PDF dossier (scope={location or 'all'}, "
            f"reports={len(filtered_reports)}, hotspots={len(filtered_hotspots)}, "
            f"readings={len(filtered_readings)}, size_bytes={len(pdf_bytes)})"
        ),
    )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": 'attachment; filename="riversentry-narmada-report.pdf"',
        },
    )
