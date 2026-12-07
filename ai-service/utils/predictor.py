"""
Crowd Prediction — simple time-series forecasting.
Uses exponential moving average + linear trend for 5/10/15 minute predictions.
Only uses LSTM/advanced models when sufficient training data is available.
"""
import numpy as np
from collections import deque
from typing import Dict, List, Optional
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)


class CrowdPredictor:
    """
    Predicts future crowd counts using historical data.

    Starts with simple exponential smoothing + linear trend.
    Clearly labels predictions as PREDICTED, never as actual counts.
    """

    def __init__(self, history_minutes: int = 15):
        self.history_minutes = history_minutes
        # Store (timestamp, count) pairs
        self._history: deque = deque(maxlen=history_minutes * 12)  # ~12 samples/min
        self._alpha = 0.3  # exponential smoothing factor

    def record(self, count: int, timestamp: float = None):
        """Record a crowd count observation."""
        if timestamp is None:
            timestamp = datetime.now().timestamp()
        self._history.append((timestamp, count))

    def predict(self, horizons: List[int] = None) -> Dict[int, Dict]:
        """
        Predict crowd counts for the specified horizons (minutes ahead).

        Returns:
            {
                5:  {"predicted_count": 55, "confidence": "low", "trend": "increasing"},
                10: {"predicted_count": 60, "confidence": "low", "trend": "increasing"},
                15: {"predicted_count": 65, "confidence": "low", "trend": "increasing"},
            }
        """
        if horizons is None:
            horizons = [5, 10, 15]

        if len(self._history) < 5:
            # Not enough data
            return {h: {"predicted_count": 0, "confidence": "insufficient_data", "trend": "unknown"} for h in horizons}

        # Extract recent counts
        counts = [c for _, c in self._history]
        timestamps = [t for t, _ in self._history]

        # Current smoothed value (exponential moving average)
        smoothed = counts[0]
        for c in counts[1:]:
            smoothed = self._alpha * c + (1 - self._alpha) * smoothed

        # Calculate trend (counts per second)
        if len(counts) >= 10:
            recent = counts[-10:]
            recent_times = timestamps[-10:]
            time_span = recent_times[-1] - recent_times[0]
            if time_span > 0:
                trend_per_sec = (recent[-1] - recent[0]) / time_span
            else:
                trend_per_sec = 0
        else:
            trend_per_sec = 0

        # Determine trend direction
        if trend_per_sec > 0.05:
            trend = "increasing"
        elif trend_per_sec < -0.05:
            trend = "decreasing"
        else:
            trend = "stable"

        # Confidence based on data amount
        data_span_min = (timestamps[-1] - timestamps[0]) / 60 if len(timestamps) > 1 else 0
        if data_span_min >= 10:
            confidence = "medium"
        elif data_span_min >= 5:
            confidence = "low"
        else:
            confidence = "very_low"

        # Predict
        predictions = {}
        for h in horizons:
            future_secs = h * 60
            predicted = max(0, int(smoothed + trend_per_sec * future_secs))
            predictions[h] = {
                "predicted_count": predicted,
                "confidence": confidence,
                "trend": trend,
                "label": f"PREDICTED ({h}min ahead)",
            }

        return predictions

    def get_trend_data(self) -> List[Dict]:
        """Get historical data points for charting."""
        return [
            {"time": t, "count": c}
            for t, c in self._history
        ]

    @property
    def has_enough_data(self) -> bool:
        return len(self._history) >= 10
