#!/usr/bin/env python3
"""Offline, fixed archived-source diagnostic gate. Never execute arbitrary uploaded code."""
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
CHECKS=(
    "initialization without exception",
    "submit handler registered",
    "create task via form submit",
    "createTask with explicit task object",
    "status-only filter includes matching task",
    "priority-only filter includes matching task",
    "explicit combined filter predicate",
    "global statistics preserved after filtering",
    "seeded task update",
    "seeded task deletion",
    "theme toggles and persists",
)
HARNESS="experiments/nemotron-nv01-logic-check.cjs"
HARNESS_BLOB="40c3c362c83e1089791b734b02c29b02ef4921cb"
COMMON={
    "index.html":"3f4373f09bec58a8f430d34d67f3746673f121975419f93eba0ff21eb16064b2",
    "style.css":"4f0559a50f62764b0a8de33ae8db1cc08c8ad2b87b873e565273a1192b8ab3d2",
}
ARCHIVES={
    "NV-01":("benchmarks/multi-file/nemotron-lightning-nvidia",{**COMMON,"script.js":"a2c1cada5f1a72bf9f7921b577871bc3a31e31611fef74f20b7861a26299dafb"}),
    "NV-02":("benchmarks/remediation/nemotron-nv02",{**COMMON,"script.js":"5653d48e5ae949ec534fb293bd3fcf4b804d4caa3b7fd334bea713c756929671"}),
}
STATES={"pass","fail","unknown"}

def checked_bytes(relative):
    p=ROOT/relative
    if p.resolve()!=p or not p.is_file():
        raise ValueError("Missing or linked archive resource")
    if p.stat().st_size>2*1024*1024:
        raise ValueError("Archive resource exceeds size limit")
    return p.read_bytes()

def verified_source(name):
    folder,hashes=ARCHIVES[name]
    files={filename:checked_bytes(f"{folder}/{filename}") for filename in hashes}
    if any(hashlib.sha256(files[k]).hexdigest()!=digest for k,digest in hashes.items()):
        raise ValueError("Archive integrity mismatch")
    return files["script.js"]

def verified_harness():
    data=checked_bytes(HARNESS)
    digest=hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
    if digest!=HARNESS_BLOB:
        raise ValueError("Reviewed harness integrity mismatch")
    return data

def parse_harness(stdout,returncode):
    """Fail closed if names, totals or exit status do not match the known contract."""
    found={}
    summaries=[]
    for line in stdout.splitlines():
        if line.startswith(("PASS ","FAIL ")):
            status,name=line.split(" ",1)
            name=name.split(" — ",1)[0]
            if name not in CHECKS or name in found:
                raise ValueError("Unexpected or duplicate diagnostic check")
            found[name]=status.lower()
        match=re.fullmatch(r"(\d+)/(\d+) checks passed; (\d+) failed\. Diagnostic VM stubs, not browser E2E\.",line)
        if match:
            summaries.append(tuple(map(int,match.groups())))
    passed=sum(v=="pass" for v in found.values())
    failed=sum(v=="fail" for v in found.values())
    if set(found)!=set(CHECKS) or summaries!=[(passed,len(CHECKS),failed)] or returncode!=(1 if failed else 0):
        raise ValueError("Incomplete or inconsistent diagnostic output")
    return found

def evaluate(baseline,candidate):
    """Compare individual check states, not totals. Unknown blocks acceptance."""
    if set(baseline)!=set(candidate) or not baseline:
        raise ValueError("Check sets must be identical and nonempty")
    if any(v not in STATES for v in [*baseline.values(),*candidate.values()]):
        raise ValueError("Invalid check state")
    regressions=[k for k in baseline if baseline[k]=="pass" and candidate[k]=="fail"]
    unverified=[k for k in baseline if baseline[k]=="pass" and candidate[k]=="unknown"]
    recovered=[k for k in baseline if baseline[k]=="fail" and candidate[k]=="pass"]
    failed=[k for k,v in candidate.items() if v=="fail"]
    unknown=[k for k,v in candidate.items() if v=="unknown"]
    decision="REJECT" if failed else "HOLD" if unknown else "PASS"
    return {"decision":decision,"regressions":regressions,"unverified_previous_passes":unverified,
            "recovered":recovered,"failed":failed,"unknown":unknown,
            "rows":[{"name":k,"baseline":baseline[k],"candidate":candidate[k]} for k in baseline]}

def run_archive(name,node,harness):
    results={"archive integrity":"unknown","JavaScript syntax":"unknown",**dict.fromkeys(CHECKS,"unknown"),
             "independent browser acceptance":"unknown"}
    try:
        source=verified_source(name)
    except (OSError,ValueError):
        results["archive integrity"]="fail"
        return results,"Archive integrity check failed; execution skipped."
    results["archive integrity"]="pass"
    # The harness and source are pinned reviewed artifacts. Node vm is NOT a security sandbox.
    # No arbitrary path or test command is accepted. No gateway credentials inherited.
    env={"PATH":os.defpath,"LANG":"C.UTF-8","LC_ALL":"C.UTF-8"}
    try:
        with tempfile.TemporaryDirectory(prefix="office-quality-") as d:
            work=Path(d)
            (work/"script.js").write_bytes(source)
            (work/"check.cjs").write_bytes(harness)
            syntax=subprocess.run([node,"--check","script.js"],cwd=work,env=env,
                capture_output=True,text=True,encoding="utf-8",errors="replace",timeout=10)
            results["JavaScript syntax"]="pass" if syntax.returncode==0 else "fail"
            if syntax.returncode:
                return results,"Syntax failed; functional checks skipped."
            run=subprocess.run([node,"check.cjs","script.js"],cwd=work,env=env,
                capture_output=True,text=True,encoding="utf-8",errors="replace",timeout=15)
            results.update(parse_harness(run.stdout,run.returncode))
    except (OSError,subprocess.TimeoutExpired,ValueError):
        return results,"Diagnostic runner unavailable, timed out or returned incomplete results."
    return results,"Pinned source evaluated with the original diagnostic VM harness."

def archive_report():
    names=("NV-01","NV-02")
    node=shutil.which("node")
    if not node:
        return {"status":"unavailable","message":"Node.js not available. No model or code execution performed."}
    try:
        harness=verified_harness()
    except (OSError,ValueError):
        return {"status":"unavailable","message":"Reviewed harness integrity check failed. No diagnostic execution performed."}
    baseline,bnote=run_archive(names[0],node,harness)
    candidate,cnote=run_archive(names[1],node,harness)
    report=evaluate(baseline,candidate)
    return {"status":"evaluated","scope":"Pinned historical archives only",
            "baseline":names[0],"candidate":names[1],
            "baseline_passed":sum(baseline[k]=="pass" for k in CHECKS),
            "candidate_passed":sum(candidate[k]=="pass" for k in CHECKS),
            "diagnostic_total":len(CHECKS),"baseline_note":bnote,"candidate_note":cnote,
            "limitations":"Diagnostic VM stubs, not browser E2E. Browser acceptance remains unknown. No automatic rollback, dispatch or merge.",
            **report}

if __name__=="__main__":
    report=archive_report()
    print(json.dumps(report,indent=2,ensure_ascii=False))
    raise SystemExit(0 if report.get("decision")=="PASS" else 2)
