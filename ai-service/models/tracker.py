"""
People Tracker — ByteTrack tracking + virtual line crossing counter.
Tracks individuals across frames and counts entry/exit via configurable lines.
"""
import numpy as np
from typing import List, Dict, Tuple, Optional
from collections import defaultdict
import logging

logger = logging.getLogger(__name__)


class LineCounter:
    """Counts people crossing a virtual line using tracked positions."""

    def __init__(self, line_y: float = 0.5, direction: str = "horizontal"):
        """
        Args:
            line_y: Y position as fraction of frame height (0.0 = top, 1.0 = bottom)
            direction: "horizontal" for a horizontal line
        """
        self.line_y = line_y
        self.direction = direction
        self.entry_count = 0
        self.exit_count = 0
        self._prev_positions: Dict[int, float] = {}  # track_id → previous y

    def update(self, tracked_detections: List[Dict], frame_height: int) -> Tuple[int, int]:
        """
        Update counters based on tracked detections.
        Returns (new_entries, new_exits) since last call.
        """
        line_pixel = int(self.line_y * frame_height)
        new_entries = 0
        new_exits = 0
        current_ids = set()

        for det in tracked_detections:
            track_id = det.get("id", -1)
            if track_id < 0:
                continue

            current_ids.add(track_id)
            cy = det["center"][1]

            if track_id in self._prev_positions:
                prev_y = self._prev_positions[track_id]

                # Crossed from above to below → ENTRY
                if prev_y < line_pixel and cy >= line_pixel:
                    self.entry_count += 1
                    new_entries += 1
                # Crossed from below to above → EXIT
                elif prev_y > line_pixel and cy <= line_pixel:
                    self.exit_count += 1
                    new_exits += 1

            self._prev_positions[track_id] = cy

        # Clean up old tracks
        stale = set(self._prev_positions.keys()) - current_ids
        for tid in stale:
            del self._prev_positions[tid]

        return new_entries, new_exits

    def reset(self):
        self.entry_count = 0
        self.exit_count = 0
        self._prev_positions.clear()

    def draw_line(self, frame: np.ndarray) -> np.ndarray:
        """Draw the counting line on the frame."""
        import cv2
        h, w = frame.shape[:2]
        line_pixel = int(self.line_y * h)
        annotated = frame.copy()

        # Draw line
        cv2.line(annotated, (0, line_pixel), (w, line_pixel), (0, 200, 255), 2, cv2.LINE_AA)

        # Arrow indicators
        mid_x = w // 2
        cv2.putText(annotated, "ENTRY", (mid_x - 100, line_pixel - 10),
                     cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 100), 1)
        cv2.putText(annotated, "EXIT", (mid_x + 40, line_pixel + 20),
                     cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 100, 255), 1)

        # Counter overlay
        cv2.rectangle(annotated, (w - 180, 8), (w - 8, 65), (10, 15, 40), -1)
        cv2.putText(annotated, f"IN: {self.entry_count}", (w - 170, 30),
                     cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 255, 100), 2)
        cv2.putText(annotated, f"OUT: {self.exit_count}", (w - 170, 55),
                     cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 100, 255), 2)

        return annotated


class FlowAnalyzer:
    """Tracks flow rates over time for analysis and alerts."""

    def __init__(self, window_seconds: int = 60):
        self.window = window_seconds
        self._entries: List[float] = []  # timestamps of entries
        self._exits: List[float] = []

    def record_entry(self, timestamp: float):
        self._entries.append(timestamp)
        self._cleanup(timestamp)

    def record_exit(self, timestamp: float):
        self._exits.append(timestamp)
        self._cleanup(timestamp)

    def _cleanup(self, now: float):
        cutoff = now - self.window
        self._entries = [t for t in self._entries if t > cutoff]
        self._exits = [t for t in self._exits if t > cutoff]

    @property
    def entries_per_minute(self) -> float:
        return len(self._entries) * (60 / max(self.window, 1))

    @property
    def exits_per_minute(self) -> float:
        return len(self._exits) * (60 / max(self.window, 1))

    @property
    def net_flow_per_minute(self) -> float:
        return self.entries_per_minute - self.exits_per_minute
