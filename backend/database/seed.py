"""Idempotent startup seed data for Narmada River (Jabalpur) demonstration."""

from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from ai_engine.pollution_detection.detector import VISUAL_DETECTION_DISCLAIMER
from ai_engine.water_quality.analyzer import WaterQualityAnalyzer
from backend.models.entities import (
    AIResult,
    ActivityLog,
    PollutionReport,
    User,
    WaterReading,
)
from backend.services.auth_service import hash_password
from backend.services.hotspot_sync import refresh_hotspots_and_recommendations

JABALPUR_GHATS = [
    {"name": "Gwarighat", "latitude": 23.1095, "longitude": 79.9277, "zone": "Central Urban Ghat"},
    {"name": "Bhedaghat (Dhuandhar)", "latitude": 23.1286, "longitude": 79.8004, "zone": "Marble Rocks Tourism Zone"},
    {"name": "Tilwara Ghat", "latitude": 23.1128, "longitude": 79.8825, "zone": "Bridge & Ritual Ghat"},
    {"name": "Lamheta Ghat", "latitude": 23.1252, "longitude": 79.8471, "zone": "Agricultural & Semi-Urban Bank"},
    {"name": "Jilahari Ghat", "latitude": 23.1068, "longitude": 79.9395, "zone": "Urban Storm-Drain Confluence"},
    {"name": "Bargi Dam Reservoir", "latitude": 22.9424, "longitude": 79.9219, "zone": "Upstream Reference Station"},
]


