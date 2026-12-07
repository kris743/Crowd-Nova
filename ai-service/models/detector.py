"""
YOLO11 Person Detector
Uses Ultralytics YOLO11 for real-time person detection.
Model weights auto-download on first run.
"""
import numpy as np
from typing import List, Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)

class YOLODetector:
    """Wrapper around Ultralytics YOLO11 for person detection."""

    def __init__(self, model_name: str = "yolo11n.pt", confidence: float = 0.35, iou: float = 0.45):
        self.model_name = model_name
        self.confidence = confidence
        self.iou = iou
        self.model = None
        self._loaded = False

    def load(self):
        """Load the YOLO model. Auto-downloads weights on first run."""
        if self._loaded:
            return
        try:
            from ultralytics import YOLO
            logger.info(f"Loading YOLO model: {self.model_name}")
            self.model = YOLO(self.model_name)
            self._loaded = True
            logger.info("YOLO model loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load YOLO model: {e}")
            raise

    def detect(self, frame: np.ndarray) -> List[Dict[str, Any]]:
        """
        Detect people in a single frame.

        Returns list of detections:
        [{ "bbox": [x1,y1,x2,y2], "confidence": 0.85, "class": "person" }, ...]
        """
        if not self._loaded:
            self.load()

        results = self.model(
            frame,
            conf=self.confidence,
            iou=self.iou,
            classes=[0],  # 0 = person in COCO
            verbose=False,
        )

        detections = []
        for r in results:
            if r.boxes is None:
                continue
            for box in r.boxes:
                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                conf = float(box.conf[0].cpu().numpy())
                detections.append({
                    "bbox": [float(x1), float(y1), float(x2), float(y2)],
                    "confidence": round(conf, 3),
                    "class": "person",
                    "center": [float((x1 + x2) / 2), float((y1 + y2) / 2)],
                })
        return detections

    def detect_and_track(self, frame: np.ndarray, persist: bool = True) -> List[Dict[str, Any]]:
        """
        Detect + track people using ByteTrack (built into ultralytics).

        Returns list of tracked detections:
        [{ "id": 1, "bbox": [...], "confidence": 0.85, "center": [x,y] }, ...]
        """
        if not self._loaded:
            self.load()

        try:
            results = self.model.track(
                frame,
                conf=self.confidence,
                iou=self.iou,
                classes=[0],
                persist=persist,
                tracker="bytetrack.yaml",
                verbose=False,
            )
        except Exception as e:
            logger.warning(f"Tracker exception, falling back to standard detect: {e}")
            return self.detect(frame)

        tracked = []
        for r in results:
            if r.boxes is None:
                continue
            for box in r.boxes:
                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                conf = float(box.conf[0].cpu().numpy())
                track_id = int(box.id[0].cpu().numpy()) if box.id is not None else -1
                tracked.append({
                    "id": track_id,
                    "bbox": [float(x1), float(y1), float(x2), float(y2)],
                    "confidence": round(conf, 3),
                    "class": "person",
                    "center": [float((x1 + x2) / 2), float((y1 + y2) / 2)],
                })

        if not tracked:
            raw_dets = self.detect(frame)
            if raw_dets:
                return raw_dets

        return tracked

    def draw_detections(self, frame: np.ndarray, detections: List[Dict], show_ids: bool = True) -> np.ndarray:
        """Draw bounding boxes and tracking IDs on the frame."""
        import cv2
        annotated = frame.copy()

        for det in detections:
            x1, y1, x2, y2 = [int(v) for v in det["bbox"]]
            conf = det["confidence"]
            track_id = det.get("id", -1)

            # Box color based on confidence
            color = (0, 255, 153) if conf > 0.6 else (0, 200, 255) if conf > 0.4 else (0, 150, 255)

            # Draw bounding box
            cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)

            # Label
            label_parts = []
            if show_ids and track_id >= 0:
                label_parts.append(f"ID:{track_id}")
            label_parts.append(f"{int(conf * 100)}%")
            label = " ".join(label_parts)

            # Label background
            (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
            cv2.rectangle(annotated, (x1, y1 - th - 8), (x1 + tw + 6, y1), color, -1)
            cv2.putText(annotated, label, (x1 + 3, y1 - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1)

        # Count overlay
        count = len(detections)
        overlay_text = f"People: {count}"
        cv2.rectangle(annotated, (8, 8), (200, 45), (10, 15, 40), -1)
        cv2.putText(annotated, overlay_text, (16, 34), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 153), 2)

        return annotated

    @property
    def is_loaded(self) -> bool:
        return self._loaded
