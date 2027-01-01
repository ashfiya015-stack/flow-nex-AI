from typing import Any, Dict, List

from fastapi import APIRouter

from app.database.connection import get_db

router = APIRouter(tags=["alerts"])


@router.get("/alerts")
def get_alerts() -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM alerts ORDER BY created_at DESC").fetchall()
    return [
        {
            "id": r["id"],
            "roadId": r["road_id"],
            "junctionId": r["junction_id"],
            "title": r["title"],
            "type": r["alert_type"],
            "severity": r["severity"],
            "status": r["status"],
            "message": r["message"],
            "recommendedAction": r["recommended_action"],
            "createdAt": str(r["created_at"]),
        }
        for r in rows
    ]
