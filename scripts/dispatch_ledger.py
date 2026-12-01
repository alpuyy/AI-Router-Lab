"""Local persistent dispatch budget, route cooldown and deferred-work registry.
No network calls. A reservation counts against budget even if a process crashes.
"""
from contextlib import closing
import hashlib
import json
import os
import re
import sqlite3
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from office_runner import ROOT, encode
from provider_worker import ROUTES, eligible

DEFAULT=Path.home()/".local"/"state"/"ai-router-lab"
DEFAULT_COOLDOWN=300
MAX_RECORDS=10000

class Ledger:
    def __init__(self,base=DEFAULT):
        self.base=Path(base).expanduser().absolute()
        if self.base.resolve()!=self.base or self.base.is_relative_to(ROOT):
            raise ValueError("Ledger must be outside repo, without linked paths")
        self.base.mkdir(parents=True,exist_ok=True,mode=0o700)
        if os.name=="posix":
            s=self.base.stat()
            if s.st_uid!=os.getuid() or s.st_mode&0o077:
                raise ValueError("Ledger directory must be private (0700)")
        self.path=self.base/"dispatch.sqlite3"
        if self.path.is_symlink():
            raise ValueError("Linked ledger not allowed")
        fd=os.open(self.path,os.O_CREAT|os.O_RDWR,0o600)
        os.close(fd)
        if os.name=="posix" and (self.path.stat().st_uid!=os.getuid() or self.path.stat().st_mode&0o077):
            raise ValueError("Ledger file must be private (0600)")
        with closing(self.connect()) as db, db:
            db.executescript("""
            CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, budget INTEGER NOT NULL, route TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY, task TEXT NOT NULL, route TEXT NOT NULL, started REAL NOT NULL, finished REAL, outcome TEXT NOT NULL, http INTEGER, run_id TEXT UNIQUE, evidence TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS cooldown(route TEXT PRIMARY KEY, until REAL NOT NULL, reason TEXT NOT NULL);
            """)
    def connect(self):
        return sqlite3.connect(self.path,timeout=5)
    @staticmethod
    def identity(job):
        t,route=eligible(job)
        return t,route,hashlib.sha256(encode(job)).hexdigest()
    def _job(self,db,t,route,fingerprint):
        old=db.execute("SELECT fingerprint,budget,route FROM jobs WHERE id=?",(t["id"],)).fetchone()
        if old and old!=(fingerprint,t["requests"],route):
            raise ValueError("Task ID already bound to different approved export")
        if not old:
            db.execute("INSERT INTO jobs VALUES(?,?,?,?)",(t["id"],fingerprint,t["requests"],route))
    def reserve(self,job,clock=None):
        t,route,fingerprint=self.identity(job)
        clock=time.time() if clock is None else clock
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self._job(db,t,route,fingerprint)
            used=db.execute("SELECT count(*) FROM attempts WHERE task=?",(t["id"],)).fetchone()[0]
            if used>=t["requests"]:
                raise ValueError("Task gateway-attempt budget exhausted; no request sent")
            if db.execute("SELECT 1 FROM attempts WHERE route=? AND outcome='reserved'",(route,)).fetchone():
                raise ValueError("Unresolved dispatch reservation on this route; review locally; no request sent")
            cooldown=db.execute("SELECT until FROM cooldown WHERE route=?",(route,)).fetchone()
            if cooldown and cooldown[0]>clock:
                raise ValueError("Route cooling down; no request sent")
            if db.execute("SELECT count(*) FROM attempts").fetchone()[0]>=MAX_RECORDS:
                raise ValueError("Ledger capacity reached; no request sent")
            attempt=uuid.uuid4().hex
            db.execute("INSERT INTO attempts VALUES(?,?,?,?,?,?,?,?,?)",(attempt,t["id"],route,clock,None,"reserved",None,None,"local_reservation"))
            return attempt
    @staticmethod
    def _result(report,route):
        if not isinstance(report,dict) or report.get("executor")!="single_gateway_text_worker" or report.get("requested_route")!=route or report.get("gateway_attempts")!=1 or report.get("status")!="evaluated":
            raise ValueError("Invalid provider receipt")
        run_id=report.get("run_id")
        if not isinstance(run_id,str) or not re.fullmatch(r"provider-[a-zA-Z0-9_-]{1,64}",run_id):
            raise ValueError("Invalid run identifier")
        outcome=report.get("decision")
        if outcome not in ("HOLD","REJECT","DRAFT_RECEIVED"):
            raise ValueError("Invalid outcome")
        status=report.get("http_status")
        if status is not None and (type(status) is not int or not 100<=status<=599):
            raise ValueError("Invalid HTTP status")
        dt=datetime.fromisoformat(report["finished_at"])
        if dt.tzinfo is None:
            raise ValueError("Receipt timestamp must have timezone")
        finished=dt.timestamp()
        if finished>time.time()+300 or finished<0:
            raise ValueError("Receipt timestamp outside permitted range")
        return run_id,outcome,status,finished
    @staticmethod
    def _cooldown(db,route,status,finished,seconds=None):
        if status not in (429,503):
            return
        reason="operator_reported_upstream_429" if seconds is not None else "conservative_http_backoff"
        until=finished+(DEFAULT_COOLDOWN if seconds is None else seconds)
        db.execute("INSERT INTO cooldown VALUES(?,?,?) ON CONFLICT(route) DO UPDATE SET until=excluded.until,reason=excluded.reason WHERE excluded.until>cooldown.until",(route,until,reason))
    def finish(self,attempt,report):
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            old=db.execute("SELECT route,outcome FROM attempts WHERE id=?",(attempt,)).fetchone()
            if not old or old[1]!="reserved":
                raise ValueError("Unknown or already finalized reservation")
            run_id,outcome,status,finished=self._result(report,old[0])
            db.execute("UPDATE attempts SET finished=?,outcome=?,http=?,run_id=?,evidence='local_receipt' WHERE id=?",(finished,outcome,status,run_id,attempt))
            self._cooldown(db,old[0],status,finished)
    def recover(self,run_id,seconds=None):
        # Explicitly import a pre-ledger run; no raw log, account or brief in the API.
        if not re.fullmatch(r"provider-[a-zA-Z0-9_-]{1,64}",run_id):
            raise ValueError("Select a provider run ID, not a path")
        if seconds is not None and (type(seconds) is not int or not 1<=seconds<=3600):
            raise ValueError("Observed cooldown must be 1–3600 seconds")
        folder=self.base/"runs"/run_id
        def read(name):
            p=folder/name
            if p.resolve()!=p or not p.is_file() or p.stat().st_size>262144:
                raise ValueError("Missing, linked or oversized run artifact")
            return p.read_bytes()
        job=json.loads(read("brief.json"))
        t,route,fingerprint=self.identity(job)
        report=json.loads(read("report.json"))
        rid,outcome,status,finished=self._result(report,route)
        if rid!=run_id or (seconds is not None and status not in (429,503)):
            raise ValueError("Receipt mismatch or incompatible cooldown")
        manifest=dict(line.split(maxsplit=1)[::-1] for line in read("SHA256SUMS.txt").decode().splitlines())
        for name in ("brief.json","request-intent.json"):
            if manifest.get(name)!=hashlib.sha256(read(name)).hexdigest():
                raise ValueError("Run artifact integrity mismatch")
        intent=json.loads(read("request-intent.json"))
        if intent.get("route")!=route or intent.get("max_gateway_attempts")!=1:
            raise ValueError("Request intent mismatch")
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self._job(db,t,route,fingerprint)
            old=db.execute("SELECT task,route FROM attempts WHERE run_id=?",(rid,)).fetchone()
            if old:
                if old!=(t["id"],route):
                    raise ValueError("Run ID already used")
                return False
            if db.execute("SELECT count(*) FROM attempts").fetchone()[0]>=MAX_RECORDS:
                raise ValueError("Ledger capacity reached")
            db.execute("INSERT INTO attempts VALUES(?,?,?,?,?,?,?,?,?)",(uuid.uuid4().hex,t["id"],route,finished,finished,outcome,status,rid,"operator_imported_receipt"))
            self._cooldown(db,route,status,finished,seconds)
        return True
    def snapshot(self,clock=None):
        clock=time.time() if clock is None else clock
        with closing(self.connect()) as db, db:
            db.execute("BEGIN")
            routes=[]
            for candidate,route in ROUTES.items():
                cd=db.execute("SELECT until,reason FROM cooldown WHERE route=?",(route,)).fetchone()
                pending=db.execute("SELECT count(*) FROM attempts WHERE route=? AND outcome='reserved'",(route,)).fetchone()[0]
                last=db.execute("SELECT outcome,http FROM attempts WHERE route=? ORDER BY started DESC LIMIT 1",(route,)).fetchone()
                state="unresolved" if pending else "cooldown" if cd and cd[0]>clock else "review_required" if last else "unknown"
                routes.append({"candidate":candidate,"route":route,"state":state,"remaining_seconds":max(0,int(cd[0]-clock+0.999)) if cd else 0,"reason":cd[1] if cd else None,"last_http":last[1] if last else None})
            rows=db.execute("""SELECT j.id,j.route,j.budget,count(a.id),
            (SELECT outcome FROM attempts WHERE task=j.id ORDER BY started DESC LIMIT 1)
            FROM jobs j LEFT JOIN attempts a ON a.task=j.id GROUP BY j.id ORDER BY max(a.started) DESC LIMIT 100""").fetchall()
            jobs=[{"task_id":i,"route":r,"budget":b,"used":u,"last_outcome":o,"state":"budget_exhausted" if u>=b else "review_required"} for i,r,b,u,o in rows]
            totals=db.execute("SELECT count(*),coalesce(sum(budget),0) FROM jobs").fetchone()
            used=db.execute("SELECT count(*) FROM attempts").fetchone()[0]
            timeline=[{"task_id":task,"route":route,"at":datetime.fromtimestamp(at,timezone.utc).isoformat(),"outcome":outcome,"http_status":http,"evidence":evidence}
                for task,route,at,outcome,http,evidence in db.execute("SELECT task,route,coalesce(finished,started),outcome,http,evidence FROM attempts ORDER BY coalesce(finished,started) DESC,id DESC LIMIT 40")]
            return {"status":"available","routes":routes,"jobs":jobs,"total_jobs":totals[0],"total_budget":totals[1],"total_attempts":used,"timeline":timeline,"message":"Local ledger only. Cooldown expiry is not availability. No scheduled retry, automatic dispatch or upstream billing guarantee."}
