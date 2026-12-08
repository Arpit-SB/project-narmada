"""Unit tests for RiverSentry AI Engine modules."""

from datetime import datetime, timedelta, timezone
from pathlib import Path
from PIL import Image

from ai_engine.hotspot_analysis.drift_predictor import RiverDriftPredictor
from ai_engine.hotspot_analysis.scorer import HotspotScorer
from ai_engine.pollution_detection.detector import PollutionDetector
from ai_engine.water_quality.analyzer import WaterQualityAnalyzer


def test_water_quality_anomaly_detection():
    analyzer = WaterQualityAnalyzer()
    normal = analyzer.evaluate_reading(ph=7.4, dissolved_oxygen=7.2, turbidity=6.5)
    assert normal.is_anomaly is False

    anomalous = analyzer.evaluate_reading(ph=8.9, dissolved_oxygen=3.4, turbidity=48.0)
    assert anomalous.is_anomaly is True
    assert len(anomalous.reasons) >= 2


def test_hotspot_scorer_ranking():
    scorer = HotspotScorer()
    reports = [
        {"location_name": "Gwarighat", "latitude": 23.1095, "longitude": 79.9277, "status": "verified", "severity_score": 8.5},
        {"location_name": "Gwarighat", "latitude": 23.1098, "longitude": 79.9280, "status": "verified", "severity_score": 7.5},
        {"location_name": "Lamheta Ghat", "latitude": 23.1252, "longitude": 79.8471, "status": "pending", "severity_score": 4.0},
    ]
    hotspots = scorer.compute_hotspots(reports)
    assert len(hotspots) == 2
    assert hotspots[0].location_name == "Gwarighat"
    assert hotspots[0].hotspot_score > hotspots[1].hotspot_score


def test_pollution_detector_fallback(tmp_path: Path):
    img_path = tmp_path / "sample_river.png"
    img = Image.new("RGB", (320, 240), color=(30, 120, 180))
    # Draw a bright orange/red patch simulating a floating plastic bottle
    for x in range(100, 150):
        for y in range(80, 130):
            img.putpixel((x, y), (240, 70, 30))
    img.save(img_path)

    detector = PollutionDetector(model_path="nonexistent_weights.pt")
    result = detector.analyze_image(img_path, description="Plastic bottle spotted")
    assert result.waste_count >= 1
    assert 0.0 <= result.confidence <= 1.0
    assert "cannot detect dissolved chemicals" in result.disclaimer.lower()


def test_river_drift_predictor():
    predictor = RiverDriftPredictor()
    now = datetime.now(timezone.utc)
    two_hours_ago = now - timedelta(hours=2)
    res = predictor.predict_location(
        latitude=23.1095,
        longitude=79.9277,
        report_date=two_hours_ago,
        flow_speed_mps=1.0,
        now=now,
    )
    assert res.distance_meters == 7200.0
    assert res.elapsed_hours == 2.0
    assert res.predicted_longitude < 79.9277
    assert res.predicted_latitude > 23.1095
