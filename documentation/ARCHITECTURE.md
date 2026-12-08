# System Architecture – Project Narmada (RiverSentry AI)

```
USER / AUTHORITY BROWSER
  └── React.js + Tailwind CSS + Leaflet + Chart.js
         │  (REST / Multipart / JWT)
         ▼
FASTAPI BACKEND (backend/main.py)
  ├── /api/auth/*          → JWT Auth & RBAC (citizen, authority, admin)
  ├── /api/reports/*       → Image Upload, AI Detection, Status Workflow
  ├── /api/hotspots/*      → Ranked Jabalpur Ghat Hotspots
  ├── /api/water-quality/* → pH / DO / Turbidity Logs + Anomaly Detection
  ├── /api/assistant/*     → Grounded Environmental AI Assistant
  └── /api/reports/export/pdf → ReportLab PDF Dossier Generator
         │
         ├──► AI ENGINE (ai_engine/)
         │      ├── pollution_detection/detector.py (Ultralytics YOLO + CV fallback)
         │      ├── water_quality/analyzer.py (Scikit-learn IsolationForest + thresholds)
         │      ├── hotspot_analysis/scorer.py (Frequency + Verification + Severity scoring)
         │      └── assistant/environmental_assistant.py (OpenAI-compatible / Local grounded)
         │
         └──► DATABASE (PostgreSQL in production / SQLite fallback)
                ├── users
                ├── pollution_reports
                ├── ai_results
                ├── water_readings
                ├── hotspots
                ├── recommendations
                └── activity_logs
```

## Scientific & AI Integrity Guardrails
1. **Visual Detection Scope:** YOLO/CV models detect visible surface waste only and cannot assess dissolved chemical pollutants or microbial safety.
2. **Simulated Data Transparency:** Demo/simulated water-quality readings are explicitly flagged via `is_simulated = true` in both database records and UI badges.
3. **No Potability Claims:** The system never certifies river water as safe to drink.
