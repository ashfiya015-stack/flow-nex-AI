import json
import sqlite3
from contextlib import contextmanager
from typing import Any, Generator

from app.config import DB_PATH


@contextmanager
def get_db() -> Generator[sqlite3.Connection, None, None]:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
    finally:
        conn.close()


def parse_json_field(value: Any, fallback: Any = None) -> Any:
    if value is None:
        return fallback if fallback is not None else []
    if isinstance(value, (list, dict)):
        return value
    try:
        return json.loads(value)
    except (TypeError, json.JSONDecodeError):
        return fallback if fallback is not None else []


def get_traffic_status(score: float) -> str:
    if score >= 78:
        return "Severe"
    if score >= 58:
        return "Heavy"
    if score >= 35:
        return "Moderate"
    return "Smooth"
