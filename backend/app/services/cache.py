import time
import sqlite3
import hashlib
import json
from pathlib import Path
from typing import Optional, Dict, Any

CACHE_DB_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "prediction_cache.sqlite3"

class PredictionCache:
    """
    SQLite-backed TTL response cache for de-identified feature payloads.
    Stores results keyed by SHA-256 hash of the normalized JSON payload.
    Default TTL: 86400 seconds (24 hours).
    Strictly No PHI: Only hashed numerical/categorical feature vectors.
    """
    def __init__(self, db_path: Path = CACHE_DB_PATH, default_ttl: int = 86400):
        self.db_path = db_path
        self.default_ttl = default_ttl
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _init_db(self):
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS response_cache (
                    payload_hash TEXT PRIMARY KEY,
                    response_json TEXT NOT NULL,
                    created_at REAL NOT NULL,
                    expires_at REAL NOT NULL
                )
            """)
            conn.commit()

    @staticmethod
    def compute_hash(payload: Dict[str, Any]) -> str:
        canonical_json = json.dumps(payload, sort_keys=True, separators=(",", ":"))
        return hashlib.sha256(canonical_json.encode("utf-8")).hexdigest()

    def get(self, payload: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        payload_hash = self.compute_hash(payload)
        now = time.time()
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT response_json, expires_at FROM response_cache WHERE payload_hash = ?",
                (payload_hash,)
            )
            row = cursor.fetchone()
            if row:
                response_json, expires_at = row
                if now < expires_at:
                    return json.loads(response_json)
                else:
                    # Expired, clean up
                    cursor.execute("DELETE FROM response_cache WHERE payload_hash = ?", (payload_hash,))
                    conn.commit()
        return None

    def set(self, payload: Dict[str, Any], response: Dict[str, Any], ttl: Optional[int] = None):
        payload_hash = self.compute_hash(payload)
        now = time.time()
        expires_at = now + (ttl if ttl is not None else self.default_ttl)
        response_json = json.dumps(response)
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                INSERT OR REPLACE INTO response_cache (payload_hash, response_json, created_at, expires_at)
                VALUES (?, ?, ?, ?)
            """, (payload_hash, response_json, now, expires_at))
            conn.commit()
