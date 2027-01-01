from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Query

from app.database.connection import get_db, get_traffic_status, parse_json_field

router = APIRouter(tags=["traffic"])


def serialize_road(row: Any) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "code": row["code"],
        "zone": row["zone"],
        "status": row["traffic_status"] or get_traffic_status(row["congestion_score"]),
        "roadStatus": row["road_status"],
        "avgSpeed": round(float(row["current_speed"]), 1),
        "freeFlowSpeed": round(float(row["speed_limit"]), 1),
        "density": round(float(row["traffic_density"]), 1),
        "vehicleCount": int(row["vehicle_count"]),
        "capacity": int(row["capacity"]),
        "congestionScore": round(float(row["congestion_score"]), 1),
        "travelTimeMin": round(float(row["travel_time_min"]), 1),
        "incidentType": row["incident_type"] or "Normal Flow",
        "activityHotspot": row["activity_hotspot"] or "",
        "co2KgPerHr": round(float(row["co2_kg_per_hr"]), 1),
        "lengthKm": round(float(row["length_km"]), 2),
        "sourceJunctionId": row["source_junction_id"],
        "targetJunctionId": row["target_junction_id"],
        "coordinates": parse_json_field(row["coordinates_json"], []),
        "isSimulated": bool(row["is_simulated"]),
    }


def serialize_event(row: Any) -> Dict[str, Any]:
    detected_at = str(row["detected_at"])
    return {
        "id": row["id"],
        "type": row["event_type"],
        "severity": row["severity"],
        "title": row["title"],
        "location": row["location"],
        "coords": [float(row["latitude"]), float(row["longitude"])],
        "roadId": row["road_id"],
        "junctionId": row["junction_id"],
        "timeAgo": detected_at[:16].replace("T", " "),
        "rootCause": row["root_cause"],
        "impact": row["impact_summary"],
        "status": row["status"],
    }


def serialize_vehicle(row: Any) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "plate": row["plate"],
        "type": row["vehicle_type"],
        "roadId": row["road_id"],
        "progress": round(float(row["progress"]), 4),
        "speed": round(float(row["speed_kmh"]), 1),
        "heading": row["heading"],
        "coords": [float(row["latitude"]), float(row["longitude"])],
    }


@router.get("/traffic/roads")
def get_roads() -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM roads ORDER BY congestion_score DESC").fetchall()
        return [serialize_road(r) for r in rows]


@router.get("/traffic/events")
def get_events() -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM congestion_events ORDER BY detected_at DESC").fetchall()
        return [serialize_event(r) for r in rows]


@router.get("/traffic/vehicles")
def get_vehicles() -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM simulated_vehicles ORDER BY id").fetchall()
        return [serialize_vehicle(r) for r in rows]


@router.get("/dashboard/summary")
def get_dashboard_summary(range: str = Query(default="1H")) -> List[Dict[str, Any]]:
    multiplier = {"1H": 1.0, "6H": 4.6, "24H": 16.8, "7D": 112.0}.get(range.upper(), 1.0)
    with get_db() as conn:
        roads = conn.execute("SELECT * FROM roads").fetchall()
        junctions = conn.execute("SELECT * FROM junctions").fetchall()

    total_roads = len(roads)
    total_vehicles = int(sum(r["vehicle_count"] for r in roads) * multiplier)
    avg_speed = round(sum(r["current_speed"] for r in roads) / total_roads, 1) if total_roads else 0.0
    congested_roads = sum(1 for r in roads if r["congestion_score"] >= 58)
    severe_roads = sum(1 for r in roads if r["congestion_score"] >= 78)
    critical_junctions = sum(1 for j in junctions if j["status"] == "Critical")
    avg_congestion = round(sum(r["congestion_score"] for r in roads) / total_roads, 1) if total_roads else 0.0
    total_co2_t = round((sum(r["co2_kg_per_hr"] for r in roads) / 1000.0) * multiplier, 1)

    gridlock_label = "Critical" if avg_congestion >= 75 else "Elevated" if avg_congestion >= 50 else "Moderate"

    return [
        {
            "id": "vehicles",
            "title": "Total Vehicles",
            "value": f"{total_vehicles:,}",
            "numericValue": total_vehicles,
            "unit": "active" if range.upper() == "1H" else "tracked",
            "subtitle": f"Across {total_roads} monitored corridors (live DB)",
            "trend": "+4.2%",
            "trendDirection": "up",
            "comparison": f"window: {range.upper()}",
            "status": "info",
            "route": "/live-traffic",
        },
        {
            "id": "speed",
            "title": "Average Speed",
            "value": f"{avg_speed:.1f}",
            "numericValue": avg_speed,
            "unit": "km/h",
            "subtitle": "Network free-flow target: 50 km/h",
            "trend": "-2.4%",
            "trendDirection": "down",
            "comparison": "vs baseline",
            "status": "warning" if avg_speed < 36 else "success",
            "route": "/live-traffic",
        },
        {
            "id": "congested-roads",
            "title": "Congested Roads",
            "value": f"{congested_roads} / {total_roads}",
            "numericValue": congested_roads,
            "unit": "corridors",
            "subtitle": f"{severe_roads} severe bottlenecks detected",
            "trend": f"{congested_roads}",
            "trendDirection": "up" if congested_roads > 5 else "down",
            "comparison": "active right now",
            "status": "warning" if congested_roads > 4 else "success",
            "route": "/live-traffic",
        },
        {
            "id": "critical-junctions",
            "title": "Critical Junctions",
            "value": str(critical_junctions),
            "numericValue": critical_junctions,
            "unit": "nodes",
            "subtitle": f"Out of {len(junctions)} monitored intersections",
            "trend": "-8%",
            "trendDirection": "down",
            "comparison": "with adaptive offset",
            "status": "critical" if critical_junctions >= 3 else "warning",
            "route": "/junction-iq",
        },
        {
            "id": "gridlock-risk",
            "title": "Gridlock Risk",
            "value": f"{int(round(avg_congestion))}%",
            "numericValue": avg_congestion,
            "unit": gridlock_label,
            "subtitle": "Live SQLite corridor congestion index",
            "trend": "+3.1%",
            "trendDirection": "up",
            "comparison": "network average",
            "status": "critical" if avg_congestion >= 75 else "warning",
            "route": "/prediction",
        },
        {
            "id": "co2",
            "title": "Estimated CO2 Emissions",
            "value": f"{total_co2_t:.1f}",
            "numericValue": total_co2_t,
            "unit": "t/hr" if range.upper() == "1H" else "tonnes",
            "subtitle": "Calculated from corridor flow & idle load",
            "trend": "-4.8%",
            "trendDirection": "down",
            "comparison": "vs uncoordinated signals",
            "status": "success",
            "route": "/ecoflow",
        },
    ]


