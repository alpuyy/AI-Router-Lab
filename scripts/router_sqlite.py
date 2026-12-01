#!/usr/bin/env python3
"""Local-only, read-only upstream telemetry collector."""

import argparse
import fcntl
import json
import math
import os
import sqlite3
import stat
import subprocess
import time

from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BRIDGE = ROOT / "scripts/router_bridge.cjs"
STATE = Path.home() / ".local/state/ai-router-lab"
DATABASE = STATE / "telemetry.sqlite3"

SOURCE = "9router_usage_history"

ROUTES = {
    ("openrouter", "particle-ai/particle-1:free", "particle"),
    ("openrouter", "recursive/flint-v1.0:free", "flint"),
    ("openrouter", "nvidia/nemotron-3.5-lightning:free", "router"),
    ("openrouter", "nvidia/nemotron-3.5-super-v1:free", "router"),
    ("nvidia", "nvidia/nemotron-3.5-lightning-30b-a3b", "nemotron"),
    ("oc", "big-pickle", "pickle"),
    ("opencode", "big-pickle", "pickle"),
    ("gemini", "gemini-3.5-flash-lite", "gemini"),
    ("unknown", "Unmapped model", "unknown"),
}

STATUSES = {
    "success",
    "error",
    "rate_limited",
    "unknown"
}


def now():
    return datetime.now(timezone.utc).isoformat()


def integer(value):
    return (
        type(value) is int
        and 0 <= value <= 2**53 - 1
    )


def validate(event):
    fields = {
        "id", "timestamp_utc", "provider",
        "model", "station", "status",
        "input_tokens", "output_tokens",
        "reported_cost", "source",
        "evidence_kind"
    }

    if not isinstance(event, dict) or set(event) != fields:
        raise ValueError("Unexpected event fields")

    if not integer(event["id"]) or event["id"] == 0:
        raise ValueError("Invalid event ID")

    if (
        event["provider"],
        event["model"],
        event["station"]
    ) not in ROUTES:
        raise ValueError("Unknown route mapping")

    if event["status"] not in STATUSES:
        raise ValueError("Invalid event status")

    if event["source"] != SOURCE:
        raise ValueError("Invalid source")

    if event["evidence_kind"] != "observed":
        raise ValueError("Invalid evidence")

    for key in ("input_tokens", "output_tokens"):
        if event[key] is not None and not integer(event[key]):
            raise ValueError("Invalid token metric")

    cost = event["reported_cost"]

    if cost is not None and (
        type(cost) not in (int, float)
        or not math.isfinite(cost)
        or cost < 0
    ):
        raise ValueError("Invalid reported cost")

    ts = event["timestamp_utc"]

    if ts is not None:
        if not isinstance(ts, str) or not ts.endswith("Z"):
            raise ValueError("Invalid UTC timestamp")
        datetime.fromisoformat(ts.replace("Z", "+00:00"))

    return event


def open_store():
    os.umask(0o077)
    STATE.mkdir(mode=0o700, parents=True, exist_ok=True)

    info = STATE.lstat()

    if (
        not stat.S_ISDIR(info.st_mode)
        or info.st_uid != os.getuid()
        or stat.S_IMODE(info.st_mode) != 0o700
    ):
        raise PermissionError("Unsafe state directory")

    if DATABASE.exists() or DATABASE.is_symlink():
        info = DATABASE.lstat()

        if (
            not stat.S_ISREG(info.st_mode)
            or info.st_uid != os.getuid()
            or stat.S_IMODE(info.st_mode) != 0o600
        ):
            raise PermissionError("Unsafe telemetry database")

    conn = sqlite3.connect(DATABASE, timeout=5)
    conn.row_factory = sqlite3.Row

    conn.executescript("""
        CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY,
            timestamp_utc TEXT,
            provider TEXT NOT NULL,
            model TEXT NOT NULL,
            station TEXT NOT NULL,
            status TEXT NOT NULL,
            input_tokens INTEGER,
            output_tokens INTEGER,
            reported_cost REAL,
            collected_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sync_state (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );
    """)

    return conn


def fetch(cursor):
    command = ["node.exe", "-"]

    if cursor is not None:
        command.append(str(cursor))

    result = subprocess.run(
        command,
        input=BRIDGE.read_bytes(),
        capture_output=True,
        timeout=15,
        check=False
    )

    if result.returncode != 0:
        raise RuntimeError("Windows bridge unavailable")

    if len(result.stdout) > 262144:
        raise ValueError("Bridge response too large")

    data = json.loads(result.stdout)

    if (
        data.get("status") != "available"
        or data.get("schema_version") != "1.1"
        or data.get("source") != SOURCE
    ):
        raise RuntimeError("Invalid bridge response")

    events = data["events"]
    limit = 20 if cursor is None else 100

    if (
        not isinstance(events, list)
        or len(events) > limit
        or data["count"] != len(events)
    ):
        raise ValueError("Invalid event batch")

    previous = cursor or 0

    for event in events:
        validate(event)

        if event["id"] <= previous:
            raise ValueError("Invalid cursor ordering")

        previous = event["id"]

    expected = events[-1]["id"] if events else cursor

    if data["next_cursor"] != expected:
        raise ValueError("Invalid next cursor")

    return events


