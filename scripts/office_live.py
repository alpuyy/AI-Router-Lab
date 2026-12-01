#!/usr/bin/env python3
"""Local-only 9Router console-file observer. No provider calls or raw log publication."""
import argparse
import collections
import json
import os
import stat
import subprocess
import sys
import re
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
MAX_LINE = 32768
MAX_EVENTS = 300
ROUTES = {
    "openrouter/particle-ai/particle-1:free": ("particle", "Particle-1 / OpenRouter"),
    "openrouter/recursive/flint-v1.0:free": ("flint", "Flint / OpenRouter"),
    "openrouter/nvidia/nemotron-3.5-lightning:free": ("router", "Nemotron Lightning / OpenRouter"),
    "openrouter/nvidia/nemotron-3.5-super-v1:free": ("router", "Nemotron Super / OpenRouter"),
    "nvidia/nvidia/nemotron-3.5-lightning-30b-a3b": ("nemotron", "Nemotron Lightning / NVIDIA"),
    "oc/big-pickle": ("pickle", "Big Pickle / OpenCode route"),
    "opencode/big-pickle": ("pickle", "Big Pickle / OpenCode route"),
    "gemini/gemini-3.5-flash-lite": ("gemini", "Gemini Flash-Lite"),
    "smart-coding": ("gateway", "Smart-coding"),
}
FILES = {
    "/": ("office/hq.html", "text/html; charset=utf-8"),
    "/operations": ("office/local.html", "text/html; charset=utf-8"),
    "/hq.js": ("office/hq.js", "text/javascript; charset=utf-8"),
    "/hq.css": ("office/hq.css", "text/css; charset=utf-8"),
    "/office.css": ("office/office.css", "text/css; charset=utf-8"),
    "/local.js": ("office/local.js", "text/javascript; charset=utf-8"),
    "/director": ("office/director.html", "text/html; charset=utf-8"),
    "/director.js": ("office/director.js", "text/javascript; charset=utf-8"),
    "/quality": ("office/quality.html", "text/html; charset=utf-8"),
    "/quality.js": ("office/quality.js", "text/javascript; charset=utf-8"),
    "/meeting": ("office/meeting.html", "text/html; charset=utf-8"),
    "/meeting.js": ("office/meeting.js", "text/javascript; charset=utf-8"),
    "/runner": ("office/runner.html", "text/html; charset=utf-8"),
    "/runner.js": ("office/runner.js", "text/javascript; charset=utf-8"),
    "/dispatch": ("office/dispatch.html", "text/html; charset=utf-8"),
    "/dispatch.js": ("office/dispatch.js", "text/javascript; charset=utf-8"),
    "/mission": ("office/mission.html", "text/html; charset=utf-8"),
    "/mission.js": ("office/mission.js", "text/javascript; charset=utf-8"),
    "/logo.svg": ("assets/logo.svg", "image/svg+xml"),
}
ANSI = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")
PREFIX = re.compile(r"^\[(\d{2}:\d{2}:\d{2})\]\s*")
POST = re.compile(r"\bPOST\s+([a-zA-Z0-9_./:-]+)\s*→\s*([a-zA-Z0-9_./:-]+)")
DONE = re.compile(r"\bDONE\s+([\d,]+)ms\b")
ERROR = re.compile(r"\bERROR\s+(\d{3})\s*·\s*([a-zA-Z0-9_./:-]+)")
MARKER = re.compile(r"^[\s]*([🟠🟤🟣🟢🔵🔴🟡⚪🟩🟦])")
METRICS = {"ttft_ms":r"\bTTFT\s+([\d,]+)ms\b", "input_tokens":r"\bIN\s+([\d,]+)\b",
           "cached_tokens":r"\bCACHE\s+↻?\s*([\d,]+)\b", "output_tokens":r"\bOUT\s+([\d,]+)\b"}

def route(raw):
    # Strict known aliases only; unknown identifiers never leave the parser.
    return ROUTES.get(raw, ("unknown", "Unmapped route"))

