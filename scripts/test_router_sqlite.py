import tempfile
import unittest
import sqlite3

from pathlib import Path
from unittest.mock import patch
from contextlib import closing

import router_sqlite as R


def event(id=719, **overrides):
    data = {
        "id": id,
        "timestamp_utc": "2026-11-30T10:12:37.580Z",
        "provider": "nvidia",
        "model": "nvidia/nemotron-3.5-lightning-30b-a3b",
        "station": "nemotron",
        "status": "success",
        "input_tokens": 1000,
        "output_tokens": 100,
        "reported_cost": 0,
        "source": R.SOURCE,
        "evidence_kind": "observed"
    }

    data.update(overrides)
    return data


class TestRouterSQLite(unittest.TestCase):

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)

        self.state = Path(self.temp.name)
        self.database = self.state / "telemetry.sqlite3"

        patches = [
            patch.object(R, "STATE", self.state),
            patch.object(R, "DATABASE", self.database)
        ]

        for p in patches:
            p.start()
            self.addCleanup(p.stop)

    def test_valid_event(self):
        self.assertEqual(R.validate(event())["id"], 719)

    def test_sensitive_field_rejected(self):
        with self.assertRaises(ValueError):
            R.validate(event(apiKey="synthetic-secret"))

    def test_invalid_route_rejected(self):
        with self.assertRaises(ValueError):
            R.validate(event(provider="unapproved"))

    def test_negative_tokens_rejected(self):
        with self.assertRaises(ValueError):
            R.validate(event(input_tokens=-1))

    def test_invalid_status_rejected(self):
        with self.assertRaises(ValueError):
            R.validate(event(status="fabricated"))

    def test_first_sync(self):
        with closing(R.open_store()) as db:
            with patch.object(R, "fetch", return_value=[event()]):
                self.assertEqual(R.sync(db), 1)

            self.assertEqual(R.cursor_value(db), 719)

            stats = R.snapshot(db)["stats"]

            self.assertEqual(stats["records"], 1)
            self.assertEqual(stats["input_tokens"], 1000)
            self.assertEqual(stats["output_tokens"], 100)

    def test_no_duplicate_records(self):
        with closing(R.open_store()) as db:
            with patch.object(R, "fetch", return_value=[event()]):
                R.sync(db)

            with patch.object(
                R, "fetch",
                side_effect=[[], [event()]]
            ):
                self.assertEqual(R.sync(db), 0)

            self.assertEqual(
                R.snapshot(db)["stats"]["records"], 1
            )

    def test_incremental_sync(self):
        with closing(R.open_store()) as db:
            with patch.object(R, "fetch", return_value=[event()]):
                R.sync(db)

            with patch.object(
                R, "fetch",
                side_effect=[
                    [event(720)],
                    [event(), event(720)]
                ]
            ):
                self.assertEqual(R.sync(db), 1)

            self.assertEqual(R.cursor_value(db), 720)
            self.assertEqual(
                R.snapshot(db)["stats"]["records"], 2
            )

    def test_persistent_storage(self):
        with closing(R.open_store()) as db:
            with patch.object(R, "fetch", return_value=[event()]):
                R.sync(db)

        with closing(R.open_store()) as db:
            self.assertEqual(R.cursor_value(db), 719)
            self.assertEqual(
                R.snapshot(db)["stats"]["records"], 1
            )

    def test_upstream_reset_detected(self):
        with closing(R.open_store()) as db:
            with patch.object(R, "fetch", return_value=[event()]):
                R.sync(db)

            with patch.object(
                R, "fetch",
                side_effect=[[], [event(10)]]
            ):
                with self.assertRaisesRegex(
                    RuntimeError,
                    "Possible upstream reset"
                ):
                    R.sync(db)

            self.assertEqual(R.cursor_value(db), 719)

    def test_changed_anchor_detected(self):
        with closing(R.open_store()) as db:
            with patch.object(R, "fetch", return_value=[event()]):
                R.sync(db)

            with patch.object(
                R, "fetch",
                side_effect=[
                    [],
                    [event(input_tokens=9999)]
                ]
            ):
                with self.assertRaisesRegex(
                    RuntimeError,
                    "anchor changed"
                ):
                    R.sync(db)

            self.assertEqual(
                R.snapshot(db)["stats"]["input_tokens"],
                1000
            )

    def test_bridge_failure_preserves_records(self):
        with closing(R.open_store()) as db:
            with patch.object(R, "fetch", return_value=[event()]):
                R.sync(db)

            with patch.object(
                R, "fetch",
                side_effect=RuntimeError("Bridge unavailable")
            ):
                with self.assertRaises(RuntimeError):
                    R.sync(db)

            self.assertEqual(R.cursor_value(db), 719)
            self.assertEqual(
                R.snapshot(db)["stats"]["records"], 1
            )


if __name__ == "__main__":
    unittest.main()
