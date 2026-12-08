"""Integration tests for FastAPI endpoints using TestClient."""

from io import BytesIO
from fastapi.testclient import TestClient
from PIL import Image

from backend.main import app


def test_health_and_seeded_endpoints():
    with TestClient(app) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        overview = client.get("/api/analytics/overview")
        assert overview.status_code == 200
        assert overview.json()["total_reports"] >= 1

        water = client.get("/api/water-quality")
        assert water.status_code == 200
        assert water.json()["count"] >= 1
        assert "safe to drink" in water.json()["disclaimer"].lower()


def test_report_submission_and_pdf_export():
    with TestClient(app) as client:
        buf = BytesIO()
        Image.new("RGB", (160, 120), color=(20, 110, 160)).save(buf, format="PNG")
        buf.seek(0)

        resp = client.post(
            "/api/reports",
            data={
                "location_name": "Tilwara Ghat",
                "description": "Plastic waste near ghat stairs",
                "latitude": "23.1128",
                "longitude": "79.8825",
            },
            files={"image": ("test_river.png", buf, "image/png")},
        )
        assert resp.status_code == 201
        body = resp.json()
        assert body["location_name"] == "Tilwara Ghat"
        assert body["ai_result"] is not None

        pdf_resp = client.get("/api/reports/export/pdf")
        assert pdf_resp.status_code == 200
        assert pdf_resp.headers["content-type"] == "application/pdf"
        assert pdf_resp.content[:4] == b"%PDF"