def number(value):
    try:
        n = int(value.replace(",", ""))
        return n if 0 <= n <= 10**12 else None
    except (ValueError, AttributeError):
        return None

class Observer:
    def __init__(self, mode="file"):
        self.mode = mode
        self.lock = threading.RLock()
        self.events = collections.deque(maxlen=MAX_EVENTS)
        self.pending = {}
        self.seq = 0
        self.counts = collections.Counter()
        self.latest = {}
        self.source_status = "Waiting for source"
        self.last_read = None
        self.last_poll_mono = None
        self.last_event_mono = None
        self.last_event_read_at = None
        self.last_growth_mono = None
        self.source_online = False
        self.source_generation = 0

    def reset_source(self):
        # A file replacement breaks any possible correlation.
        with self.lock:
            self.pending.clear()
            self.source_generation += 1

    def status(self, value):
        with self.lock:
            self.source_status = value

    def emit(self, clock, kind, station, label, **extra):
        self.seq += 1
        self.last_event_mono = time.monotonic()
        self.last_event_read_at = time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
        event = {"schema_version":"0.1", "event_id":f"local-{self.seq}", "sequence":self.seq,
                 "clock":clock, "timestamp_utc":None, "trace_id":None,
                 "source":{"imported":"9router_console_import","file":"9router_console_file","stream":"operator_selected_stdin","sample":"synthetic_example"}.get(self.mode,"unknown"), "evidence_kind":{"file":"observed","stream":"operator_streamed","imported":"operator_reported","sample":"simulated"}.get(self.mode,"unknown"),
                 "event_type":kind, "station":station, "route":label, **extra}
        self.events.append(event)
        self.counts[kind] += 1
        if station != "unknown":
            self.latest[station] = event
        return event

    def ingest(self, raw):
        if len(raw)>MAX_LINE:
            return
        line = ANSI.sub("",raw).strip()
        p = PREFIX.match(line)
        if not p:
            return
        clock = p.group(1)
        h,m,s = map(int,clock.split(":"))
        if h>23 or m>59 or s>59:
            return
        msg=line[p.end():]
        mark=MARKER.match(msg)
        key=mark.group(1) if mark else None
        with self.lock:
            match=POST.search(msg)
            if match and re.match(r"^[^\w]*POST\b",msg):
                requested,resolved=map(route,match.groups())
                if key:
                    # Duplicate starts on a marker are ambiguous: never guess which completion belongs to which.
                    if key in self.pending:
                        self.pending[key]=None
                    else:
                        self.pending[key]=resolved
                return self.emit(clock,"request_started",*resolved,requested_route=requested[1],correlation="explicit_route")
            match=ERROR.search(msg)
            if match and re.match(r"^[^\w]*(?:X\s+)?ERROR\b",msg):
                code=int(match.group(1))
                resolved=route(match.group(2))
                if key:
                    if key in self.pending and self.pending[key]==resolved:
                        self.pending.pop(key,None)
                    elif key in self.pending:
                        self.pending[key]=None
                return self.emit(clock,"rate_limited" if code==429 else "request_failed",*resolved,
                                 status_code=code,correlation="explicit_route")
            match=DONE.search(msg)
            if match and re.match(r"^[^\w]*DONE\b",msg):
                # Color is not a request ID. A unique observed marker is only a tentative association.
                association=self.pending.pop(key,None) if key else None
                station,label=association or ("unknown","Unattributed completion")
                values={name:number(m.group(1)) if (m:=re.search(pattern,msg)) else None for name,pattern in METRICS.items()}
                return self.emit(clock,"request_succeeded",station,label,latency_ms=number(match.group(1)),
                                 correlation="tentative_marker" if association else "unattributed",**values)
            if re.match(r"^[^\w]*\[FALLBACK\]",msg):
                return self.emit(clock,"fallback_notice","gateway","Gateway",
                                 correlation="notice_only")
        return None

    def health(self):
        clock=time.monotonic()
        age=lambda mark: None if mark is None else max(0,int(clock-mark))
        if self.mode=="file":
            state="file_unavailable" if not self.source_online else "poll_stale" if age(self.last_poll_mono) is None or age(self.last_poll_mono)>5 else "file_growth_observed" if age(self.last_growth_mono) is not None and age(self.last_growth_mono)<=30 else "file_readable"
        elif self.mode=="stream":
            state="stream_open" if self.source_online else "stream_ended"
        else:
            state={"sample":"simulated","imported":"static_snapshot","disconnected":"not_connected"}.get(self.mode,"unknown")
        return {"state":state,"generation":self.source_generation,"last_read_age_seconds":age(self.last_poll_mono),
                "last_event_ingest_age_seconds":age(self.last_event_mono),"last_event_ingest_at":self.last_event_read_at,
                "last_growth_age_seconds":age(self.last_growth_mono),"recognized_lines":self.seq,
                "meaning":"Source/read freshness only; never provider availability or current execution."}

    def snapshot(self):
        with self.lock:
            return {"mode":self.mode,"source_status":self.source_status,"health":self.health(),
                    "last_read":self.last_read,"counts":dict(self.counts),
                    "events":list(self.events),"latest":dict(self.latest),
                    "limitations":"Console clock has no date or timezone. Completion pairing by color is tentative, not a trace ID."}

