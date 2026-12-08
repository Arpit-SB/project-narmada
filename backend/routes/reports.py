"""Module 1 & 2: Pollution Report Submission, AI Image Detection, and Status Management."""

import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from ai_engine.hotspot_analysis.drift_predictor import RiverDriftPredictor
from ai_engine.pollution_detection.detector import PollutionDetector, VISUAL_DETECTION_DISCLAIMER
from backend.config import settings
from backend.database.connection import get_db
from backend.database.seed import JABALPUR_GHATS
from backend.models.entities import AIResult, PollutionReport, User
from backend.models.schemas import PollutionReportResponse, ReportStatusUpdate
from backend.services.activity_logger import log_activity
from backend.services.auth_service import get_current_user_optional, require_roles
from backend.services.hotspot_sync import refresh_hotspots_and_recommendations

router = APIRouter(prefix="/api", tags=["Pollution Reports & AI Detection"])
detector = PollutionDetector(model_path=settings.YOLO_MODEL_PATH)
drift_predictor = RiverDriftPredictor()

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def _save_upload(file: UploadFile) -> tuple[Path, str]:
    ext = Path(file.filename or "upload.jpg").suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported image format '{ext}'. Allowed: {', '.join(sorted(ALLOWED_IMAGE_EXTENSIONS))}",
        )
    filename = f"{uuid.uuid4().hex}{ext}"
    dest = settings.UPLOAD_DIR / filename
    content = file.file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image size exceeds 10 MB limit")
    dest.write_bytes(content)
    return dest, f"/uploads/{filename}"


@router.get("/ghats")
def list_ghats():
    """Return preset Narmada River monitoring ghats around Jabalpur."""
    return JABALPUR_GHATS


@router.post("/detect")
def preview_ai_detection(
    image: UploadFile = File(...),
    description: str = Form(default=""),
):
    """Run AI visible-waste detection on an uploaded river photo without saving a report."""
    saved_path, image_url = _save_upload(image)
    result = detector.analyze_image(saved_path, description=description)
    return {
        "image_url": image_url,
        "detected_objects": result.detected_objects,
        "primary_category": result.primary_category,
        "confidence": result.confidence,
        "waste_count": result.waste_count,
        "severity_score": result.severity_score,
        "model_version": result.model_version,
        "is_simulated": result.is_simulated,
        "disclaimer": result.disclaimer,
    }


