"""Synchronize Hotspot and Recommendation tables from PollutionReport records."""

from datetime import datetime, timezone
from sqlalchemy.orm import Session

from ai_engine.hotspot_analysis.scorer import HotspotScorer
from backend.models.entities import Hotspot, PollutionReport, Recommendation


def refresh_hotspots_and_recommendations(db: Session) -> list[Hotspot]:
    """Recompute hotspot scores and refresh automated recommendations."""
    reports = db.query(PollutionReport).all()
    report_dicts = [
        {
            "location_name": r.location_name,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "status": r.status,
            "severity_score": r.severity_score,
        }
        for r in reports
    ]

    scorer = HotspotScorer()
    computed = scorer.compute_hotspots(report_dicts)

    db.query(Hotspot).delete()
    db.query(Recommendation).filter(Recommendation.generated_by == "riversentry-hotspot-scorer-v1").delete()

    saved_hotspots: list[Hotspot] = []
    for h in computed:
        hotspot_row = Hotspot(
            location_name=h.location_name,
            latitude=h.latitude,
            longitude=h.longitude,
            report_count=h.report_count,
            verified_count=h.verified_count,
            avg_severity=h.avg_severity,
            hotspot_score=h.hotspot_score,
            risk_category=h.risk_category,
            updated_at=datetime.now(timezone.utc),
        )
        db.add(hotspot_row)
        saved_hotspots.append(hotspot_row)

        rec_data = scorer.build_recommendation(h)
        db.add(Recommendation(**rec_data))

    db.commit()
    for hs in saved_hotspots:
        db.refresh(hs)
    return saved_hotspots