class FileFollower:
    """Follow complete lines only, with bounded reads and no writes to input."""
    def __init__(self,path,observer,from_start=False):
        self.path=Path(path)
        self.observer=observer
        self.from_start=from_start
        self.identity=None
        self.offset=0
        self.buffer=b""
        self.discard=False
        self.observed_size=None

    def poll(self):
        try:
            flags=os.O_RDONLY|getattr(os,"O_NONBLOCK",0)|getattr(os,"O_NOFOLLOW",0)
            if self.path.is_symlink() or not stat.S_ISREG(self.path.stat().st_mode):
                raise OSError("Not a regular log file")
            fd=os.open(self.path,flags)
            with os.fdopen(fd,"rb") as f:
                info=os.fstat(f.fileno())
                if not stat.S_ISREG(info.st_mode):
                    raise OSError("Not a regular log file")
                identity=(info.st_dev,info.st_ino)
                grew=self.identity==identity and self.observed_size is not None and info.st_size>self.observed_size
                self.observed_size=info.st_size
                if self.identity != identity or info.st_size < self.offset:
                    first=self.identity is None
                    self.identity=identity
                    self.offset=info.st_size if first and not self.from_start else 0
                    self.buffer=b""
                    self.discard=False
                    self.observer.reset_source()
                    with self.observer.lock:
                        self.observer.last_growth_mono=None
                    if self.offset:
                        f.seek(self.offset-1)
                        self.discard=f.read(1)!=b"\n"
                f.seek(self.offset)
                data=f.read(262144)
                self.offset+=len(data)
            with self.observer.lock:
                self.observer.last_read=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
                self.observer.last_poll_mono=time.monotonic()
                self.observer.source_online=True
                if grew:
                    self.observer.last_growth_mono=time.monotonic()
                self.observer.source_status="File readable · source activity is not provider health"
            if not data:
                return
            if self.discard:
                i=data.find(b"\n")
                if i<0:
                    return
                data=data[i+1:]
                self.discard=False
            chunks=(self.buffer+data).split(b"\n")
            self.buffer=chunks.pop()
            for line in chunks:
                if len(line)<=MAX_LINE:
                    self.observer.ingest(line.decode("utf-8",errors="replace"))
            if len(self.buffer)>MAX_LINE:
                self.buffer=b""
                self.discard=True
        except OSError:
            with self.observer.lock:
                if self.observer.source_online:
                    self.observer.reset_source()
                self.observer.source_online=False
                self.observer.last_growth_mono=None
                self.observer.source_status="Log file unavailable · automatically checking again"

