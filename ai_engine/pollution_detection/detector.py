"""Module 1: AI Visible River Waste Detection.

Uses Ultralytics YOLO when installed and configured with weights, and falls back
to a deterministic Pillow/NumPy visual heuristic analyzer for offline or demo runs.
Important: Visual image analysis detects visible surface waste only and cannot
assess chemical contamination or drinking-water safety.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

VISUAL_DETECTION_DISCLAIMER = (
    "Visual AI detects visible floating waste and surface debris only. "
    "It cannot detect dissolved chemicals, heavy metals, pathogens, or declare water safe to drink."
)

# Map common COCO object IDs (if generic yolov8n.pt is used) to waste-relevant labels
COCO_WASTE_MAP = {
    39: "plastic_bottle",
    41: "plastic_cup",
    24: "discarded_bag",
    26: "discarded_bag",
    79: "floating_debris",
}


@dataclass
class DetectionOutput:
    detected_objects: list[dict[str, Any]]
    primary_category: str
    confidence: float
    waste_count: int
    severity_score: float
    model_version: str
    is_simulated: bool
    disclaimer: str = VISUAL_DETECTION_DISCLAIMER


class PollutionDetector:
    """Detect visible floating waste in uploaded river photographs."""

    def __init__(self, model_path: str = "yolov8n.pt") -> None:
        self.model_path = model_path
        self._yolo_model = None
        self._yolo_attempted = False

    def _try_load_yolo(self):
        if self._yolo_attempted:
            return self._yolo_model
        self._yolo_attempted = True
        try:
            from ultralytics import YOLO  # type: ignore

            if Path(self.model_path).exists():
                self._yolo_model = YOLO(self.model_path)
        except Exception:
            self._yolo_model = None
        return self._yolo_model

    def analyze_image(self, image_path: str | Path, description: str = "") -> DetectionOutput:
        """Run object detection on an image file and return structured results."""
        path = Path(image_path)
        model = self._try_load_yolo()

        if model is not None and path.exists():
            return self._run_yolo(model, path)
        return self._run_visual_heuristic(path, description=description)

    def _run_yolo(self, model: Any, image_path: Path) -> DetectionOutput:
        results = model.predict(str(image_path), conf=0.25, verbose=False)
        detections: list[dict[str, Any]] = []

        for result in results:
            names = getattr(result, "names", {})
            boxes = getattr(result, "boxes", None)
            if boxes is None:
                continue
            for box in boxes:
                cls_id = int(box.cls[0])
                conf = float(box.conf[0])
                raw_label = names.get(cls_id, f"class_{cls_id}")
                mapped_label = COCO_WASTE_MAP.get(cls_id, raw_label)
                x1, y1, x2, y2 = [round(float(v), 1) for v in box.xyxy[0].tolist()]
                detections.append(
                    {
                        "label": mapped_label,
                        "confidence": round(conf, 3),
                        "bbox": [x1, y1, x2, y2],
                    }
                )

        if not detections:
            return DetectionOutput(
                detected_objects=[],
                primary_category="no_visible_waste_detected",
                confidence=0.42,
                waste_count=0,
                severity_score=1.5,
                model_version=f"ultralytics-yolo ({Path(self.model_path).name})",
                is_simulated=False,
            )

        top = max(detections, key=lambda d: d["confidence"])
        severity = min(10.0, round(2.5 + len(detections) * 1.4 + top["confidence"] * 2.0, 2))
        return DetectionOutput(
            detected_objects=detections,
            primary_category=top["label"],
            confidence=top["confidence"],
            waste_count=len(detections),
            severity_score=severity,
            model_version=f"ultralytics-yolo ({Path(self.model_path).name})",
            is_simulated=False,
        )

    def _run_visual_heuristic(self, image_path: Path, description: str = "") -> DetectionOutput:
        """Analyze image color/brightness/saturation grid patches when YOLO weights are absent."""
        with Image.open(image_path) as img:
            rgb = img.convert("RGB")
            width, height = rgb.size
            resized = rgb.resize((320, 240))
            arr = np.asarray(resized, dtype=np.float32) / 255.0

        c_max = arr.max(axis=2)
        c_min = arr.min(axis=2)
        delta = c_max - c_min
        saturation = np.where(c_max > 1e-5, delta / (c_max + 1e-5), 0.0)
        brightness = c_max

        detections: list[dict[str, Any]] = []
        cell_h, cell_w = 60, 80
        scale_x, scale_y = width / 320.0, height / 240.0

        for row in range(4):
            for col in range(4):
                y0, y1 = row * cell_h, (row + 1) * cell_h
                x0, x1 = col * cell_w, (col + 1) * cell_w
                sat_patch = float(saturation[y0:y1, x0:x1].mean())
                val_patch = float(brightness[y0:y1, x0:x1].mean())
                red_dom = float((arr[y0:y1, x0:x1, 0] - arr[y0:y1, x0:x1, 2]).mean())

                label = None
                conf = 0.0
                if sat_patch > 0.36 and val_patch > 0.35:
                    label = "plastic_bottle" if red_dom > 0.05 else "plastic_bag"
                    conf = min(0.92, 0.58 + sat_patch * 0.65)
                elif val_patch > 0.80 and sat_patch < 0.16:
                    label = "foam_scum"
                    conf = min(0.89, 0.55 + (val_patch - 0.7) * 1.1)
                elif val_patch < 0.24 and sat_patch < 0.25 and (row >= 1):
                    label = "floating_debris"
                    conf = min(0.84, 0.52 + (0.3 - val_patch) * 0.9)

                if label:
                    detections.append(
                        {
                            "label": label,
                            "confidence": round(conf, 3),
                            "bbox": [
                                round(x0 * scale_x, 1),
                                round(y0 * scale_y, 1),
                                round(x1 * scale_x, 1),
                                round(y1 * scale_y, 1),
                            ],
                        }
                    )

        detections = sorted(detections, key=lambda d: d["confidence"], reverse=True)[:5]

        if not detections:
            desc_lower = description.lower()
            if any(k in desc_lower for k in ("plastic", "bottle", "bag", "garbage", "waste", "trash")):
                detections.append(
                    {
                        "label": "plastic_waste_suspected",
                        "confidence": 0.61,
                        "bbox": [round(width * 0.2, 1), round(height * 0.3, 1), round(width * 0.65, 1), round(height * 0.7, 1)],
                    }
                )
            elif any(k in desc_lower for k in ("foam", "scum", "oil", "sewage", "drain")):
                detections.append(
                    {
                        "label": "surface_foam_or_runoff",
                        "confidence": 0.64,
                        "bbox": [round(width * 0.15, 1), round(height * 0.35, 1), round(width * 0.75, 1), round(height * 0.75, 1)],
                    }
                )

        if not detections:
            return DetectionOutput(
                detected_objects=[],
                primary_category="low_visible_debris",
                confidence=0.48,
                waste_count=0,
                severity_score=2.0,
                model_version="cv-heuristic-fallback-v1 (demo)",
                is_simulated=True,
            )

        top = detections[0]
        severity = min(9.5, round(3.0 + len(detections) * 1.1 + top["confidence"] * 1.8, 2))
        return DetectionOutput(
            detected_objects=detections,
            primary_category=top["label"],
            confidence=top["confidence"],
            waste_count=len(detections),
            severity_score=severity,
            model_version="cv-heuristic-fallback-v1 (demo)",
            is_simulated=True,
        )
