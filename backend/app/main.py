import asyncio
import random
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.config import API_V1_PREFIX, APP_TITLE, APP_VERSION, CORS_ORIGINS, DB_PATH
from app.database.connection import get_db, get_traffic_status
from app.routes import alerts, junctions, predictions, routes, simulation, traffic

app = FastAPI(title=APP_TITLE, version=APP_VERSION)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(traffic.router, prefix=API_V1_PREFIX)
app.include_router(junctions.router, prefix=API_V1_PREFIX)
app.include_router(predictions.router, prefix=API_V1_PREFIX)
app.include_router(alerts.router, prefix=API_V1_PREFIX)
app.include_router(routes.router, prefix=API_V1_PREFIX)
app.include_router(simulation.router, prefix=API_V1_PREFIX)


@app.get("/")
def root() -> Dict[str, Any]:
    return {
        "name": APP_TITLE,
        "version": APP_VERSION,
        "status": "ok",
        "docs": "/docs",
        "health": "/health",
        "apiPrefix": API_V1_PREFIX,
        "wsEndpoint": "/ws/traffic",
    }


@app.get("/health")
def health() -> Dict[str, Any]:
    db_ok = False
    road_count = 0
    junction_count = 0
    try:
        with get_db() as conn:
            road_count = conn.execute("SELECT COUNT(*) FROM roads").fetchone()[0]
            junction_count = conn.execute("SELECT COUNT(*) FROM junctions").fetchone()[0]
            db_ok = True
    except Exception:
        db_ok = False

    return {
        "status": "healthy" if db_ok else "degraded",
        "database": {
            "connected": db_ok,
            "path": str(DB_PATH),
            "roads": road_count,
            "junctions": junction_count,
        },
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


def _build_ws_snapshot() -> Dict[str, Any]:
    with get_db() as conn:
        roads = conn.execute("SELECT * FROM roads").fetchall()
        vehicles = conn.execute("SELECT * FROM simulated_vehicles").fetchall()
        alerts_rows = conn.execute("SELECT * FROM alerts WHERE status = 'Active'").fetchall()

    road_updates = []
    for r in roads:
        jitter = random.uniform(-2.0, 2.0)
        score = max(12.0, min(97.0, float(r["congestion_score"]) + jitter))
        speed = max(8.0, float(r["speed_limit"]) * (1.0 - score / 115.0))
        road_updates.append(
            {
                "id": r["id"],
                "congestionScore": round(score, 1),
                "avgSpeed": round(speed, 1),
                "density": round(min(98.0, max(15.0, score + 3.0)), 1),
                "status": get_traffic_status(score),
            }
        )

    vehicle_updates = []
    for v in vehicles:
        step = max(0.005, float(v["speed_kmh"]) / 1800.0)
        prog = float(v["progress"]) + step
        if prog > 1.0:
            prog -= 1.0
        vehicle_updates.append(
            {
                "id": v["id"],
                "roadId": v["road_id"],
                "progress": round(prog, 4),
                "speed": round(float(v["speed_kmh"]), 1),
            }
        )

    return {
        "type": "traffic_snapshot",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "activeAlerts": len(alerts_rows),
        "roads": road_updates,
        "vehicles": vehicle_updates,
    }


@app.websocket("/ws/traffic")
async def traffic_websocket(websocket: WebSocket) -> None:
    await websocket.accept()
    try:
        while True:
            await websocket.send_json(_build_ws_snapshot())
            await asyncio.sleep(2.5)
    except WebSocketDisconnect:
        return
    except Exception:
        return
