"""Read-only local telemetry projection."""

import sqlite3
import os
import stat

from datetime import datetime, timezone
from router_sqlite import STATE, DATABASE, snapshot


def unavailable():
    return {
        "schema_version": "1.1",
        "status": "unavailable",
        "connection": "unknown",
        "message": "Local telemetry unavailable",
        "events": []
    }


def read_telemetry():
    conn = None

    try:
        directory = STATE.lstat()
        info = DATABASE.lstat()

        if (
            not stat.S_ISDIR(directory.st_mode)
            or directory.st_uid != os.getuid()
            or stat.S_IMODE(directory.st_mode) != 0o700
            or not stat.S_ISREG(info.st_mode)
            or info.st_uid != os.getuid()
            or stat.S_IMODE(info.st_mode) != 0o600
        ):
            return unavailable()

        conn = sqlite3.connect(
            DATABASE.as_uri() + "?mode=ro",
            uri=True,
            timeout=2
        )

        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA query_only=ON")
        conn.execute("BEGIN")

        data = snapshot(conn)

        data["events"] = [
            dict(row)
            for row in conn.execute("""
                SELECT
                    id,
                    timestamp_utc,
                    provider,
                    model,
                    station,
                    status,
                    input_tokens,
                    output_tokens,
                    reported_cost,
                    collected_at
                FROM events
                ORDER BY id DESC
                LIMIT 40
            """)
        ]

        data["outcomes"] = {
            row["status"]: row["total"]
            for row in conn.execute("""
                SELECT status, COUNT(*) AS total
                FROM events
                GROUP BY status
            """)
        }

        data["status"] = "available"

        last_sync = data.get("last_sync")
        age = None

        if last_sync:
            synced = datetime.fromisoformat(last_sync)
            age = (
                datetime.now(timezone.utc) - synced
            ).total_seconds()

        data["sync_age_seconds"] = (
            round(age, 1)
            if age is not None
            else None
        )

        data["connection"] = (
            "fresh"
            if age is not None and 0 <= age <= 30
            else "stale"
        )

        data["limitations"] = (
            "Collected usage records only. "
            "Fresh synchronization does not prove "
            "current agent activity or upstream availability. "
            "Reported cost is not verified billing."
        )

        return data

    except (
        OSError,
        ValueError,
        TypeError,
        sqlite3.Error
    ):
        return unavailable()

    finally:
        if conn is not None:
            conn.close()
