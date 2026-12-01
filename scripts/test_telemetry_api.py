import os
import tempfile
import unittest

from pathlib import Path
from contextlib import closing
from datetime import datetime, timezone, timedelta
from unittest.mock import patch

import router_sqlite as R
import telemetry_api as A

from test_router_sqlite import event


class TestTelemetryAPI(unittest.TestCase):

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)

        self.state = Path(self.temp.name)
        self.database = self.state / "telemetry.sqlite3"

        for module in (R, A):
            for name, value in (
                ("STATE", self.state),
                ("DATABASE", self.database)
            ):
                p = patch.object(module, name, value)
                p.start()
                self.addCleanup(p.stop)

    def seed(self, events=None):
        records = events if events is not None else [event()]

        with closing(R.open_store()) as db:
            with patch.object(R, "fetch", return_value=records):
                R.sync(db)

    def set_sync_age(self, seconds):
        timestamp = (
            datetime.now(timezone.utc)
            - timedelta(seconds=seconds)
        ).isoformat()

        with closing(R.open_store()) as db:
            with db:
                db.execute(
                    """
                    UPDATE sync_state
                    SET value=?
                    WHERE key='last_sync'
                    """,
                    (timestamp,)
                )

    def test_missing_database(self):
        result = A.read_telemetry()

        self.assertEqual(result["status"], "unavailable")
        self.assertFalse(self.database.exists())

    def test_fresh_telemetry(self):
        self.seed()

        result = A.read_telemetry()

        self.assertEqual(result["status"], "available")
        self.assertEqual(result["connection"], "fresh")
        self.assertEqual(result["cursor"], 719)
        self.assertEqual(result["stats"]["records"], 1)

    def test_stale_telemetry(self):
        self.seed()
        self.set_sync_age(90)

        result = A.read_telemetry()

        self.assertEqual(result["status"], "available")
        self.assertEqual(result["connection"], "stale")
        self.assertEqual(len(result["events"]), 1)

    def test_future_sync_is_not_fresh(self):
        self.seed()
        self.set_sync_age(-60)

        result = A.read_telemetry()

        self.assertNotEqual(result["connection"], "fresh")

    def test_outcome_aggregation(self):
        self.seed([
            event(719),
            event(720, status="error"),
            event(721, status="rate_limited")
        ])

        result = A.read_telemetry()

        self.assertEqual(result["stats"]["records"], 3)

        self.assertEqual(result["outcomes"], {
            "success": 1,
            "error": 1,
            "rate_limited": 1
        })

    def test_unknown_metrics_preserved(self):
        self.seed([
            event(
                input_tokens=None,
                output_tokens=None,
                reported_cost=None
            )
        ])

        result = A.read_telemetry()

        self.assertIsNone(result["stats"]["input_tokens"])
        self.assertIsNone(result["stats"]["output_tokens"])
        self.assertIsNone(result["stats"]["reported_cost"])

    def test_sensitive_fields_excluded(self):
        self.seed()

        result = A.read_telemetry()

        allowed = {
            "id", "timestamp_utc", "provider",
            "model", "station", "status",
            "input_tokens", "output_tokens",
            "reported_cost", "collected_at"
        }

        for record in result["events"]:
            self.assertEqual(set(record), allowed)

    def test_insecure_permission_rejected(self):
        self.seed()

        os.chmod(self.database, 0o644)

        result = A.read_telemetry()

        self.assertEqual(result["status"], "unavailable")

    def test_linked_database_rejected(self):
        self.seed()

        original = self.state / "original.sqlite3"
        self.database.rename(original)
        self.database.symlink_to(original)

        result = A.read_telemetry()

        self.assertEqual(result["status"], "unavailable")

    def test_read_only_api(self):
        self.seed()

        before = self.database.read_bytes()

        for _ in range(3):
            result = A.read_telemetry()
            self.assertEqual(result["status"], "available")

        after = self.database.read_bytes()

        self.assertEqual(before, after)

    def test_corrupt_database(self):
        self.database.write_bytes(b"invalid database")
        os.chmod(self.database, 0o600)

        result = A.read_telemetry()

        self.assertEqual(result["status"], "unavailable")

    def test_bounded_event_history(self):
        self.seed([event(i) for i in range(1, 61)])

        result = A.read_telemetry()

        self.assertEqual(result["stats"]["records"], 60)
        self.assertEqual(len(result["events"]), 40)
        self.assertEqual(result["events"][0]["id"], 60)
        self.assertEqual(result["events"][-1]["id"], 21)


if __name__ == "__main__":
    unittest.main()