def cursor_value(conn):
    row = conn.execute("""
        SELECT value FROM sync_state
        WHERE key='cursor'
    """).fetchone()

    return int(row["value"]) if row else None


def sync(conn):
    lock_path = STATE / "telemetry-sync.lock"

    fd = os.open(
        lock_path,
        os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW,
        0o600
    )

    try:
        info = os.fstat(fd)

        if (
            not stat.S_ISREG(info.st_mode)
            or info.st_uid != os.getuid()
            or stat.S_IMODE(info.st_mode) != 0o600
        ):
            raise PermissionError("Unsafe telemetry sync lock")

        try:
            fcntl.flock(
                fd,
                fcntl.LOCK_EX | fcntl.LOCK_NB
            )
        except BlockingIOError as exc:
            raise RuntimeError(
                "Telemetry synchronization already running"
            ) from exc

        return sync_unlocked(conn)

    finally:
        os.close(fd)


def sync_unlocked(conn):
    cursor = cursor_value(conn)
    events = fetch(cursor)

    if cursor is not None:
        # Check the current upstream high-water mark.
        latest = fetch(None)

        if not latest or latest[-1]["id"] < cursor:
            raise RuntimeError(
                "Possible upstream reset; manual review required"
            )

        # Check the cursor anchor if it is still visible.
        anchor = next(
            (e for e in latest if e["id"] == cursor),
            None
        )

        if anchor is not None:
            old = conn.execute(
                "SELECT * FROM events WHERE id=?",
                (cursor,)
            ).fetchone()

            if old and any(
                old[key] != anchor[key]
                for key in (
                    "timestamp_utc", "provider",
                    "model", "station", "status",
                    "input_tokens", "output_tokens",
                    "reported_cost"
                )
            ):
                raise RuntimeError(
                    "Upstream cursor anchor changed"
                )

    inserted = 0

    with conn:
        for event in events:
            result = conn.execute("""
                INSERT OR IGNORE INTO events
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                event["id"],
                event["timestamp_utc"],
                event["provider"],
                event["model"],
                event["station"],
                event["status"],
                event["input_tokens"],
                event["output_tokens"],
                event["reported_cost"],
                now()
            ))

            inserted += result.rowcount

        if events:
            conn.execute("""
                INSERT INTO sync_state VALUES ('cursor', ?)
                ON CONFLICT(key)
                DO UPDATE SET value=excluded.value
            """, (str(events[-1]["id"]),))

        conn.execute("""
            INSERT INTO sync_state VALUES ('last_sync', ?)
            ON CONFLICT(key)
            DO UPDATE SET value=excluded.value
        """, (now(),))

    return inserted


def snapshot(conn):
    stats = dict(conn.execute("""
        SELECT COUNT(*) AS records,
               SUM(input_tokens) AS input_tokens,
               SUM(output_tokens) AS output_tokens,
               SUM(reported_cost) AS reported_cost
        FROM events
    """).fetchone())

    stations = [
        dict(row) for row in conn.execute("""
            SELECT station,
                   COUNT(*) AS records,
                   MAX(timestamp_utc) AS last_activity
            FROM events
            GROUP BY station
            ORDER BY records DESC
        """)
    ]

    state = dict(conn.execute(
        "SELECT key, value FROM sync_state"
    ).fetchall())

    return {
        "schema_version": "1.1",
        "source": SOURCE,
        "cursor": cursor_value(conn),
        "last_sync": state.get("last_sync"),
        "scope": "Locally collected usage records",
        "stats": stats,
        "stations": stations
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--watch", action="store_true")
    parser.add_argument("--interval", type=int, default=10)
    parser.add_argument("--stats", action="store_true")
    args = parser.parse_args()

    if not 5 <= args.interval <= 300:
        parser.error("Interval must be 5-300 seconds")

    if args.watch and args.stats:
        parser.error("Choose --watch or --stats")

    conn = open_store()

    try:
        while True:
            try:
                if not args.stats:
                    inserted = sync(conn)
                    print(
                        f"SYNC PASS | new_records={inserted}",
                        flush=True
                    )

                print(json.dumps(
                    snapshot(conn),
                    indent=2
                ), flush=True)

            except (
                OSError, ValueError, TypeError,
                RuntimeError, KeyError, sqlite3.Error,
                subprocess.SubprocessError
            ):
                print(
                    "SYNC FAILED | "
                    "Source unavailable or invalid; "
                    "existing records retained",
                    flush=True
                )

                if not args.watch:
                    return 1

            if not args.watch:
                return 0

            time.sleep(args.interval)

    except KeyboardInterrupt:
        print("\nTelemetry collector stopped.")
        return 0

    finally:
        conn.close()


if __name__ == "__main__":
    raise SystemExit(main())