def stream_console(stream,observer,stop):
    """Read explicitly supplied stdin incrementally; never persist raw text."""
    with observer.lock:
        observer.source_online=True
        observer.source_status="Operator-selected stdin stream open · waiting for lines"
        observer.reset_source()
    discard=False
    try:
        while not stop.is_set():
            line=stream.readline(MAX_LINE+1)
            if not line:
                break
            with observer.lock:
                observer.last_read=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
                observer.last_poll_mono=time.monotonic()
                observer.last_growth_mono=observer.last_poll_mono
            if discard:
                discard=not line.endswith("\n")
                continue
            if len(line)>MAX_LINE:
                discard=not line.endswith("\n")
                continue
            if line.endswith("\n"):
                observer.ingest(line)
    except (OSError,UnicodeError,ValueError):
        pass
    finally:
        with observer.lock:
            observer.source_online=False
            observer.reset_source()
            observer.source_status="Stdin stream ended · retained observations only; restart to reconnect"


def make_handler(observer,quality_report=None,runner_report=None,ledger=None):
    receipt=runner_report or {"status":"unavailable","message":"Start with --runner-demo or --run-plan to prepare a local package."}
    report=quality_report or {"status":"unavailable","message":"Start the local observer with --quality to evaluate the pinned archive pair."}
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args):
            pass

        def do_GET(self):
            port=self.server.server_address[1]
            if self.headers.get("Host") not in {f"127.0.0.1:{port}",f"localhost:{port}"}:
                self.send_error(403)
                return
            path=urlsplit(self.path).path
            if path=="/api/events":
                body=json.dumps(observer.snapshot(),ensure_ascii=False).encode()
                mime="application/json; charset=utf-8"
            elif path=="/api/quality":
                body=json.dumps(report,ensure_ascii=False).encode()
                mime="application/json; charset=utf-8"
            elif path=="/api/runner":
                body=json.dumps(receipt,ensure_ascii=False).encode()
                mime="application/json; charset=utf-8"
            elif path=="/api/telemetry":
                from telemetry_api import read_telemetry
                body=json.dumps(
                    read_telemetry(),
                    ensure_ascii=False,
                    allow_nan=False
                ).encode()
                mime="application/json; charset=utf-8"
            elif path=="/api/dispatch":
                try:
                    data=ledger.snapshot() if ledger else {"status":"unavailable","message":"Local ledger unavailable"}
                except Exception:
                    data={"status":"unavailable","message":"Local ledger could not be read"}
                body=json.dumps(data,ensure_ascii=False).encode()
                mime="application/json; charset=utf-8"
            elif path in FILES:
                name,mime=FILES[path]
                body=(ROOT/name).read_bytes()
            else:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type",mime)
            self.send_header("Content-Length",str(len(body)))
            self.send_header("Cache-Control","no-store")
            self.send_header("X-Content-Type-Options","nosniff")
            self.send_header("Referrer-Policy","no-referrer")
            self.send_header("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
            self.end_headers()
            self.wfile.write(body)
    return Handler

SAMPLE=[
    "[10:00:00] 🟢 ▶ POST openrouter/particle-ai/particle-1:free → openrouter/particle-ai/particle-1:free · STREAM",
    "[10:00:02] 🟢 📊 DONE 1800ms · TTFT 700ms · IN 1200 (CACHE ↻256) · OUT 90",
    "[10:00:05] 🟣 ▶ POST openrouter/nvidia/nemotron-3.5-lightning:free → openrouter/nvidia/nemotron-3.5-lightning:free",
    "[10:00:06] 🟣 X ERROR 429 · openrouter/nvidia/nemotron-3.5-lightning:free · synthetic example",
    "[10:00:07] [FALLBACK] synthetic notice only",
    "[10:00:09] 🟠 ▶ POST nvidia/nvidia/nemotron-3.5-lightning-30b-a3b → nvidia/nvidia/nemotron-3.5-lightning-30b-a3b",
    "[10:00:11] 🟠 📊 DONE 2100ms · IN 1500 · OUT 100",
]

# Discovery is intentionally restricted to explicit 9Router application directories.
# Candidate probing reads a bounded tail; it never opens database or credential files.
LOG_NAME = re.compile(r".+\.log(?:\.\d+)?$", re.IGNORECASE)
SKIP_DIRS = {"db","database","cache","caches","node_modules","secrets","credentials","auth","sessions","backups","backup","tmp","temp","config"}
SENSITIVE_NAME = re.compile(r"secret|credential|token|auth|private|config|request.body|prompt", re.IGNORECASE)
MAX_SCAN_ENTRIES = 4000
MAX_SCAN_FILES = 80
MAX_IMPORT_CHARS = 524288

def default_roots():
    roots = [Path.home()/".9router", Path.home()/".config"/"9router"]
    appdata = os.environ.get("APPDATA")
    if os.name=="nt" and appdata:
        roots.append(Path(appdata)/"9router")
    elif os.name!="nt" and Path("/mnt/c/Users").is_dir():
        # Query the current Windows user only; never enumerate other profiles.
        try:
            result=subprocess.run(["powershell.exe","-NoProfile","-NonInteractive","-Command",
                "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; [Environment]::GetFolderPath('ApplicationData')"],
                capture_output=True,encoding="utf-8",errors="replace",timeout=5,check=True)
            win=result.stdout.strip()
            if win:
                converted=subprocess.run(["wslpath","-u",win],capture_output=True,
                    encoding="utf-8",errors="replace",timeout=3,check=True).stdout.strip()
                if converted:
                    roots.append(Path(converted)/"9router")
        except (OSError,subprocess.SubprocessError):
            pass
    return roots

def discover(roots):
    results=[]
    seen=set()
    entries=probed=0
    for root in roots:
        if entries>=MAX_SCAN_ENTRIES or probed>=MAX_SCAN_FILES:
            break
        root=Path(root)
        try:
            if root.is_symlink() or not root.is_dir():
                continue
            resolved=root.resolve()
            if resolved in seen:
                continue
            seen.add(resolved)
            for folder,dirs,files in os.walk(root,followlinks=False):
                entries+=len(dirs)+len(files)
                folder=Path(folder)
                if entries>MAX_SCAN_ENTRIES or probed>=MAX_SCAN_FILES:
                    break
                dirs[:]=[d for d in sorted(dirs) if d.lower() not in SKIP_DIRS
                    and not d.startswith(".") and not SENSITIVE_NAME.search(d) and not (folder/d).is_symlink()]
                if len(folder.relative_to(root).parts)>=3:
                    dirs[:]=[]
                for name in sorted(files):
                    if probed>=MAX_SCAN_FILES:
                        break
                    if not LOG_NAME.fullmatch(name) or SENSITIVE_NAME.search(name):
                        continue
                    p=folder/name
                    try:
                        if p.is_symlink() or not p.resolve().is_relative_to(resolved):
                            continue
                        st=p.stat()
                        if not stat.S_ISREG(st.st_mode):
                            continue
                        probed+=1
                        with p.open("rb") as stream:
                            stream.seek(max(0,st.st_size-65536))
                            chunk=stream.read(65536)
                        if b"\x00" in chunk:
                            continue
                        probe=Observer()
                        for line in chunk.decode("utf-8",errors="replace").splitlines():
                            probe.ingest(line)
                        if probe.seq:
                            results.append((p,probe.seq,st.st_mtime))
                    except OSError:
                        continue
        except OSError:
            continue
    return sorted(results,key=lambda r:(r[2],r[1]),reverse=True)

def choose_source(roots):
    candidates=discover(roots)
    print("Compatible console-log candidates (bounded tail probe; not proof of live logging):")
    for i,(p,n,_) in enumerate(candidates,1):
        # repr prevents path control characters from being rendered in the terminal.
        print(f"  {i}. {str(p)!r} — {n} recognized lines in sampled tail")
    if not candidates:
        print("  No compatible file found in the checked directories.")
    print("  P. Paste copied console text (static snapshot, no raw log saved)")
    print("  Q. Exit")
    while True:
        try:
            choice=input("Select source: ").strip().lower()
        except (EOFError,KeyboardInterrupt):
            return None,False
        if choice=="p":
            return None,True
        if choice in {"q",""}:
            return None,False
        if choice.isdecimal() and len(choice)<4 and 1<=int(choice)<=len(candidates):
            return candidates[int(choice)-1][0],False
        print("Choose a listed number, P or Q.")

def import_console(stream,observer):
    total=0
    while True:
        line=stream.readline(MAX_LINE+1)
        if not line or line.strip()=="END_LOG":
            break
        total+=len(line)
        if len(line)>MAX_LINE or total>MAX_IMPORT_CHARS:
            raise ValueError("Import exceeds the bounded console-text limit")
        observer.ingest(line)
    observer.status("Imported console snapshot · not a live file · "+str(observer.seq)+" recognized lines")
    return observer.seq

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    group=parser.add_mutually_exclusive_group()
    group.add_argument("--log",type=Path,help="Existing UTF-8 console log to follow, read-only")
    group.add_argument("--sample",action="store_true",help="Clearly labeled synthetic demonstration")
    group.add_argument("--discover",action="store_true",help="Find compatible console logs and choose a source interactively")
    group.add_argument("--paste",action="store_true",help="Import copied console text into memory only")
    group.add_argument("--stream",action="store_true",help="Read an explicitly supplied console text stream from stdin")
    parser.add_argument("--root",type=Path,action="append",help="Override discovery directories (repeatable)")
    parser.add_argument("--from-start",action="store_true",help="Read existing complete lines before following new ones")
    parser.add_argument("--port",type=int,default=8765)
    parser.add_argument("--quality",action="store_true",help="Evaluate pinned archived source pair once at startup, offline")
    runner=parser.add_mutually_exclusive_group()
    runner.add_argument("--runner-demo",action="store_true",help="Create and verify an offline package using a synthetic brief")
    runner.add_argument("--run-plan",type=Path,help="Prepare an exported approved plan offline after terminal confirmation")
    runner.add_argument("--provider-plan",type=Path,help="Send one authorized text-draft request to an eligible local gateway route")
    parser.add_argument("--gateway",help="Explicit local 9Router HTTP IPv4 URL on port 20128; required with --provider-plan")
    parser.add_argument("--recover-run",help="Import an existing local provider receipt without making a request")
    parser.add_argument("--observed-cooldown",type=int,help="Operator-reported upstream cooldown seconds for --recover-run")
    args=parser.parse_args()
    if args.stream and (args.provider_plan or args.run_plan or args.runner_demo or args.recover_run):
        parser.error("--stream is observer-only; no other stdin confirmation or recovery modes")
    if args.observed_cooldown is not None and not args.recover_run:
        parser.error("--observed-cooldown requires --recover-run")
    if args.recover_run and (args.provider_plan or args.run_plan or args.runner_demo):
        parser.error("Recover prior receipt separately from execution")
    import sqlite3
    from dispatch_ledger import Ledger
    try:
        ledger=Ledger()
        if args.recover_run:
            imported=ledger.recover(args.recover_run,args.observed_cooldown)
            print("Prior receipt imported." if imported else "Prior receipt already recorded.",flush=True)
    except (OSError,ValueError,TypeError,KeyError,sqlite3.Error):
        print("Local dispatch ledger unavailable or invalid receipt. No provider call.",file=sys.stderr)
        print("Check private state directory ownership/mode 0700 and SQLite file mode 0600. Do not delete the ledger.",file=sys.stderr)
        if args.recover_run or args.provider_plan:
            return
        ledger=None
        print("Starting read-only office with dispatch evidence unavailable.",file=sys.stderr)
    if bool(args.gateway)!=bool(args.provider_plan):
        parser.error("--gateway and --provider-plan must be used together")
    if args.root and not args.discover:
        parser.error("--root requires --discover")
    if args.from_start and not (args.log or args.discover):
        parser.error("--from-start requires --log or --discover")
    if args.discover:
        args.log,args.paste=choose_source(args.root or default_roots())
        if not (args.log or args.paste):
            return
        # User explicitly chose this log; include existing lines by default.
        if args.log:
            args.from_start=True
    observer=Observer("sample" if args.sample else "file" if args.log else "imported" if args.paste else "stream" if args.stream else "disconnected")
    stop=threading.Event()
    if args.sample:
        observer.status("Synthetic demonstration · no provider requests")
        for line in SAMPLE:
            observer.ingest(line)
    elif args.paste:
        print("Paste the copied console text below. On a new line type END_LOG and press Enter.",flush=True)
        try:
            count=import_console(sys.stdin,observer)
        except (ValueError,KeyboardInterrupt) as exc:
            print("Import cancelled or exceeded limits.",file=sys.stderr)
            return
        if not count:
            print("No recognized events. Copy timestamped POST / DONE / ERROR lines from the console.",file=sys.stderr)
    elif args.stream:
        threading.Thread(target=stream_console,args=(sys.stdin,observer,stop),daemon=True).start()
    elif args.log:
        follower=FileFollower(args.log,observer,args.from_start)
        def follow():
            while not stop.is_set():
                follower.poll()
                stop.wait(.5)
        threading.Thread(target=follow,daemon=True).start()
    else:
        observer.status("No log selected · restart with --discover, --paste, --log PATH, --stream or --sample")
    quality_report=None
    if args.quality:
        from quality_gate import archive_report
        quality_report=archive_report()
        print("Quality gate: "+quality_report.get("decision","UNAVAILABLE"),flush=True)
    runner_report=None
    if args.runner_demo or args.run_plan:
        from office_runner import load_job, sample_job, run
        try:
            job=sample_job() if args.runner_demo else load_job(args.run_plan)
            if args.run_plan:
                print("Offline preparation only. Exported approval is a snapshot, not current authorization.")
                print("Task: "+repr(job["task"]["title"]))
                if input("Confirm this plan is still approved. Type PREPARE: ").strip()!="PREPARE":
                    print("Cancelled; no run created.")
                    return
            runner_report,folder=run(job)
            print("Local package: "+str(folder),flush=True)
            print("Runner: "+runner_report.get("decision","UNAVAILABLE"),flush=True)
        except (OSError,ValueError,TypeError,EOFError,KeyboardInterrupt):
            print("Run cancelled or invalid job/storage. No provider calls.",file=sys.stderr)
            return
    if args.provider_plan:
        import getpass
        from office_runner import load_job
        from provider_worker import eligible, endpoint, run as provider_run
        try:
            job=load_job(args.provider_plan)
            task,route=eligible(job)
            endpoint(args.gateway)
            print("Task: "+repr(task["title"]))
            print("Requested route: "+route)
            print("One gateway attempt; upstream retries/fallback and actual billing cannot be guaranteed. Verify this exact route is free and available, and gateway fallback to paid routes is disabled. The selected brief will be sent to the provider. Output is untrusted text only.")
            if input("Confirm current approval, free-route policy and one request. Type SEND ONE: ").strip()!="SEND ONE":
                print("Cancelled; no gateway request.")
                return
            key=os.environ.get("ROUTER_API_KEY") or getpass.getpass("Local 9Router gateway key (hidden): ")
            try:
                reservation=ledger.reserve(job)
            except (ValueError,sqlite3.Error) as exc:
                print("Dispatch refused: "+str(exc),file=sys.stderr)
                return
            runner_report,folder=provider_run(job,args.gateway,key)
            ledger.finish(reservation,runner_report)
            del key
            print("Local package: "+str(folder),flush=True)
            print("Runner: "+runner_report.get("decision","UNAVAILABLE"),flush=True)
        except (OSError,ValueError,TypeError,EOFError,KeyboardInterrupt,sqlite3.Error):
            print("Provider run stopped. If an attempt began, upstream usage may have occurred. Check gateway locally; no automatic retry.",file=sys.stderr)
            return
    server=ThreadingHTTPServer(("127.0.0.1",args.port),make_handler(observer,quality_report,runner_report,ledger))
    print(f"Agent Office local monitor: http://127.0.0.1:{server.server_port}/",flush=True)
    print("Read-only browser observer. Ctrl+C to stop. No browser-triggered provider calls.",flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        stop.set()
        server.server_close()

if __name__=="__main__":
    main()
