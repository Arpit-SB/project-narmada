# Project Narmada – RiverSentry AI

An AI-powered environmental intelligence platform built to monitor Narmada River pollution around Jabalpur, detect visible floating waste in river photographs, map pollution hotspots, analyze water-quality readings, and generate actionable environmental reports.

## Core Modules

1. **Module 1 – AI Pollution Detection (`ai_engine/pollution_detection/`)**
   - Upload river photographs with ghat location, coordinates, and date.
   - Runs Ultralytics YOLO (when weights are present) with a deterministic Pillow/NumPy visual heuristic fallback, returning detected waste classes, bounding boxes, confidence scores, and severity ratings.
2. **Module 2 – Smart Pollution Map (`frontend/src/maps/`, `ai_engine/hotspot_analysis/`)**
   - Interactive Leaflet + OpenStreetMap view centered on Jabalpur's Narmada ghats (Gwarighat, Bhedaghat, Tilwara Ghat, Lamheta Ghat, Jilahari Ghat, Bargi Dam).
   - Displays individual pollution reports, density-weighted hotspot rings, and filters by location, status, and date.
3. **Module 3 – Water Quality Intelligence (`ai_engine/water_quality/`)**
   - Tracks pH, Dissolved Oxygen (mg/L), and Turbidity (NTU) with Chart.js visualizations.
   - Evaluates readings with ecological thresholds + Scikit-learn `IsolationForest` anomaly detection.
4. **Module 4 – AI Report Generator (`backend/services/pdf_generator.py`)**
   - Summarizes incidents, recurring hotspots, water-quality anomalies, and conservation actions into downloadable **ReportLab PDF** dossiers.
5. **Module 5 – Environmental AI Assistant (`ai_engine/assistant/`)**
   - Grounded Q&A assistant backed by live platform database records, supporting optional OpenAI-compatible LLM integration (`OPENAI_API_KEY`) or an offline grounded intelligence engine.

## Important Scientific & AI Guardrails

- **Visual AI limitations:** Image object detection identifies visible surface waste only and cannot determine chemical or microbiological contamination.
- **Simulated data transparency:** Demo water-quality readings are explicitly flagged (`is_simulated = true`) in the database and UI.
- **No potability claims:** RiverSentry AI never declares river water safe to drink; certified laboratory testing is required for potable water assessment.

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, Leaflet (`react-leaflet`), Chart.js (`react-chartjs-2`), Lucide Icons
- **Backend:** Python FastAPI, SQLAlchemy, PyJWT, ReportLab
- **AI / ML:** Ultralytics YOLO (optional weights) + Pillow/NumPy CV fallback, Scikit-learn (`IsolationForest`), Pandas, OpenAI-compatible API (optional)
- **Database:** PostgreSQL (with zero-config SQLite fallback for local demos)

## Quick Start

### Option A: Docker Compose (PostgreSQL + FastAPI + React)

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API & Swagger Docs: `http://localhost:8000/docs`

### Option B: Local Development

**1. Backend (FastAPI):**

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

**2. Frontend (React + Tailwind):**

```bash
cd frontend
npm install
npm run dev
```

### Demo Accounts (seeded on first startup)

| Role | Email | Password |
| :--- | :--- | :--- |
| Authority | `authority@riversentry.in` | `riversentry2026` |
| Admin | `admin@riversentry.in` | `riversentry2026` |
| Citizen | `citizen@riversentry.in` | `riversentry2026` |

## Project Structure

```
project-narmada/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── dashboard/
│   │   ├── maps/
│   │   └── services/
│   └── package.json
├── backend/
│   ├── main.py
│   ├── config.py
│   ├── routes/
│   ├── models/
│   ├── database/
│   ├── services/
│   └── requirements.txt
├── ai_engine/
│   ├── pollution_detection/
│   ├── water_quality/
│   ├── hotspot_analysis/
│   └── assistant/
├── datasets/
├── documentation/
├── tests/
├── docker-compose.yml
└── README.md
```

## Running Tests

```bash
pytest tests/ -v
```
