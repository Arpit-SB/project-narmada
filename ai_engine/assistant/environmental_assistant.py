"""Module 5: Grounded Environmental AI Assistant.

Supports optional OpenAI-compatible chat completions and includes a grounded
domain-knowledge engine backed by live RiverSentry database context.
"""

from __future__ import annotations

from typing import Any

import httpx


ASSISTANT_DISCLAIMER = (
    "RiverSentry AI explanations are grounded in reported incidents and water-quality logs. "
    "Visual detections cannot confirm chemical safety, and this assistant never certifies water as safe to drink."
)


class EnvironmentalAssistant:
    """Answer environmental queries grounded in RiverSentry platform data."""

    def __init__(
        self,
        api_key: str = "",
        base_url: str = "https://api.openai.com/v1",
        model: str = "gpt-4o-mini",
    ) -> None:
        self.api_key = api_key.strip()
        self.base_url = base_url.rstrip("/")
        self.model = model

    async def answer_question(
        self,
        question: str,
        context: dict[str, Any],
    ) -> tuple[str, str]:
        """Return (answer_text, provider_name)."""
        if self.api_key:
            try:
                answer = await self._call_openai_compatible(question, context)
                return answer, f"openai-compatible ({self.model})"
            except Exception:
                pass

        return self._grounded_local_response(question, context), "riversentry-grounded-assistant-v1"

    async def _call_openai_compatible(self, question: str, context: dict[str, Any]) -> str:
        system_prompt = (
            "You are RiverSentry AI, the environmental intelligence assistant for Project Narmada (Jabalpur). "
            "Ground every answer strictly in the provided platform telemetry and reports. "
            "Never claim simulated readings are real lab results, never claim images prove chemical purity, "
            "and never declare river water safe to drink. Be concise, actionable, and scientific."
        )
        payload = {
            "model": self.model,
            "temperature": 0.3,
            "messages": [
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": f"Platform Context:\n{context}\n\nUser Question:\n{question}",
                },
            ],
        }
        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(f"{self.base_url}/chat/completions", json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()
            return data["choices"][0]["message"]["content"].strip()

    def _grounded_local_response(self, question: str, context: dict[str, Any]) -> str:
        q = question.lower()
        hotspots = context.get("hotspots", [])
        reports = context.get("recent_reports", [])
        readings = context.get("water_readings", [])
        anomalies = [r for r in readings if r.get("is_anomaly")]
        recommendations = context.get("recommendations", [])

        sections: list[str] = []

        matched_location = None
        for h in hotspots:
            if h["location_name"].lower().split()[0] in q:
                matched_location = h
                break

        if matched_location:
            loc = matched_location["location_name"]
            loc_reports = [r for r in reports if r["location_name"] == loc]
            loc_readings = [r for r in readings if r["station_name"] == loc]
            sections.append(
                f"**Location Briefing – {loc}:**\n"
                f"- Hotspot Risk: **{matched_location['risk_category'].upper()}** "
                f"(Score: {matched_location['hotspot_score']}, Reports: {matched_location['report_count']}, "
                f"Avg Severity: {matched_location['avg_severity']}/10)."
            )
            if loc_reports:
                latest = loc_reports[0]
                sections.append(
                    f"- Latest Incident (#{latest['id']}): {latest['description']} "
                    f"(Status: {latest['status']}, Primary AI Category: {latest.get('primary_category', 'N/A')})."
                )
            if loc_readings:
                w = loc_readings[0]
                sim_tag = "Simulated Demo" if w.get("is_simulated") else "Verified"
                sections.append(
                    f"- Latest Water Reading ({sim_tag}): pH {w['ph']}, DO {w['dissolved_oxygen']} mg/L, "
                    f"Turbidity {w['turbidity']} NTU (Anomaly: {'Yes' if w['is_anomaly'] else 'No'})."
                )

        if any(term in q for term in ("ph", "oxygen", "do", "turbidity", "indicator", "water", "quality", "anomaly")):
            sections.append(
                "**Water Quality Indicators Explained:**\n"
                "- **pH (Ideal river range 6.5–8.5):** Measures acidity/alkalinity; sudden shifts can stress aquatic life or signal industrial/sewage discharge.\n"
                "- **Dissolved Oxygen / DO (Healthy ≥ 5.0 mg/L):** Essential for fish and river ecology; low DO often indicates high organic load or sewage decomposition.\n"
                "- **Turbidity (Clear ≤ 10 NTU; Alert > 25 NTU):** Measures suspended particles/silt; spikes occur from urban storm runoff, erosion, or untreated drains."
            )
            if anomalies:
                top_anom = anomalies[0]
                sections.append(
                    f"- **Current Flagged Anomaly:** {top_anom['station_name']} "
                    f"(pH {top_anom['ph']}, DO {top_anom['dissolved_oxygen']} mg/L, Turbidity {top_anom['turbidity']} NTU) "
                    f"— {top_anom.get('anomaly_reason') or 'Statistical outlier'}."
                )

        if any(term in q for term in ("hotspot", "report", "summary", "plastic", "waste", "ghat", "pollution", "explain")) or not sections:
            if hotspots:
                top_list = ", ".join(
                    f"{h['location_name']} ({h['risk_category'].upper()}, {h['report_count']} reports)"
                    for h in hotspots[:3]
                )
                sections.append(f"**Top Narmada Pollution Hotspots (Jabalpur):** {top_list}.")
            if reports:
                sections.append(
                    f"**Recent Reports Tracked:** {len(reports)} recent reports analyzed; "
                    f"most frequent visual detections involve plastic waste, discarded bags, and surface debris."
                )

        if any(term in q for term in ("action", "recommend", "conserve", "conservation", "reduce", "clean", "authority", "prevent")) or not sections:
            if recommendations:
                rec = recommendations[0]
                bullets = "\n".join(f"  - {item}" for item in rec.get("action_items", [])[:3])
                sections.append(f"**Recommended Actions ({rec['location_name']}):**\n{bullets}")
            else:
                sections.append(
                    "**Recommended Conservation Measures:**\n"
                    "  - Place floating trash booms and segregated waste bins at high-footfall ghats (Gwarighat, Bhedaghat, Tilwara Ghat).\n"
                    "  - Intercept urban nallah/drain outfalls with silt & plastic traps before Narmada confluence.\n"
                    "  - Pair citizen image reporting with certified laboratory water testing before issuing public advisories."
                )

        sections.append(
            "_Note: Visual AI only identifies visible surface waste and cannot confirm chemical purity or drinking-water safety._"
        )
        return "\n\n".join(sections)
