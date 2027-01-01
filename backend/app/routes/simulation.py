from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter
from pydantic import BaseModel

from app.database.connection import get_db

router = APIRouter(tags=["simulation"])


class SimulationControlRequest(BaseModel):
    scenario_id: Optional[str] = None
    status: Optional[str] = None
    speed_multiplier: Optional[float] = None
    reset: bool = False


@router.get("/simulation/state")
def get_simulation_state() -> Dict[str, Any]:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM simulation_state WHERE id = 1").fetchone()
    if not row:
        return {
            "id": 1,
            "scenarioId": "normal",
            "status": "paused",
            "speedMultiplier": 1.0,
            "tickCount": 0,
        }
    return {
        "id": int(row["id"]),
        "scenarioId": row["scenario_id"],
        "status": row["status"],
        "speedMultiplier": float(row["speed_multiplier"]),
        "tickCount": int(row["tick_count"]),
        "updatedAt": str(row["updated_at"]),
    }


@router.post("/simulation/control")
def control_simulation(payload: SimulationControlRequest) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        current = conn.execute("SELECT * FROM simulation_state WHERE id = 1").fetchone()
        scenario_id = payload.scenario_id if payload.scenario_id is not None else (current["scenario_id"] if current else "normal")
        status = payload.status if payload.status is not None else (current["status"] if current else "paused")
        speed_multiplier = payload.speed_multiplier if payload.speed_multiplier is not None else (float(current["speed_multiplier"]) if current else 1.0)
        tick_count = 0 if payload.reset else (int(current["tick_count"]) if current else 0)

        conn.execute(
            """
            UPDATE simulation_state
            SET scenario_id = ?, status = ?, speed_multiplier = ?, tick_count = ?, updated_at = ?
            WHERE id = 1
            """,
            (scenario_id, status, speed_multiplier, tick_count, now),
        )
        conn.commit()
    return get_simulation_state()


@router.post("/simulation/tick")
def advance_simulation_tick() -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        current = conn.execute("SELECT * FROM simulation_state WHERE id = 1").fetchone()
        tick = (int(current["tick_count"]) if current else 0) + 1
        conn.execute(
            "UPDATE simulation_state SET tick_count = ?, updated_at = ? WHERE id = 1",
            (tick, now),
        )
        conn.commit()
    return get_simulation_state()
