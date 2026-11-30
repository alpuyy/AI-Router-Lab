#!/usr/bin/env python3
"""Deterministic offline job-package runner. Never execute task text or generated code."""
import hashlib
import json
import os
import re
import stat
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
AGENTS={"auto","particle","pickle","flint","nemotron","gemini"}
MAX_JOB=65536
FILES=("brief.json","implementation-plan.md","acceptance-checklist.json","handoff.json")
def now():
    return datetime.now(timezone.utc).isoformat()

def validate(job):
    if not isinstance(job,dict) or set(job)!={"schema_version","task","recipe","evidence_kind"} or job["schema_version"]!=1 or job["recipe"]!="offline_job_package" or job["evidence_kind"] not in ("operator_exported","synthetic_demo"):
        raise ValueError("Unsupported job envelope")
    t=job["task"]
    if not isinstance(t,dict) or set(t)!={"id","title","description","agent","priority","requests","minutes","status"} or t["status"]!="approved":
        raise ValueError("Exported approved plan required")
    if not isinstance(t["id"],str) or not re.fullmatch(r"[a-zA-Z0-9-]{1,64}",t["id"]):
        raise ValueError("Invalid task identifier")
    for key,limit in (("title",100),("description",4000)):
        if not isinstance(t[key],str) or not t[key].strip() or len(t[key])>limit or "\x00" in t[key]:
            raise ValueError("Invalid task text")
    if t["agent"] not in AGENTS or t["priority"] not in ("low","normal","high"):
        raise ValueError("Invalid candidate or priority")
    for k in ("requests","minutes"):
        if type(t[k]) is not int or not 1<=t[k]<=30:
            raise ValueError("Invalid planned budget")
    return t

def load_job(path):
    p=Path(path)
    if p.is_symlink() or not p.is_file() or not stat.S_ISREG(p.stat().st_mode):
        raise ValueError("Select a regular job JSON file")
    with p.open("rb") as stream:
        data=stream.read(MAX_JOB+1)
    if len(data)>MAX_JOB:
        raise ValueError("Job file too large")
    job=json.loads(data)
    validate(job)
    if job["evidence_kind"]!="operator_exported":
        raise ValueError("Use --runner-demo for synthetic demonstration")
    return job

def sample_job():
    return {"schema_version":1,"recipe":"offline_job_package","evidence_kind":"synthetic_demo",
            "task":{"id":"demo","title":"Prepare a dashboard implementation brief",
            "description":"Plan a responsive dashboard with accessible navigation and independent acceptance checks.",
            "agent":"particle","priority":"normal","requests":5,"minutes":5,"status":"approved"}}

def encode(value):
    return (json.dumps(value,ensure_ascii=False,indent=2,sort_keys=True)+"\n").encode("utf-8")

def private_write(folder,name,data):
    # Exclusive create; no overwriting even on a repeated job.
    with os.fdopen(os.open(folder/name,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),"wb") as stream:
        stream.write(data)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def verify_package(folder,job):
    """Independent read-back checks; no task-specific software acceptance is claimed."""
    expected=set(FILES)|{"SHA256SUMS.txt"}
    checks=[]
    def check(name,ok):
        checks.append({"name":name,"status":"pass" if ok else "fail"})
    check("Expected artifact set", {p.name for p in folder.iterdir()}==expected)
    try:
        manifest=(folder/"SHA256SUMS.txt").read_text(encoding="utf-8")
        actual="".join(f"{digest((folder/name).read_bytes())}  {name}\n" for name in FILES)
        check("Artifact checksum verification",manifest==actual)
        brief=json.loads((folder/"brief.json").read_text(encoding="utf-8"))
        check("Approved brief preserved",brief==job)
        checklist=json.loads((folder/"acceptance-checklist.json").read_text(encoding="utf-8"))
        check("No fabricated acceptance",checklist["task_acceptance"]=="unknown" and all(x["status"]=="unknown" for x in checklist["checks"]))
        handoff=json.loads((folder/"handoff.json").read_text(encoding="utf-8"))
        check("No model execution claimed",handoff["provider_requests"]==0 and handoff["executor"]=="deterministic_local" and handoff["state"]=="human_review_required")
    except (OSError,ValueError,KeyError,TypeError):
        check("Read-back validation",False)
    return checks

def run(job,base=None):
    t=validate(job)
    start=time.monotonic()
    deadline=start+t["minutes"]*60
    base=Path(base) if base is not None else Path.home()/".local"/"state"/"ai-router-lab"/"runs"
    # Store outside the repository, with private permissions and a unique new directory.
    base=base.expanduser().absolute()
    if base.resolve().is_relative_to(ROOT) or base.is_symlink():
        raise ValueError("Run directory must be outside repository and not a symbolic link")
    base.mkdir(parents=True,exist_ok=True,mode=0o700)
    if os.name=="posix":
        st=base.stat()
        if st.st_uid!=os.getuid() or st.st_mode & 0o077:
            raise ValueError("Run directory must be owned by current user with mode 0700")
    folder=Path(tempfile.mkdtemp(prefix="run-",dir=base))
    started=now()
    def remaining():
        if time.monotonic()>=deadline:
            raise TimeoutError("Offline package deadline exceeded")
    try:
        artifacts={
            "brief.json":encode(job),
            "implementation-plan.md":("# Implementation preparation\n\n"
                "This is a deterministic preparation template, not an AI-generated implementation.\n\n"
                "1. Review the approved brief in brief.json.\n"
                "2. Resolve the model/client route and verify free-tier eligibility.\n"
                "3. Establish isolated workspace, baseline and independent acceptance tests.\n"
                "4. Request separate execution authorization before any provider call.\n"
                "5. Review candidate, run independent tests and require human review.\n"),
            "acceptance-checklist.json":encode({"task_acceptance":"unknown","checks":[
                {"name":"Task-specific acceptance criteria","status":"unknown"},
                {"name":"Independent functional verification","status":"unknown"},
                {"name":"Regression verification","status":"unknown"},
                {"name":"Human review","status":"unknown"}]}),
            "handoff.json":encode({"executor":"deterministic_local","provider_requests":0,
                "candidate":t["agent"],"state":"human_review_required",
                "note":"Preparation package only. No model output, application code or task-specific tests."}),
        }
        for name in FILES:
            remaining()
            data=artifacts[name]
            private_write(folder,name,data.encode("utf-8") if isinstance(data,str) else data)
        remaining()
        manifest="".join(f"{digest((folder/name).read_bytes())}  {name}\n" for name in FILES)
        private_write(folder,"SHA256SUMS.txt",manifest.encode())
        checks=verify_package(folder,job)
        remaining()
        decision="PACKAGE_VERIFIED" if all(x["status"]=="pass" for x in checks) else "PACKAGE_REJECTED"
        report={"status":"evaluated","run_id":folder.name,"evidence_kind":job["evidence_kind"],
            "executor":"deterministic_local","candidate":t["agent"],"decision":decision,
            "provider_requests":0,"planned_requests":t["requests"],"planned_minutes":t["minutes"],
            "elapsed_ms":round((time.monotonic()-start)*1000),"started_at":started,"finished_at":now(),
            "artifacts":[*FILES,"SHA256SUMS.txt"],"checks":checks,"task_acceptance":"unknown",
            "message":"Offline preparation package only. No model output, source code execution or software acceptance."}
        private_write(folder,"report.json",encode(report))
        return report,folder
    except (OSError,ValueError,TimeoutError):
        # Preserve any partial artifacts for inspection, never claim success.
        return {"status":"unavailable","message":"Package failed or exceeded deadline. Partial local artifacts may remain; no provider calls."},folder
