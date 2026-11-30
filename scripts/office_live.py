#!/usr/bin/env python3
"""Local-only 9Router console-file observer. No provider calls or raw log publication."""
import argparse
import collections
import json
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
    "/": ("office/local.html", "text/html; charset=utf-8"),
    "/office.css": ("office/office.css", "text/css; charset=utf-8"),
    "/local.js": ("office/local.js", "text/javascript; charset=utf-8"),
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

    def reset_source(self):
        # A file replacement breaks any possible correlation.
        with self.lock:
            self.pending.clear()

    def status(self, value):
        with self.lock:
            self.source_status = value

    def emit(self, clock, kind, station, label, **extra):
        self.seq += 1
        event = {"schema_version":"0.1", "event_id":f"local-{self.seq}", "sequence":self.seq,
                 "clock":clock, "timestamp_utc":None, "trace_id":None,
                 "source":"9router_console_file", "evidence_kind":"observed" if self.mode=="file" else "simulated",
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

    def snapshot(self):
        with self.lock:
            return {"mode":self.mode,"source_status":self.source_status,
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

    def poll(self):
        try:
            with self.path.open("rb") as f:
                stat=__import__("os").fstat(f.fileno())
                identity=(stat.st_dev,stat.st_ino)
                if self.identity != identity or stat.st_size < self.offset:
                    first=self.identity is None
                    self.identity=identity
                    self.offset=stat.st_size if first and not self.from_start else 0
                    self.buffer=b""
                    self.discard=False
                    self.observer.reset_source()
                    if self.offset:
                        f.seek(self.offset-1)
                        self.discard=f.read(1)!=b"\n"
                f.seek(self.offset)
                data=f.read(262144)
                self.offset+=len(data)
            with self.observer.lock:
                self.observer.last_read=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
                self.observer.source_status="File readable · waiting for new lines"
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
            self.observer.status("Log file unavailable · check selected path or permissions")

def make_handler(observer):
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
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    group=parser.add_mutually_exclusive_group()
    group.add_argument("--log",type=Path,help="Existing UTF-8 console log to follow, read-only")
    group.add_argument("--sample",action="store_true",help="Clearly labeled synthetic demonstration")
    parser.add_argument("--from-start",action="store_true",help="Read existing complete lines before following new ones")
    parser.add_argument("--port",type=int,default=8765)
    args=parser.parse_args()
    if args.from_start and not args.log:
        parser.error("--from-start requires --log")
    observer=Observer("sample" if args.sample else "file" if args.log else "disconnected")
    stop=threading.Event()
    if args.sample:
        observer.status("Synthetic demonstration · no provider requests")
        for line in SAMPLE:
            observer.ingest(line)
    elif args.log:
        follower=FileFollower(args.log,observer,args.from_start)
        def follow():
            while not stop.is_set():
                follower.poll()
                stop.wait(.5)
        threading.Thread(target=follow,daemon=True).start()
    else:
        observer.status("No log selected · restart with --log PATH or --sample")
    server=ThreadingHTTPServer(("127.0.0.1",args.port),make_handler(observer))
    print(f"Agent Office local monitor: http://127.0.0.1:{server.server_port}/",flush=True)
    print("Read-only observer. Ctrl+C to stop. No API keys or provider calls.",flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        stop.set()
        server.server_close()

if __name__=="__main__":
    main()
