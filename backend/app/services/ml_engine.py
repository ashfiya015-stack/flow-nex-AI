import json
import math
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Tuple


def linear_regression_forecast(values: List[float], steps_ahead: int) -> Tuple[float, float]:
    """
    Fits an ordinary least-squares linear regression over historical observations
    and returns (predicted_value, slope_per_step).
    """
    n = len(values)
    if n == 0:
        return 50.0, 0.0
    if n == 1:
        return values[0], 0.0

    xs = list(range(n))
    mean_x = sum(xs) / n
    mean_y = sum(values) / n
    num = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, values))
    den = sum((x - mean_x) ** 2 for x in xs)
    slope = num / den if den > 0 else 0.0
    # Bound slope so short noisy bursts don't produce unrealistic jumps
    slope = max(-3.5, min(3.5, slope))
    intercept = mean_y - slope * mean_x
    pred = intercept + slope * (n - 1 + steps_ahead)
    return pred, slope


def ewma(values: List[float], alpha: float = 0.35) -> float:
    """Exponentially weighted moving average for smoothing recent traffic telemetry."""
    if not values:
        return 0.0
    smoothed = values[0]
    for v in values[1:]:
        smoothed = alpha * v + (1.0 - alpha) * smoothed
    return smoothed


def zscore_anomaly(values: List[float], current_val: float) -> Tuple[float, str]:
    """Computes z-score of current value against observation history for phantom-jam risk."""
    if len(values) < 2:
        return 0.0, "Normal"
    mean = sum(values) / len(values)
    var = sum((v - mean) ** 2 for v in values) / len(values)
    std = math.sqrt(var) if var > 0 else 1.0
    z = (current_val - mean) / max(std, 1.0)
    if z >= 1.5 or current_val >= 80:
        return round(z, 2), "High Phantom-Jam Risk"
    if z >= 0.7 or current_val >= 60:
        return round(z, 2), "Elevated"
    return round(z, 2), "Normal"


def log_prediction_record(
    conn: Any,
    endpoint_type: str,
    request_payload: Dict[str, Any],
    response_payload: Dict[str, Any],
    started_at: float,
    status_code: int = 200,
    is_success: bool = True,
    error_message: str = None,
) -> None:
    """Persists AI/ML or routing inference metadata to SQLite prediction_records table."""
    latency_ms = round((time.perf_counter() - started_at) * 1000.0, 2)
    now = datetime.now(timezone.utc).isoformat()
    try:
        conn.execute(
            """
            INSERT INTO prediction_records (
                endpoint_type, request_payload_json, response_payload_json,
                status_code, latency_ms, is_success, error_message, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                endpoint_type,
                json.dumps(request_payload),
                json.dumps(response_payload),
                status_code,
                latency_ms,
                1 if is_success else 0,
                error_message,
                now,
            ),
        )
        conn.commit()
    except Exception:
        # Never block main response if audit insert fails
        pass
