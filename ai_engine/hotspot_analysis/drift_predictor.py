"""Hydrological Surface Waste Drift Predictor for Narmada River (Jabalpur)."""

from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Iterable, Mapping

EARTH_RADIUS_METERS = 6_371_000.0
# General downstream flow bearing of Narmada around Jabalpur (Bargi/Jilahari -> Gwarighat -> Tilwara -> Bhedaghat: WNW ~278 deg)
NARMADA_JABALPUR_BEARING_DEG = 278.0

DRIFT_DISCLAIMER = (
    "Simulated hydrological estimate assuming constant surface river velocity along the downstream "
    "Jabalpur Narmada channel. Actual debris movement varies with eddies, banks, dams, and wind."
)


@dataclass
class DriftPrediction:
    original_latitude: float
    original_longitude: float
    predicted_latitude: float
    predicted_longitude: float
    flow_speed_mps: float
    elapsed_hours: float
    distance_meters: float
    distance_km: float
    bearing_deg: float
    nearest_ghat: str
    disclaimer: str = DRIFT_DISCLAIMER


def _haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * EARTH_RADIUS_METERS * math.atan2(math.sqrt(a), math.sqrt(1 - a))


class RiverDriftPredictor:
    """Estimate current downstream coordinates of reported floating waste from river speed & elapsed time."""

    def __init__(self, bearing_deg: float = NARMADA_JABALPUR_BEARING_DEG) -> None:
        self.bearing_deg = bearing_deg

    def predict_location(
        self,
        latitude: float,
        longitude: float,
        report_date: datetime,
        flow_speed_mps: float = 0.85,
        ghats: Iterable[Mapping] | None = None,
        now: datetime | None = None,
    ) -> DriftPrediction:
        current_time = now or datetime.now(timezone.utc)
        if report_date.tzinfo is None:
            report_date = report_date.replace(tzinfo=timezone.utc)
        if current_time.tzinfo is None:
            current_time = current_time.replace(tzinfo=timezone.utc)

        elapsed_seconds = max(0.0, (current_time - report_date).total_seconds())
        elapsed_hours = round(elapsed_seconds / 3600.0, 2)
        distance_meters = round(flow_speed_mps * elapsed_seconds, 1)
        distance_km = round(distance_meters / 1000.0, 3)

        # Forward spherical projection along downstream bearing
        angular_dist = distance_meters / EARTH_RADIUS_METERS
        bearing_rad = math.radians(self.bearing_deg)
        lat1 = math.radians(latitude)
        lon1 = math.radians(longitude)

        lat2 = math.asin(
            math.sin(lat1) * math.cos(angular_dist)
            + math.cos(lat1) * math.sin(angular_dist) * math.cos(bearing_rad)
        )
        lon2 = lon1 + math.atan2(
            math.sin(bearing_rad) * math.sin(angular_dist) * math.cos(lat1),
            math.cos(angular_dist) - math.sin(lat1) * math.sin(lat2),
        )

        pred_lat = round(math.degrees(lat2), 6)
        pred_lon = round(math.degrees(lon2), 6)

        nearest_ghat = "Downstream Narmada Channel"
        if ghats:
            best_dist = float("inf")
            for g in ghats:
                dist = _haversine_meters(pred_lat, pred_lon, float(g["latitude"]), float(g["longitude"]))
                if dist < best_dist:
                    best_dist = dist
                    nearest_ghat = f"{g['name']} (~{round(dist / 1000.0, 2)} km away)"

        return DriftPrediction(
            original_latitude=latitude,
            original_longitude=longitude,
            predicted_latitude=pred_lat,
            predicted_longitude=pred_lon,
            flow_speed_mps=flow_speed_mps,
            elapsed_hours=elapsed_hours,
            distance_meters=distance_meters,
            distance_km=distance_km,
            bearing_deg=self.bearing_deg,
            nearest_ghat=nearest_ghat,
        )