@router.get("/ecoflow/roads")
def get_ecoflow_roads() -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM roads ORDER BY co2_kg_per_hr DESC").fetchall()
        result = []
        for r in rows:
            co2 = float(r["co2_kg_per_hr"])
            cong = float(r["congestion_score"])
            fuel_l = round(co2 * 0.43, 1)
            idle_min = round(cong * 0.48, 1)
            potential = round(min(32.0, 8.0 + cong * 0.22), 1)
            result.append(
                {
                    "id": r["id"],
                    "road": r["name"],
                    "code": r["code"],
                    "zone": r["zone"],
                    "status": r["traffic_status"] or get_traffic_status(cong),
                    "co2KgHr": round(co2, 1),
                    "fuelLitersHr": fuel_l,
                    "avgIdleMin": idle_min,
                    "congestionScore": round(cong, 1),
                    "reductionPotentialPct": potential,
                }
            )
        return result


@router.get("/reports")
def get_reports(status: Optional[str] = Query(default=None)) -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT r.*, o.speed_kmh AS obs_speed, o.vehicle_count AS obs_vehicles,
                   o.congestion_score AS obs_congestion, o.observed_at
            FROM roads r
            LEFT JOIN (
                SELECT t1.*
                FROM traffic_observations t1
                INNER JOIN (
                    SELECT road_id, MAX(observed_at) AS max_ts
                    FROM traffic_observations
                    GROUP BY road_id
                ) t2 ON t1.road_id = t2.road_id AND t1.observed_at = t2.max_ts
            ) o ON r.id = o.road_id
            ORDER BY r.congestion_score DESC
            """
        ).fetchall()

    records: List[Dict[str, Any]] = []
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    for r in rows:
        road_status = r["traffic_status"] or get_traffic_status(r["congestion_score"])
        if status and status.lower() != "all" and road_status.lower() != status.lower():
            continue
        records.append(
            {
                "id": f"rpt-{r['id']}",
                "date": str(r["observed_at"])[:10] if r["observed_at"] else now_str,
                "corridor": r["name"],
                "code": r["code"],
                "zone": r["zone"],
                "avgSpeed": round(float(r["obs_speed"] if r["obs_speed"] is not None else r["current_speed"]), 1),
                "volume": int(r["obs_vehicles"] if r["obs_vehicles"] is not None else r["vehicle_count"]),
                "congestionScore": round(float(r["obs_congestion"] if r["obs_congestion"] is not None else r["congestion_score"]), 1),
                "co2KgHr": round(float(r["co2_kg_per_hr"]), 1),
                "status": road_status,
                "incident": r["incident_type"] or "None",
            }
        )
    return records


@router.get("/traffic/analytics")
def get_traffic_analytics() -> Dict[str, Any]:
    with get_db() as conn:
        obs_rows = conn.execute(
            """
            SELECT observed_at,
                   ROUND(AVG(speed_kmh), 1) AS avg_speed,
                   SUM(vehicle_count) AS total_volume,
                   ROUND(AVG(congestion_score), 1) AS avg_congestion
            FROM traffic_observations
            GROUP BY observed_at
            ORDER BY observed_at ASC
            """
        ).fetchall()
        road_rows = conn.execute("SELECT * FROM roads ORDER BY congestion_score DESC").fetchall()
        jnc_rows = conn.execute("SELECT * FROM junctions ORDER BY congestion_score DESC LIMIT 6").fetchall()

    volume_trends = []
    congestion_trends = []
    emissions_trend = []
    for idx, o in enumerate(obs_rows):
        label = str(o["observed_at"])[11:16] or f"T{idx + 1}"
        vol = int(o["total_volume"] or 0)
        cong = float(o["avg_congestion"] or 0.0)
        volume_trends.append(
            {
                "time": label,
                "volume": vol,
                "baseline": int(vol * 0.91),
            }
        )
        congestion_trends.append(
            {
                "time": label,
                "index": round(cong, 1),
                "phantomRisk": round(max(10.0, cong * 0.82), 1),
            }
        )
        co2_t = round((vol * 0.192 * (1.0 + cong / 140.0)) / 1000.0, 2)
        emissions_trend.append(
            {
                "time": label,
                "co2Tons": co2_t,
                "optimizedTons": round(co2_t * 0.82, 2),
            }
        )

    corridor_speeds = [
        {
            "corridor": r["code"],
            "current": round(float(r["current_speed"]), 1),
            "target": round(float(r["speed_limit"]), 1),
        }
        for r in road_rows[:8]
    ]

    junction_performance = [
        {
            "name": j["code"],
            "fullName": j["name"],
            "waitSec": round(float(j["avg_wait_sec"]), 1),
            "score": round(float(j["congestion_score"]), 1),
        }
        for j in jnc_rows
    ]

    return {
        "volumeTrends": volume_trends,
        "congestionTrends": congestion_trends,
        "corridorSpeeds": corridor_speeds,
        "junctionPerformance": junction_performance,
        "emissionsTrend": emissions_trend,
    }


@router.get("/traffic/bottlenecks")
def get_bottlenecks() -> List[Dict[str, Any]]:
    with get_db() as conn:
        roads = conn.execute(
            "SELECT * FROM roads WHERE activity_hotspot IS NOT NULL AND activity_hotspot != '' ORDER BY congestion_score DESC"
        ).fetchall()

    results: List[Dict[str, Any]] = []
    for r in roads:
        hotspot = str(r["activity_hotspot"])
        lower = hotspot.lower()
        if "d-mart" in lower:
            category = "D-Mart & Retail"
            peak = "17:30 – 21:00"
            fix = "Shift parking barrier 40m inward & enforce 15-min curbside delivery bay timing."
        elif "grocery" in lower or "market" in lower or "shop" in lower:
            category = "Grocery & Market"
            peak = "08:30 – 11:00 & 18:00 – 20:30"
            fix = "Designate 2-wheeler micro-parking bays every 120m along shopfronts."
        elif "mall" in lower:
            category = "Malls"
            peak = "18:30 – 22:00 (Fri–Sun)"
            fix = "Sync mall parking barrier release with nearest signal green wave."
        elif "school" in lower or "college" in lower or "campus" in lower:
            category = "Schools"
            peak = "07:45 – 08:45 & 15:00 – 16:00"
            fix = "Activate staggered drop-off lanes & 10-min bus priority phase."
        else:
            category = "Events"
            peak = "18:00 – 22:30"
            fix = "Enable RouteShield detours & geofenced pickup bays."

        cong = float(r["congestion_score"])
        severity = "Critical" if cong >= 85 else "Severe" if cong >= 75 else "Heavy" if cong >= 55 else "Moderate"
        results.append(
            {
                "id": f"bn-{r['id']}",
                "category": category,
                "venue": hotspot,
                "corridor": f"{r['code']} ({r['name']})",
                "peakWindow": peak,
                "severity": severity,
                "congestionImpact": f"+{int(round(cong * 0.42))}% lane slowdown",
                "avgDelayMin": max(5, int(round(float(r["travel_time_min"]) * 0.55))),
                "causeSummary": f"{r['incident_type'] or 'Peak localized demand'} pushing speed down to {round(float(r['current_speed']), 1)} km/h.",
                "suggestedFix": fix,
            }
        )
    return results


@router.get("/traffic/cameras")
def get_cameras() -> List[Dict[str, Any]]:
    with get_db() as conn:
        roads = conn.execute("SELECT * FROM roads ORDER BY congestion_score DESC LIMIT 8").fetchall()

    cameras: List[Dict[str, Any]] = []
    for idx, r in enumerate(roads):
        cong = float(r["congestion_score"])
        cam_status = "Maintenance" if idx == len(roads) - 1 else "High Load" if cong >= 75 else "Online"
        cameras.append(
            {
                "id": f"CAM-NX-0{idx + 1}",
                "location": r["activity_hotspot"] or r["name"],
                "corridor": r["code"],
                "status": cam_status,
                "vehicleCount": int(r["vehicle_count"]),
                "avgSpeed": round(float(r["current_speed"]), 1),
                "lastPing": "4m ago" if cam_status == "Maintenance" else f"{(idx % 3) + 1}s ago",
            }
        )
    return cameras
