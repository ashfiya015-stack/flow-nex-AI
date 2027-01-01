import time
from typing import Any, Dict, List

from fastapi import APIRouter

from app.database.connection import get_db
from app.services.ml_engine import (
    ewma,
    linear_regression_forecast,
    log_prediction_record,
    zscore_anomaly,
)

router = APIRouter(tags=["predictions"])


def _load_network_series(conn: Any) -> Dict[str, Any]:
    obs_agg = conn.execute(
        """
        SELECT observed_at,
               AVG(congestion_score) AS avg_cong,
               AVG(speed_kmh) AS avg_speed,
               SUM(vehicle_count) AS total_vol
        FROM traffic_observations
        GROUP BY observed_at
        ORDER BY observed_at ASC
        """
    ).fetchall()

    roads = conn.execute("SELECT * FROM roads ORDER BY congestion_score DESC").fetchall()
    events = conn.execute(
        "SELECT * FROM congestion_events WHERE status != 'Cleared' ORDER BY detected_at DESC"
    ).fetchall()
    junctions = {
        j["id"]: j["name"]
        for j in conn.execute("SELECT id, name FROM junctions").fetchall()
    }

    cong_series = [float(o["avg_cong"]) for o in obs_agg]
    speed_series = [float(o["avg_speed"]) for o in obs_agg]
    vol_series = [float(o["total_vol"]) for o in obs_agg]

    return {
        "cong_series": cong_series,
        "speed_series": speed_series,
        "vol_series": vol_series,
        "roads": roads,
        "events": events,
        "junctions": junctions,
    }


@router.get("/predictions")
def get_predictions() -> List[Dict[str, Any]]:
    started = time.perf_counter()
    with get_db() as conn:
        ctx = _load_network_series(conn)
        roads = ctx["roads"]
        count = len(roads) or 1
        cur_cong = sum(float(r["congestion_score"]) for r in roads) / count
        cur_speed = sum(float(r["current_speed"]) for r in roads) / count
        cur_vol = sum(int(r["vehicle_count"]) for r in roads)

        base_cong = ewma(ctx["cong_series"]) if ctx["cong_series"] else cur_cong
        _, cong_slope = linear_regression_forecast(ctx["cong_series"], 1)

        horizons = [
            (5, 1, 94, "Short-range linear trend + EWMA forecast"),
            (10, 2, 90, "Queue build-up projected at merge corridors"),
            (15, 3, 85, "Peak surge approaching primary intersections"),
            (30, 6, 79, "Adaptive signal offsets recommended to cap congestion"),
        ]

        result: List[Dict[str, Any]] = []
        for mins, steps, confidence, summary in horizons:
            reg_val, _ = linear_regression_forecast(ctx["cong_series"], steps)
            blended = 0.55 * reg_val + 0.45 * (base_cong + cong_slope * steps * 0.5)
            proj_cong = round(max(18.0, min(97.0, max(cur_cong, blended))), 1)
            ratio = proj_cong / max(cur_cong, 1.0)
            proj_speed = round(max(10.0, cur_speed / max(0.85, ratio)), 1)
            proj_vol = int(cur_vol * max(0.95, min(1.25, ratio)))
            risk = "Severe" if proj_cong >= 78 else "High" if proj_cong >= 62 else "Moderate"
            result.append(
                {
                    "horizon": f"+{mins} min",
                    "minutes": mins,
                    "predictedCongestion": proj_cong,
                    "predictedSpeed": proj_speed,
                    "predictedVolume": proj_vol,
                    "confidence": confidence,
                    "riskLevel": risk,
                    "summary": summary,
                }
            )

        log_prediction_record(
            conn,
            endpoint_type="ml_forecast_summary",
            request_payload={"horizons": [5, 10, 15, 30]},
            response_payload={"count": len(result), "topRisk": result[-1]["riskLevel"]},
            started_at=started,
        )
    return result


