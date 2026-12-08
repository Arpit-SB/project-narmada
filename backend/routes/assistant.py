"""Module 5: Environmental AI Assistant Routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from ai_engine.assistant.environmental_assistant import (
    ASSISTANT_DISCLAIMER,
    EnvironmentalAssistant,
)
from backend.config import settings
from backend.database.connection import get_db
from backend.models.entities import (
    Hotspot,
    PollutionReport,
    Recommendation,
    User,
    WaterReading,
)
from backend.models.schemas import AssistantQueryRequest, AssistantQueryResponse
from backend.services.activity_logger import log_activity
from backend.services.auth_service import get_current_user_optional

router = APIRouter(prefix="/api/assistant", tags=["Environmental AI Assistant"])


@router.post("/query", response_model=AssistantQueryResponse)
async def query_assistant(
    payload: AssistantQueryRequest,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    """Answer an environmental question grounded in live Narmada reports and water readings."""
    hotspots_q = db.query(Hotspot).order_by(Hotspot.hotspot_score.desc())
    reports_q = (
        db.query(PollutionReport)
        .options(joinedload(PollutionReport.ai_result))
        .order_by(PollutionReport.report_date.desc())
    )
    readings_q = db.query(WaterReading).order_by(WaterReading.reading_date.desc())
    recs_q = db.query(Recommendation).order_by(Recommendation.created_at.desc())

    if payload.location_filter:
        loc = f"%{payload.location_filter.strip()}%"
        hotspots_q = hotspots_q.filter(Hotspot.location_name.ilike(loc))
        reports_q = reports_q.filter(PollutionReport.location_name.ilike(loc))
        readings_q = readings_q.filter(WaterReading.station_name.ilike(loc))
        recs_q = recs_q.filter(Recommendation.location_name.ilike(loc))

    hotspots = [
        {
            "location_name": h.location_name,
            "report_count": h.report_count,
            "avg_severity": h.avg_severity,
            "hotspot_score": h.hotspot_score,
            "risk_category": h.risk_category,
        }
        for h in hotspots_q.limit(8).all()
    ]
    recent_reports = [
        {
            "id": r.id,
            "location_name": r.location_name,
            "description": r.description,
            "status": r.status,
            "severity_score": r.severity_score,
            "primary_category": r.ai_result.primary_category if r.ai_result else None,
        }
        for r in reports_q.limit(10).all()
    ]
    water_readings = [
        {
            "station_name": w.station_name,
            "ph": w.ph,
            "dissolved_oxygen": w.dissolved_oxygen,
            "turbidity": w.turbidity,
            "is_anomaly": w.is_anomaly,
            "anomaly_reason": w.anomaly_reason,
            "is_simulated": w.is_simulated,
        }
        for w in readings_q.limit(12).all()
    ]
    recommendations = [
        {
            "location_name": rec.location_name,
            "priority": rec.priority,
            "summary": rec.summary,
            "action_items": rec.action_items,
        }
        for rec in recs_q.limit(6).all()
    ]

    context = {
        "hotspots": hotspots,
        "recent_reports": recent_reports,
        "water_readings": water_readings,
        "recommendations": recommendations,
    }

    assistant = EnvironmentalAssistant(
        api_key=settings.OPENAI_API_KEY,
        base_url=settings.OPENAI_BASE_URL,
        model=settings.OPENAI_MODEL,
    )
    answer, provider = await assistant.answer_question(payload.question, context)

    log_activity(
        db,
        action="assistant_queried",
        entity_type="assistant",
        user_id=current_user.id if current_user else None,
        details=f"Query ({provider}): {payload.question[:80]}",
    )

    return AssistantQueryResponse(
        answer=answer,
        provider=provider,
        grounded_context={
            "hotspot_count": len(hotspots),
            "report_count": len(recent_reports),
            "reading_count": len(water_readings),
        },
        disclaimer=ASSISTANT_DISCLAIMER,
    )
