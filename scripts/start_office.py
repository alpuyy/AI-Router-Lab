#!/usr/bin/env python3
"""Unified local-only Agent Office V1.1 launcher: telemetry collector,
console source options and office server. No provider dispatch."""

import argparse
import fcntl
import os
import signal
import socket
import stat
import subprocess
import sys
import time

from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "scripts"
STATE = Path.home() / ".local/state/ai-router-lab"

STOP = False


def log(message):
    print(f"[Agent Office] {message}", flush=True)


def request_stop(signum, frame):
    global STOP
    STOP = True


def check_port(port):
    with socket.socket(
        socket.AF_INET,
        socket.SOCK_STREAM
    ) as sock:
        try:
            sock.bind(("127.0.0.1", port))
        except OSError:
            return False

    return True


def acquire_lock():
    STATE.mkdir(
        mode=0o700,
        parents=True,
        exist_ok=True
    )

    info = STATE.lstat()

    if (
        not stat.S_ISDIR(info.st_mode)
        or info.st_uid != os.getuid()
        or stat.S_IMODE(info.st_mode) != 0o700
    ):
        raise PermissionError("Unsafe state directory")

    lock_path = STATE / "office-launcher.lock"

    fd = os.open(
        lock_path,
        os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW,
        0o600
    )

    lock = os.fdopen(fd, "r+")

    try:
        info = os.fstat(fd)

        if (
            not stat.S_ISREG(info.st_mode)
            or info.st_uid != os.getuid()
            or stat.S_IMODE(info.st_mode) != 0o600
        ):
            raise PermissionError("Unsafe launcher lock")

        fcntl.flock(
            lock.fileno(),
            fcntl.LOCK_EX | fcntl.LOCK_NB
        )

    except BaseException:
        lock.close()
        raise

    return lock


def launch(script, *args, interactive=False):
    # Interactive source selection (--connect/--paste/--stream) needs the
    # operator's terminal, so the child stays in this process group and
    # inherits stdin. Everything else is fully detached from stdin.
    return subprocess.Popen(
        [sys.executable, str(SCRIPTS / script), *args],
        cwd=ROOT,
        stdin=None if interactive else subprocess.DEVNULL,
        start_new_session=not interactive
    )


def stop_process(process, name):
    if process is None or process.poll() is not None:
        return

    log(f"Stopping {name}...")

    try:
        process.terminate()
        process.wait(timeout=8)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait()
    except ProcessLookupError:
        pass


def server_ready(server, port, timeout=20):
    url = f"http://127.0.0.1:{port}/api/telemetry"
    deadline = time.monotonic() + timeout

    while time.monotonic() < deadline and not STOP:
        if server.poll() is not None:
            return False

        try:
            with urlopen(url, timeout=1) as response:
                if response.status == 200:
                    return True
        except OSError:
            time.sleep(0.25)

    return False


def main():
    parser = argparse.ArgumentParser(
        description=__doc__
    )

    parser.add_argument(
        "--port",
        type=int,
        default=8766
    )

    parser.add_argument(
        "--no-telemetry",
        action="store_true"
    )

    parser.add_argument(
        "--no-quality",
        action="store_true"
    )

    # Observer-only console source options (V1.1 source connectivity).
    # Forwarded to office_live.py; none of them can dispatch to a provider.
    sources = parser.add_mutually_exclusive_group()
    sources.add_argument(
        "--connect",
        action="store_true",
        help="Find and choose an installed console log, or paste a snapshot"
    )
    sources.add_argument(
        "--log",
        help="Follow an explicitly selected existing regular log file"
    )
    sources.add_argument(
        "--stream",
        action="store_true",
        help="Observe stdin text supplied by an operator"
    )
    sources.add_argument(
        "--paste",
        action="store_true",
        help="Import copied console snapshot"
    )
    sources.add_argument(
        "--sample",
        action="store_true",
        help="Labeled synthetic preview"
    )
    parser.add_argument("--from-start", action="store_true")
    parser.add_argument("--root", action="append")

    args = parser.parse_args()

    if args.root and not args.connect:
        parser.error("--root requires --connect")

    if args.from_start and not (args.log or args.connect):
        parser.error("--from-start requires --log or --connect")

    if not 1024 <= args.port <= 65535:
        parser.error("Port must be 1024-65535")

    os.umask(0o077)

    signal.signal(signal.SIGINT, request_stop)
    signal.signal(signal.SIGTERM, request_stop)

    collector = None
    server = None
    lock = None

    try:
        lock = acquire_lock()

        if not check_port(args.port):
            log(
                f"Port {args.port} unavailable. "
                "Stop the previous office server."
            )
            return 1

        log("Starting Agent Office V1.1")
        log("Local-only monitoring")
        log("Automatic provider dispatch: DISABLED")

        if not args.no_telemetry:
            collector = launch(
                "router_sqlite.py",
                "--watch",
                "--interval", "10"
            )
            log("Telemetry collector started")

        server_args = [
            "--port", str(args.port)
        ]

        if not args.no_quality:
            server_args.append("--quality")

        if args.connect:
            server_args.append("--discover")

        if args.log:
            server_args.extend(["--log", args.log])

        for flag in ("stream", "paste", "sample", "from_start"):
            if getattr(args, flag):
                server_args.append("--" + flag.replace("_", "-"))

        for path in args.root or []:
            server_args.extend(["--root", path])

        interactive = bool(
            args.connect or args.paste or args.stream
        )

        if interactive:
            log("Interactive source selection: follow the prompts below")

        server = launch(
            "office_live.py",
            *server_args,
            interactive=interactive
        )

        # Source selection waits on the operator, so allow more time.
        if not server_ready(
            server,
            args.port,
            timeout=300 if interactive else 20
        ):
            if STOP:
                return 0

            log("Office server startup failed")
            return 1

        log("Office HTTP server ready")
        log(f"Open http://127.0.0.1:{args.port}/")
        log("Telemetry freshness is shown in HQ.")
        log("Press Ctrl+C to stop.")

        while not STOP:
            if server.poll() is not None:
                log("Office server stopped unexpectedly")
                return 1

            if (
                collector is not None
                and collector.poll() is not None
            ):
                log("Telemetry collector stopped unexpectedly")
                return 1

            time.sleep(0.5)

        return 0

    except BlockingIOError:
        log("Another unified launcher is already running")
        return 1

    except OSError as exc:
        log(f"Startup failed: {type(exc).__name__}")
        return 1

    finally:
        stop_process(server, "office server")
        stop_process(collector, "telemetry collector")

        if lock is not None:
            lock.close()

        log("Launcher finished")


if __name__ == "__main__":
    raise SystemExit(main())
