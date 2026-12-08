"""
Heatmap Generator — creates crowd density heatmaps from detection positions.
"""
import numpy as np
import cv2
from typing import List, Dict, Tuple
import logging

logger = logging.getLogger(__name__)


class HeatmapGenerator:
    """Generates crowd density heatmaps from detection positions."""

    def __init__(self, decay: float = 0.95, sigma: int = 40):
        """
        Args:
            decay: how fast old detections fade (0-1, higher = slower fade)
            sigma: Gaussian blur size for smoothing
        """
        self.decay = decay
        self.sigma = sigma
        self._accumulator: np.ndarray = None

    def update(self, detections: List[Dict], frame_shape: Tuple[int, int]) -> np.ndarray:
        """
        Update heatmap with new detection positions.

        Args:
            detections: list of dicts with 'center' key [x, y]
            frame_shape: (height, width) of the video frame

        Returns:
            Heatmap as (H, W) float array normalized 0–1
        """
        h, w = frame_shape[:2]

        if self._accumulator is None or self._accumulator.shape != (h, w):
            self._accumulator = np.zeros((h, w), dtype=np.float32)

        # Decay old values
        self._accumulator *= self.decay

        # Add new detections
        for det in detections:
            cx, cy = int(det["center"][0]), int(det["center"][1])
            if 0 <= cx < w and 0 <= cy < h:
                # Add a small Gaussian blob at detection center
                y_min = max(0, cy - 15)
                y_max = min(h, cy + 15)
                x_min = max(0, cx - 15)
                x_max = min(w, cx + 15)

                for y in range(y_min, y_max):
                    for x in range(x_min, x_max):
                        dist = ((x - cx) ** 2 + (y - cy) ** 2) / (15 * 15)
                        self._accumulator[y, x] += max(0, 1.0 - dist)

        # Smooth
        blurred = cv2.GaussianBlur(self._accumulator, (0, 0), self.sigma)

        # Normalize
        max_val = blurred.max()
        if max_val > 0:
            blurred = blurred / max_val

        return blurred

    def colorize(self, heatmap: np.ndarray) -> np.ndarray:
        """
        Convert heatmap to colored image (green → yellow → red).

        Args:
            heatmap: (H, W) float array 0–1

        Returns:
            (H, W, 3) BGR color image
        """
        heatmap_uint8 = (heatmap * 255).astype(np.uint8)
        colored = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
        return colored

    def overlay(self, frame: np.ndarray, heatmap: np.ndarray, alpha: float = 0.4) -> np.ndarray:
        """
        Overlay colored heatmap on the original frame.

        Args:
            frame: original BGR frame
            heatmap: (H, W) float array 0–1
            alpha: overlay transparency

        Returns:
            Blended frame with heatmap overlay
        """
        colored = self.colorize(heatmap)
        # Only overlay where there's significant heat
        mask = heatmap > 0.05
        blended = frame.copy()
        if np.any(mask):
            weighted = cv2.addWeighted(frame[mask], 1 - alpha, colored[mask], alpha, 0)
            if weighted is not None:
                blended[mask] = weighted.reshape(blended[mask].shape)
        return blended

    def reset(self):
        self._accumulator = None