def seed_database(db: Session) -> None:
    """Populate initial demo users, reports, water readings, hotspots, and logs if empty."""
    if db.query(User).first() is not None:
        return

    now = datetime.now(timezone.utc)

    admin = User(
        name="Dr. Ananya Verma (Admin)",
        email="admin@riversentry.in",
        password_hash=hash_password("riversentry2026"),
        role="admin",
    )
    authority = User(
        name="Jabalpur Municipal River Officer",
        email="authority@riversentry.in",
        password_hash=hash_password("riversentry2026"),
        role="authority",
    )
    citizen = User(
        name="Aarav Patel (Citizen Volunteer)",
        email="citizen@riversentry.in",
        password_hash=hash_password("riversentry2026"),
        role="citizen",
    )
    db.add_all([admin, authority, citizen])
    db.flush()

    sample_reports = [
        {
            "location_name": "Gwarighat",
            "latitude": 23.1095,
            "longitude": 79.9277,
            "description": "Accumulated plastic bottles, polythene bags, and floral packaging along the eastern steps after evening aarti.",
            "status": "verified",
            "severity_score": 8.4,
            "days_ago": 1,
            "user_id": citizen.id,
            "ai": {
                "primary_category": "plastic_bottle",
                "confidence": 0.91,
                "waste_count": 7,
                "objects": [
                    {"label": "plastic_bottle", "confidence": 0.91, "bbox": [48.0, 92.0, 140.0, 185.0]},
                    {"label": "plastic_bag", "confidence": 0.86, "bbox": [175.0, 110.0, 260.0, 210.0]},
                    {"label": "organic_waste", "confidence": 0.78, "bbox": [90.0, 145.0, 165.0, 225.0]},
                ],
            },
        },
        {
            "location_name": "Gwarighat",
            "latitude": 23.1099,
            "longitude": 79.9281,
            "description": "Floating food wrappers and single-use cups trapped near moored boats.",
            "status": "verified",
            "severity_score": 7.6,
            "days_ago": 3,
            "user_id": authority.id,
            "ai": {
                "primary_category": "plastic_cup",
                "confidence": 0.87,
                "waste_count": 5,
                "objects": [
                    {"label": "plastic_cup", "confidence": 0.87, "bbox": [65.0, 80.0, 130.0, 150.0]},
                    {"label": "plastic_bag", "confidence": 0.81, "bbox": [190.0, 125.0, 280.0, 200.0]},
                ],
            },
        },
        {
            "location_name": "Jilahari Ghat",
            "latitude": 23.1068,
            "longitude": 79.9395,
            "description": "Visible surface foam and trapped plastic debris near the stormwater drain confluence.",
            "status": "verified",
            "severity_score": 8.8,
            "days_ago": 2,
            "user_id": citizen.id,
            "ai": {
                "primary_category": "foam_scum",
                "confidence": 0.89,
                "waste_count": 6,
                "objects": [
                    {"label": "foam_scum", "confidence": 0.89, "bbox": [30.0, 100.0, 240.0, 195.0]},
                    {"label": "floating_debris", "confidence": 0.82, "bbox": [150.0, 60.0, 270.0, 140.0]},
                ],
            },
        },
        {
            "location_name": "Tilwara Ghat",
            "latitude": 23.1128,
            "longitude": 79.8825,
            "description": "Discarded plastic bags and beverage containers collected near bridge pillars.",
            "status": "pending",
            "severity_score": 6.4,
            "days_ago": 4,
            "user_id": citizen.id,
            "ai": {
                "primary_category": "plastic_bag",
                "confidence": 0.83,
                "waste_count": 4,
                "objects": [
                    {"label": "plastic_bag", "confidence": 0.83, "bbox": [85.0, 95.0, 180.0, 175.0]},
                ],
            },
        },
        {
            "location_name": "Bhedaghat (Dhuandhar)",
            "latitude": 23.1286,
            "longitude": 79.8004,
            "description": "Moderate tourist plastic litter spotted in eddy downstream of boating point.",
            "status": "resolved",
            "severity_score": 5.2,
            "days_ago": 6,
            "user_id": authority.id,
            "ai": {
                "primary_category": "plastic_bottle",
                "confidence": 0.79,
                "waste_count": 3,
                "objects": [
                    {"label": "plastic_bottle", "confidence": 0.79, "bbox": [110.0, 120.0, 185.0, 200.0]},
                ],
            },
        },
        {
            "location_name": "Lamheta Ghat",
            "latitude": 23.1252,
            "longitude": 79.8471,
            "description": "Minor organic agricultural debris and two plastic sacks along shallow bank.",
            "status": "pending",
            "severity_score": 4.1,
            "days_ago": 5,
            "user_id": citizen.id,
            "ai": {
                "primary_category": "floating_debris",
                "confidence": 0.74,
                "waste_count": 2,
                "objects": [
                    {"label": "floating_debris", "confidence": 0.74, "bbox": [60.0, 130.0, 155.0, 210.0]},
                ],
            },
        },
    ]

    for item in sample_reports:
        rep_date = now - timedelta(days=item["days_ago"])
        report = PollutionReport(
            location_name=item["location_name"],
            description=item["description"],
            latitude=item["latitude"],
            longitude=item["longitude"],
            image_url=None,
            report_date=rep_date,
            status=item["status"],
            severity_score=item["severity_score"],
            user_id=item["user_id"],
            created_at=rep_date,
        )
        db.add(report)
        db.flush()

        ai = item["ai"]
        db.add(
            AIResult(
                report_id=report.id,
                detected_objects=ai["objects"],
                primary_category=ai["primary_category"],
                confidence=ai["confidence"],
                waste_count=ai["waste_count"],
                model_version="yolov8-waste-demo-seed",
                is_simulated=True,
                disclaimer=VISUAL_DETECTION_DISCLAIMER,
                created_at=rep_date,
            )
        )

    analyzer = WaterQualityAnalyzer()
    raw_readings = [
        ("Bargi Dam Reservoir", 22.9424, 79.9219, 7.5, 7.9, 4.2, 22.0, 6),
        ("Bargi Dam Reservoir", 22.9424, 79.9219, 7.6, 7.7, 4.8, 22.4, 2),
        ("Bhedaghat (Dhuandhar)", 23.1286, 79.8004, 7.4, 7.3, 7.5, 23.1, 5),
        ("Bhedaghat (Dhuandhar)", 23.1286, 79.8004, 7.5, 7.1, 8.9, 23.5, 1),
        ("Lamheta Ghat", 23.1252, 79.8471, 7.3, 6.8, 11.2, 24.0, 4),
        ("Lamheta Ghat", 23.1252, 79.8471, 7.4, 6.5, 13.8, 24.3, 1),
        ("Tilwara Ghat", 23.1128, 79.8825, 7.2, 6.2, 16.4, 24.8, 4),
        ("Tilwara Ghat", 23.1128, 79.8825, 7.1, 5.9, 19.2, 25.1, 1),
        ("Gwarighat", 23.1095, 79.9277, 7.0, 5.4, 21.0, 25.4, 3),
        ("Gwarighat", 23.1095, 79.9277, 6.8, 4.3, 29.5, 26.0, 1),
        ("Jilahari Ghat", 23.1068, 79.9395, 8.1, 4.6, 31.0, 26.2, 3),
        ("Jilahari Ghat", 23.1068, 79.9395, 8.7, 3.8, 44.5, 26.8, 0),
    ]

    for station, lat, lng, ph, do_val, turb, temp, days_ago in raw_readings:
        eval_res = analyzer.evaluate_reading(ph=ph, dissolved_oxygen=do_val, turbidity=turb)
        db.add(
            WaterReading(
                station_name=station,
                latitude=lat,
                longitude=lng,
                ph=ph,
                dissolved_oxygen=do_val,
                turbidity=turb,
                temperature=temp,
                is_anomaly=eval_res.is_anomaly,
                anomaly_score=eval_res.anomaly_score,
                anomaly_reason="; ".join(eval_res.reasons) if eval_res.reasons else None,
                is_simulated=True,
                reading_date=now - timedelta(days=days_ago),
                recorded_by_id=authority.id,
            )
        )

    db.commit()
    refresh_hotspots_and_recommendations(db)

    db.add(
        ActivityLog(
            user_id=admin.id,
            action="system_seeded",
            entity_type="system",
            details="Initialized Narmada River (Jabalpur) demo dataset with simulated water readings.",
        )
    )
    db.commit()
