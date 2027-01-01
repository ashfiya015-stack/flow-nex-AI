from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException

from app.database.connection import get_db, parse_json_field

router = APIRouter(tags=["junctions"])


def serialize_junction(row: Any, connected_roads: List[str]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "code": row["code"],
        "zone": row["zone"],
        "coords": [float(row["latitude"]), float(row["longitude"])],
        "status": row["status"],
        "congestionScore": round(float(row["congestion_score"]), 1),
        "avgWaitSec": round(float(row["avg_wait_sec"]), 1),
        "inflowPerHr": int(row["inflow_per_hr"]),
        "outflowPerHr": int(row["outflow_per_hr"]),
        "queueLengthM": round(float(row["queue_length_m"]), 1),
        "bottleneckCause": row["bottleneck_cause"],
        "phantomJamRisk": row["phantom_jam_risk"],
        "signalCycleSec": int(row["signal_cycle_sec"]),
        "recommendedTiming": row["recommended_timing"],
        "connectedRoads": connected_roads,
        "phases": parse_json_field(row["phases_json"], []),
        "isSimulated": bool(row["is_simulated"]),
    }


@router.get("/junctions")
def get_junctions() -> List[Dict[str, Any]]:
    with get_db() as conn:
        junctions = conn.execute("SELECT * FROM junctions ORDER BY congestion_score DESC").fetchall()
        roads = conn.execute("SELECT id, source_junction_id, target_junction_id FROM roads").fetchall()

    road_map: Dict[str, List[str]] = {}
    for r in roads:
        road_map.setdefault(r["source_junction_id"], []).append(r["id"])
        road_map.setdefault(r["target_junction_id"], []).append(r["id"])

    return [serialize_junction(j, sorted(set(road_map.get(j["id"], [])))) for j in junctions]


@router.get("/junctions/{junction_id}")
def get_junction(junction_id: str) -> Dict[str, Any]:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM junctions WHERE id = ?", (junction_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail=f"Junction '{junction_id}' not found")
        roads = conn.execute(
            "SELECT id FROM roads WHERE source_junction_id = ? OR target_junction_id = ?",
            (junction_id, junction_id),
        ).fetchall()
    return serialize_junction(row, [r["id"] for r in roads])
