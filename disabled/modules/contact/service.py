"""Contact storage and hourly rate limiting backed by SQLite."""

import time
from datetime import datetime, timezone

from app.core.config import Settings
from app.core.db import session

WINDOW_SECONDS = 3600


def _db(settings: Settings):
    return settings.data_dir / "contact.db"


def init_db(settings: Settings) -> None:
    with session(_db(settings)) as c:
        c.execute(
            "CREATE TABLE IF NOT EXISTS messages ("
            "id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, "
            "message TEXT NOT NULL, received_at TEXT NOT NULL, ip TEXT NOT NULL)"
        )
        c.execute("CREATE TABLE IF NOT EXISTS attempts (ip TEXT NOT NULL, at REAL NOT NULL)")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def rate_limited(settings: Settings, ip: str) -> bool:
    """Record this attempt; return True if the IP is over the hourly limit."""
    now = time.time()
    with session(_db(settings)) as c:
        c.execute("DELETE FROM attempts WHERE at < ?", (now - WINDOW_SECONDS,))
        (count,) = c.execute("SELECT COUNT(*) FROM attempts WHERE ip = ?", (ip,)).fetchone()
        if count >= settings.contact_rate_limit:
            return True
        c.execute("INSERT INTO attempts (ip, at) VALUES (?, ?)", (ip, now))
    return False


def insert_message(settings: Settings, name: str, email: str, message: str, ip: str) -> tuple[int, str]:
    received_at = now_iso()
    with session(_db(settings)) as c:
        cur = c.execute(
            "INSERT INTO messages (name, email, message, received_at, ip) VALUES (?, ?, ?, ?, ?)",
            (name, email, message, received_at, ip),
        )
        return int(cur.lastrowid), received_at


def list_messages(settings: Settings) -> list[dict]:
    with session(_db(settings)) as c:
        rows = c.execute(
            "SELECT id, name, email, message, received_at, ip FROM messages ORDER BY id DESC"
        ).fetchall()
    return [dict(r) for r in rows]
