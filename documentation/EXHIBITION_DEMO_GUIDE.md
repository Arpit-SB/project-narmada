# Exhibition Live Demo Guide – RiverSentry AI

Follow this 5-minute walkthrough to demonstrate all five modules working together:

1. **Dashboard & Sign In (`/login` -> `/`):**
   - Sign in with `authority@riversentry.in` / `riversentry2026`.
   - Highlight the KPI summary cards, Ghat Hotspot Risk bar chart, and the Scientific Guardrail banner.
2. **Module 1 – AI Pollution Detection (`/detect`):**
   - Select **Gwarighat** or **Tilwara Ghat**, upload a river image with visible plastic waste, and submit.
   - Show the detected waste classes, confidence scores, bounding boxes, and saved report ID.
3. **Module 2 – Smart Narmada Map (`/map`):**
   - Open the interactive Leaflet OpenStreetMap view centered on Jabalpur.
   - Toggle Hotspot Density Rings and filter by ghat/status to inspect the newly plotted report.
4. **Module 3 – Water Quality Intelligence (`/water-quality`):**
   - Review the Chart.js trends for pH, Dissolved Oxygen, and Turbidity.
   - Log a high-turbidity or low-DO reading (marked as Simulated) and show Isolation Forest immediately flagging it as an anomaly.
5. **Module 5 – Environmental AI Assistant (`/assistant`):**
   - Click *"Explain the current pollution hotspots along Narmada in Jabalpur"* to receive a grounded summary citing live database counts.
6. **Module 4 – AI Report Generator (`/reports`):**
   - Click **Download Environmental PDF** to generate and open the multi-section ReportLab PDF dossier.