@router.get("/predictions/full")
def get_predictions_full() -> Dict[str, Any]:
    started = time.perf_counter()
    with get_db() as conn:
        ctx = _load_network_series(conn)
        roads = ctx["roads"]
        events = ctx["events"]
        junctions = ctx["junctions"]

        count = len(roads) or 1
        cur_cong = sum(float(r["congestion_score"]) for r in roads) / count
        cur_speed = sum(float(r["current_speed"]) for r in roads) / count
        cur_vol = sum(int(r["vehicle_count"]) for r in roads)

        base_cong = ewma(ctx["cong_series"]) if ctx["cong_series"] else cur_cong
        _, cong_slope = linear_regression_forecast(ctx["cong_series"], 1)
        drift_per_step = max(0.8, min(3.2, abs(cong_slope) + 1.4))

        horizon_specs = [
            ("5-Min", 5, 1, "EWMA + linear regression short-term projection"),
            ("10-Min", 10, 2, "Spillback building near critical merges"),
            ("15-Min", 15, 3, "Commuter & retail peak convergence"),
            ("30-Min", 30, 6, "Projected cascade if signal timings stay static"),
        ]

        horizons = []
        for label, mins, steps, note in horizon_specs:
            proj_cong = round(min(97.0, cur_cong + drift_per_step * steps * 0.75))
            ratio = proj_cong / max(cur_cong, 1.0)
            spd = round(max(10.0, cur_speed / max(1.0, ratio)), 1)
            gridlock = round(min(95.0, proj_cong * 0.88))
            surge = (
                "Critical"
                if proj_cong >= 78
                else "High"
                if proj_cong >= 68
                else "Elevated"
                if proj_cong >= 56
                else "Moderate"
            )
            delta_pct = round((ratio - 1.0) * 100.0, 1)
            horizons.append(
                {
                    "horizon": label,
                    "minutes": mins,
                    "networkCongestion": proj_cong,
                    "avgSpeed": spd,
                    "gridlockProbability": gridlock,
                    "surgeLevel": surge,
                    "delta": f"+{max(1.2, delta_pct)}%",
                    "note": note,
                }
            )

        timeline = []
        for idx, step in enumerate(["Now", "+5m", "+10m", "+15m", "+20m", "+25m", "+30m"]):
            proj = round(min(97.0, cur_cong + idx * drift_per_step * 0.75))
            opt = round(max(32.0, base_cong * (1.0 - idx * 0.025)))
            vol = int(cur_vol * (1.0 + idx * 0.028))
            timeline.append(
                {
                    "step": step,
                    "current": round(cur_cong),
                    "projected": proj,
                    "optimized": opt,
                    "volume": vol,
                }
            )

        # Per-road ML regression + z-score anomaly detection
        high_risk_roads = []
        for r in roads[:6]:
            r_obs = conn.execute(
                "SELECT congestion_score FROM traffic_observations WHERE road_id = ? ORDER BY observed_at ASC",
                (r["id"],),
            ).fetchall()
            r_vals = [float(x["congestion_score"]) for x in r_obs]
            cur = round(float(r["congestion_score"]))
            pred_3, r_slope = linear_regression_forecast(r_vals, 3)
            z_val, z_label = zscore_anomaly(r_vals, cur)
            f15 = min(98, max(cur + 2, round(0.5 * pred_3 + 0.5 * (cur + abs(r_slope) * 2))))
            f30 = min(99, max(f15 + 2, round(f15 + abs(r_slope) * 2.5 + 3)))
            high_risk_roads.append(
                {
                    "id": r["id"],
                    "road": r["name"],
                    "currentScore": cur,
                    "forecast15m": f15,
                    "forecast30m": f30,
                    "zScore": z_val,
                    "surgeIndicator": z_label if z_label != "Normal" else ("High Surge" if f30 >= 72 else "Moderate Load"),
                    "trigger": r["incident_type"] or r["activity_hotspot"] or "Peak corridor demand",
                }
            )

        propagation_chains = []
        road_by_src = {}
        for r in roads:
            road_by_src.setdefault(r["source_junction_id"], []).append(r)

        for ev in events[:3]:
            jid = ev["junction_id"]
            downstream = road_by_src.get(jid, [])[:3]
            hops = []
            for idx, dr in enumerate(downstream):
                hops.append(
                    {
                        "node": junctions.get(dr["target_junction_id"], dr["name"]),
                        "eta": f"+{(idx + 1) * 5} min",
                        "impact": f"+{10 + idx * 6}% queue load",
                    }
                )
            if not hops:
                hops = [
                    {"node": junctions.get(jid, ev["location"]), "eta": "+5 min", "impact": "+14% delay"},
                    {"node": "Downstream Ring Merge", "eta": "+12 min", "impact": "+18% queue"},
                ]
            propagation_chains.append(
                {
                    "id": ev["id"],
                    "origin": ev["title"],
                    "hops": hops,
                }
            )

        payload = {
            "horizons": horizons,
            "timeline": timeline,
            "highRiskRoads": high_risk_roads,
            "propagationChains": propagation_chains,
        }
        log_prediction_record(
            conn,
            endpoint_type="ml_forecast_full",
            request_payload={"observationsAnalyzed": len(ctx["cong_series"])},
            response_payload={"highRiskCount": len(high_risk_roads), "top30m": horizons[-1]["networkCongestion"]},
            started_at=started,
        )
    return payload
