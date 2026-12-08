# API Reference – RiverSentry AI

Base URL: `http://localhost:8000` (interactive Swagger docs at `/docs`)

| Endpoint | Method | Auth | Description |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Public | Health check |
| `/api/auth/register` | `POST` | Public | Register citizen or authority user |
| `/api/auth/login` | `POST` | Public | Authenticate & receive JWT |
| `/api/auth/me` | `GET` | Bearer | Current user profile |
| `/api/ghats` | `GET` | Public | Jabalpur Narmada ghat presets |
| `/api/detect` | `POST` | Public | Run AI visible-waste detection preview on image |
| `/api/reports` | `POST` | Optional | Submit pollution report + image + AI analysis |
| `/api/reports` | `GET` | Public | List reports (`location`, `status`, `start_date`, `end_date`) |
| `/api/reports/{id}/status` | `PATCH` | Authority/Admin | Update report status (`pending`/`verified`/`resolved`/`dismissed`) |
| `/api/hotspots` | `GET` | Public | Ranked pollution hotspots |
| `/api/water-quality` | `GET` | Public | List water-quality readings + anomaly flags |
| `/api/water-quality` | `POST` | Optional | Submit pH/DO/Turbidity reading & evaluate IsolationForest anomaly |
| `/api/analytics/overview` | `GET` | Public | Dashboard KPIs & hotspot summaries |
| `/api/recommendations` | `GET` | Public | AI hotspot mitigation recommendations |
| `/api/activity-logs` | `GET` | Authority/Admin | Platform audit logs |
| `/api/reports/export/pdf` | `GET` | Public | Download ReportLab PDF environmental report |
| `/api/assistant/query` | `POST` | Optional | Ask grounded Environmental AI Assistant |