@router.post("/reports", response_model=PollutionReportResponse, status_code=status.HTTP_201_CREATED)
def create_pollution_report(
    location_name: str = Form(..., min_length=2, max_length=160),
    description: str = Form(..., min_length=5, max_length=2000),
    latitude: float = Form(...),
    longitude: float = Form(...),
    report_date: Optional[str] = Form(default=None),
    image: Optional[UploadFile] = File(default=None),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Submit a river pollution report, run AI waste detection if an image is attached, and refresh hotspots."""
    parsed_date = datetime.now(timezone.utc)
    if report_date:
        try:
            parsed_date = datetime.fromisoformat(report_date.replace("Z", "+00:00"))
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Invalid report_date ISO format") from exc

    image_url = None
    saved_path = None
    if image is not None and image.filename:
        saved_path, image_url = _save_upload(image)

    report = PollutionReport(
        location_name=location_name.strip(),
        description=description.strip(),
        latitude=latitude,
        longitude=longitude,
        image_url=image_url,
        report_date=parsed_date,
        status="pending",
        severity_score=4.5,
        user_id=current_user.id if current_user else None,
    )
    db.add(report)
    db.flush()

    if saved_path is not None:
        detection = detector.analyze_image(saved_path, description=description)
        report.severity_score = detection.severity_score
        ai_row = AIResult(
            report_id=report.id,
            detected_objects=detection.detected_objects,
            primary_category=detection.primary_category,
            confidence=detection.confidence,
            waste_count=detection.waste_count,
            model_version=detection.model_version,
            is_simulated=detection.is_simulated,
            disclaimer=detection.disclaimer,
        )
    else:
        ai_row = AIResult(
            report_id=report.id,
            detected_objects=[],
            primary_category="no_image_attached",
            confidence=0.0,
            waste_count=0,
            model_version="none",
            is_simulated=True,
            disclaimer=VISUAL_DETECTION_DISCLAIMER,
        )

    db.add(ai_row)
    db.commit()
    db.refresh(report)

    refresh_hotspots_and_recommendations(db)
    log_activity(
        db,
        action="report_created",
        entity_type="pollution_report",
        entity_id=report.id,
        user_id=current_user.id if current_user else None,
        details=(
            f"Report #{report.id} at {report.location_name} "
            f"(lat={report.latitude}, lng={report.longitude}, "
            f"category={ai_row.primary_category}, conf={round(ai_row.confidence * 100)}%, "
            f"severity={report.severity_score}/10) | Desc: {report.description}"
        ),
    )

    return (
        db.query(PollutionReport)
        .options(joinedload(PollutionReport.ai_result))
        .filter(PollutionReport.id == report.id)
        .first()
    )


@router.get("/reports", response_model=list[PollutionReportResponse])
def list_pollution_reports(
    location: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """List pollution reports with optional location, status, and date-range filters."""
    query = db.query(PollutionReport).options(joinedload(PollutionReport.ai_result))

    if location:
        query = query.filter(PollutionReport.location_name.ilike(f"%{location.strip()}%"))
    if status_filter:
        query = query.filter(PollutionReport.status == status_filter.strip().lower())
    if start_date:
        try:
            dt_start = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
            query = query.filter(PollutionReport.report_date >= dt_start)
        except ValueError:
            pass
    if end_date:
        try:
            dt_end = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
            query = query.filter(PollutionReport.report_date <= dt_end)
        except ValueError:
            pass

    return query.order_by(PollutionReport.report_date.desc()).all()


@router.get("/reports/{report_id}", response_model=PollutionReportResponse)
def get_pollution_report(report_id: int, db: Session = Depends(get_db)):
    """Fetch a single pollution report and its AI detection breakdown."""
    report = (
        db.query(PollutionReport)
        .options(joinedload(PollutionReport.ai_result))
        .filter(PollutionReport.id == report_id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Pollution report not found")
    return report


@router.patch("/reports/{report_id}/status", response_model=PollutionReportResponse)
def update_report_status(
    report_id: int,
    payload: ReportStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("authority", "admin")),
):
    """Verify, resolve, or dismiss a pollution report (authority/admin only)."""
    report = db.query(PollutionReport).filter(PollutionReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Pollution report not found")

    old_status = report.status
    report.status = payload.status
    db.commit()

    refresh_hotspots_and_recommendations(db)
    log_activity(
        db,
        action="report_status_updated",
        entity_type="pollution_report",
        entity_id=report.id,
        user_id=current_user.id,
        details=f"Status changed {old_status} -> {payload.status}",
    )

    return (
        db.query(PollutionReport)
        .options(joinedload(PollutionReport.ai_result))
        .filter(PollutionReport.id == report_id)
        .first()
    )


@router.get("/reports/{report_id}/predict-location")
def predict_waste_current_location(
    report_id: int,
    flow_speed_mps: float = Query(default=0.85, ge=0.1, le=5.0),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("authority", "admin")),
):
    """Predict the current downstream location of reported waste based on assumed river speed & elapsed time."""
    report = db.query(PollutionReport).filter(PollutionReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Pollution report not found")

    if report.status == "resolved":
        raise HTTPException(
            status_code=400,
            detail="Location prediction is disabled because this waste report is already marked resolved.",
        )

    prediction = drift_predictor.predict_location(
        latitude=report.latitude,
        longitude=report.longitude,
        report_date=report.report_date,
        flow_speed_mps=flow_speed_mps,
        ghats=JABALPUR_GHATS,
    )

    log_activity(
        db,
        action="waste_drift_predicted",
        entity_type="pollution_report",
        entity_id=report.id,
        user_id=current_user.id,
        details=(
            f"Predicted drift for Report #{report.id} at {flow_speed_mps} m/s: "
            f"({prediction.predicted_latitude}, {prediction.predicted_longitude}) "
            f"after {prediction.elapsed_hours}h ({prediction.distance_km} km)"
        ),
    )

    return {
        "report_id": report.id,
        "location_name": report.location_name,
        "status": report.status,
        "report_date": report.report_date,
        "original_latitude": prediction.original_latitude,
        "original_longitude": prediction.original_longitude,
        "predicted_latitude": prediction.predicted_latitude,
        "predicted_longitude": prediction.predicted_longitude,
        "flow_speed_mps": prediction.flow_speed_mps,
        "flow_speed_kmh": round(prediction.flow_speed_mps * 3.6, 2),
        "elapsed_hours": prediction.elapsed_hours,
        "distance_meters": prediction.distance_meters,
        "distance_km": prediction.distance_km,
        "bearing_deg": prediction.bearing_deg,
        "nearest_ghat": prediction.nearest_ghat,
        "is_simulated": True,
        "disclaimer": prediction.disclaimer,
    }
