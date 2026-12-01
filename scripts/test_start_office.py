"""Launcher tests: source-option validation and forwarding. No network, no provider calls."""

import contextlib
import io
import subprocess
import sys
import unittest
from pathlib import Path
from unittest import mock

import start_office

SCRIPT = Path(__file__).resolve().parent / "start_office.py"


def run_cli(*args):
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args],
        capture_output=True,
        text=True,
        timeout=20,
    )


class ArgumentValidation(unittest.TestCase):
    def test_root_requires_connect(self):
        result = run_cli("--root", "/x")
        self.assertEqual(result.returncode, 2)
        self.assertIn("--root requires --connect", result.stderr)

    def test_from_start_requires_log_or_connect(self):
        result = run_cli("--from-start")
        self.assertEqual(result.returncode, 2)
        self.assertIn("--from-start requires", result.stderr)

    def test_sources_are_mutually_exclusive(self):
        result = run_cli("--log", "a.log", "--stream")
        self.assertEqual(result.returncode, 2)
        self.assertIn("not allowed with", result.stderr)

    def test_port_range_enforced(self):
        result = run_cli("--port", "80")
        self.assertEqual(result.returncode, 2)
        self.assertIn("Port must be 1024-65535", result.stderr)


class Forwarding(unittest.TestCase):
    def forwarded(self, argv, *, ready=True):
        """Run main() with every side effect mocked; return launch() calls."""
        calls = []

        class FakeProcess:
            def poll(self):
                return None

            def terminate(self):
                pass

            def wait(self, timeout=None):
                return 0

        def fake_launch(script, *args, interactive=False):
            calls.append((script, list(args), interactive))
            return FakeProcess()

        ready_calls = []

        def fake_ready(server, port, timeout=20):
            ready_calls.append(timeout)
            start_office.STOP = True  # leave the supervise loop at once
            return ready

        start_office.STOP = False
        with mock.patch.object(sys, "argv", ["start_office.py", *argv]), \
                mock.patch.object(start_office, "launch", fake_launch), \
                mock.patch.object(start_office, "server_ready", fake_ready), \
                mock.patch.object(start_office, "acquire_lock", lambda: mock.Mock()), \
                mock.patch.object(start_office, "check_port", lambda port: True), \
                mock.patch.object(start_office.signal, "signal", lambda *a: None), \
                mock.patch.object(start_office.time, "sleep", lambda s: None):
            code = start_office.main()
        start_office.STOP = False
        return code, calls, ready_calls

    def test_default_run_is_detached_with_quality_and_telemetry(self):
        code, calls, ready = self.forwarded([])
        self.assertEqual(code, 0)
        scripts = [c[0] for c in calls]
        self.assertEqual(scripts, ["router_sqlite.py", "office_live.py"])
        server = calls[1]
        self.assertIn("--quality", server[1])
        self.assertFalse(server[2])
        self.assertEqual(ready, [20])

    def test_connect_is_interactive_with_long_wait(self):
        code, calls, ready = self.forwarded(["--connect", "--no-telemetry"])
        self.assertEqual(code, 0)
        self.assertEqual([c[0] for c in calls], ["office_live.py"])
        args, interactive = calls[0][1], calls[0][2]
        self.assertIn("--discover", args)
        self.assertTrue(interactive)
        self.assertEqual(ready, [300])

    def test_log_root_and_from_start_are_forwarded(self):
        code, calls, _ = self.forwarded(
            ["--log", "/tmp/x.log", "--from-start", "--no-telemetry", "--no-quality"]
        )
        args = calls[0][1]
        self.assertEqual(args[args.index("--log") + 1], "/tmp/x.log")
        self.assertIn("--from-start", args)
        self.assertNotIn("--quality", args)
        self.assertFalse(calls[0][2])

    def test_printed_url_uses_ipv4_loopback_the_server_binds(self):
        buffer = io.StringIO()
        with contextlib.redirect_stdout(buffer):
            self.forwarded([])
        output = buffer.getvalue()
        self.assertIn("http://127.0.0.1:8766/", output)
        self.assertNotIn("localhost", output)

    def test_no_provider_dispatch_flags_are_ever_forwarded(self):
        code, calls, _ = self.forwarded(["--sample"])
        forbidden = {"--provider-plan", "--run-plan", "--gateway", "--recover-run"}
        self.assertFalse(forbidden & set(calls[-1][1]))


if __name__ == "__main__":
    unittest.main()
