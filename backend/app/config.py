import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = Path(os.getenv("FLONEX_DB_PATH", str(BASE_DIR / "flonex.db")))

API_V1_PREFIX = "/api/v1"
APP_TITLE = "FlowNex AI Backend API"
APP_VERSION = "1.0.0"

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173,https://flow-nex-ai.vercel.app",
    ).split(",")
    if origin.strip()
]
