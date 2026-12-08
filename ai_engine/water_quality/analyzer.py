"""Module 3: Water Quality Intelligence & Anomaly Detection.

Uses Scikit-learn IsolationForest combined with river water-quality guidelines
for pH, Dissolved Oxygen (DO), and Turbidity.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable, Mapping

import numpy as np
from sklearn.ensemble import IsolationForest


WATER_QUALITY_DISCLAIMER = (
    "Water quality analytics highlight statistical anomalies and threshold deviations only. "
    "Simulated demo readings are marked explicitly. This system cannot declare water safe to drink."
)

BASELINE_HEALTHY_SAMPLES = np.array(
    [
        [7.4, 7.2, 6.0],
        [7.6, 7.5, 5.2],
        [7.2, 6.9, 8.1],
        [7.5, 7.8, 4.5],
        [7.8, 7.1, 7.4],
        [7.3, 6.8, 9.0],
        [7.7, 7.4, 5.8],
        [7.5, 7.0, 6.5],
    ],
    dtype=float,
)


@dataclass
class WaterAnalysisResult:
    is_anomaly: bool
    anomaly_score: float
    reasons: list[str]


class WaterQualityAnalyzer:
    """Analyze river water readings using threshold rules + Isolation Forest."""

    PH_MIN = 6.5
    PH_MAX = 8.5
    DO_MIN = 5.0  # mg/L
    TURBIDITY_MAX = 25.0  # NTU

    def evaluate_reading(
        self,
        ph: float,
        dissolved_oxygen: float,
        turbidity: float,
        historical_readings: Iterable[Mapping[str, float]] | None = None,
    ) -> WaterAnalysisResult:
        """Evaluate a single reading against ecological thresholds and IsolationForest."""
        reasons: list[str] = []

        if ph < self.PH_MIN:
            reasons.append(f"Acidic pH ({ph:.2f} < {self.PH_MIN})")
        elif ph > self.PH_MAX:
            reasons.append(f"Alkaline pH ({ph:.2f} > {self.PH_MAX})")

        if dissolved_oxygen < self.DO_MIN:
            reasons.append(f"Low Dissolved Oxygen ({dissolved_oxygen:.2f} mg/L < {self.DO_MIN})")

        if turbidity > self.TURBIDITY_MAX:
            reasons.append(f"Elevated Turbidity ({turbidity:.1f} NTU > {self.TURBIDITY_MAX})")

        samples = [BASELINE_HEALTHY_SAMPLES]
        if historical_readings:
            hist_rows = [
                [float(r["ph"]), float(r["dissolved_oxygen"]), float(r["turbidity"])]
                for r in historical_readings
            ]
            if hist_rows:
                samples.append(np.array(hist_rows, dtype=float))

        train_matrix = np.vstack(samples)
        model = IsolationForest(contamination=0.15, random_state=42, n_estimators=80)
        model.fit(train_matrix)

        point = np.array([[ph, dissolved_oxygen, turbidity]], dtype=float)
        pred = int(model.predict(point)[0])
        raw_score = float(-model.decision_function(point)[0])
        normalized_score = round(max(0.0, min(1.0, 0.5 + raw_score)), 3)

        if pred == -1 and not reasons:
            reasons.append("Multivariate IsolationForest outlier relative to river baseline")

        is_anomaly = bool(reasons) or (pred == -1)
        return WaterAnalysisResult(
            is_anomaly=is_anomaly,
            anomaly_score=normalized_score,
            reasons=reasons,
        )
