"""Module 2 & 4: Pollution Hotspot Scoring & Recommendation Synthesis."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from typing import Iterable, Mapping


@dataclass
class HotspotSummary:
    location_name: str
    latitude: float
    longitude: float
    report_count: int
    verified_count: int
    avg_severity: float
    hotspot_score: float
    risk_category: str


class HotspotScorer:
    """Compute hotspot scores from report frequency, verification, and severity."""

    @staticmethod
    def classify_risk(score: float) -> str:
        if score >= 24.0:
            return "critical"
        if score >= 14.0:
            return "high"
        if score >= 7.0:
            return "moderate"
        return "low"

    def compute_hotspots(self, reports: Iterable[Mapping]) -> list[HotspotSummary]:
        """Aggregate reports by location_name and compute ranked hotspot scores."""
        grouped: dict[str, list[Mapping]] = defaultdict(list)
        for rep in reports:
            if rep.get("status") == "dismissed":
                continue
            grouped[rep["location_name"]].append(rep)

        results: list[HotspotSummary] = []
        for location_name, items in grouped.items():
            report_count = len(items)
            verified_count = sum(1 for item in items if item.get("status") == "verified")
            avg_severity = sum(float(item.get("severity_score", 0.0)) for item in items) / report_count
            lat = sum(float(item["latitude"]) for item in items) / report_count
            lng = sum(float(item["longitude"]) for item in items) / report_count

            hotspot_score = round(report_count * 2.5 + verified_count * 2.0 + avg_severity * 1.5, 2)
            risk_category = self.classify_risk(hotspot_score)

            results.append(
                HotspotSummary(
                    location_name=location_name,
                    latitude=round(lat, 6),
                    longitude=round(lng, 6),
                    report_count=report_count,
                    verified_count=verified_count,
                    avg_severity=round(avg_severity, 2),
                    hotspot_score=hotspot_score,
                    risk_category=risk_category,
                )
            )

        return sorted(results, key=lambda h: h.hotspot_score, reverse=True)

    @staticmethod
    def build_recommendation(hotspot: HotspotSummary) -> dict:
        """Create grounded action recommendations for a hotspot."""
        if hotspot.risk_category in ("critical", "high"):
            priority = "urgent" if hotspot.risk_category == "critical" else "high"
            summary = (
                f"{hotspot.location_name} shows {hotspot.risk_category} visible pollution pressure "
                f"({hotspot.report_count} reports, avg severity {hotspot.avg_severity:.1f}/10)."
            )
            actions = [
                f"Deploy municipal floating-waste cleanup crew and floating boom at {hotspot.location_name}.",
                "Install segregated plastic & floral-offering collection bins along ghat access stairs.",
                "Conduct certified laboratory water sampling to check chemical/biological contamination.",
            ]
        else:
            priority = "medium" if hotspot.risk_category == "moderate" else "low"
            summary = (
                f"{hotspot.location_name} currently exhibits {hotspot.risk_category} report density "
                f"({hotspot.report_count} reports). Preventive monitoring recommended."
            )
            actions = [
                "Maintain routine citizen-reporting signage and weekend ghat volunteer sweeps.",
                "Monitor upstream storm-drain discharge during peak rainfall.",
            ]

        return {
            "location_name": hotspot.location_name,
            "category": "Hotspot Mitigation",
            "priority": priority,
            "summary": summary,
            "action_items": actions,
            "generated_by": "riversentry-hotspot-scorer-v1",
        }
