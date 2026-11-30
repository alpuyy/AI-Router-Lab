#!/usr/bin/env python3
"""One-time, checked NV-03 archive import; never runs a model or pushes Git."""
import argparse
import hashlib
import json
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
ZIP_SHA="4697d7a6c6d847d0c687437cb1f1fbbefa836c1199dfca59e2d74aa8b83d21a9"
NAMES=json.loads(r'''["benchmarks/remediation/nemotron-nv03/index.html","benchmarks/remediation/nemotron-nv03/style.css","benchmarks/remediation/nemotron-nv03/script.js","experiments/nemotron-nv03-changes.diff","screenshots/evidence/nv03-remediation-duration.png","screenshots/evidence/nv03-usage-before.png","screenshots/evidence/nv03-usage-after.png","benchmarks/remediation/NV03-SHA256SUMS.txt","screenshots/evidence/NV03-SHA256SUMS.txt","experiments/nemotron-nv03-review.md"]''')
RULES=json.loads(r'''{"datasets/remediation_benchmarks.csv":[["~0.00,archived_sha256\n","~0.00,archived_sha256\nNV-03,NV-02,2026-11-30,nvidia/nvidia/nemotron-3.5-lightning-30b-a3b,Codex via 9Router,0.172.0,explicit_qa_feedback,163,codex_worked_for,7,,11,,,899,151,139,operator_create_and_edit_failed_12_pending,regression_rejected,gateway_daily_delta_conditional,,,,10,308566,0,11111,319677,~0.00,archived_sha256\n"]],"README.md":[["NV-03 is a planned feedback-guided follow-up, not a controlled comparison of model learning.","NV-03 feedback-guided remediation (163 s) regressed task creation; operator also reported edit failure, with 12 browser checks pending. Syntax passed, but init() was not invoked. Search HTML was not wired; CSS unchanged. No comparable diagnostic score or causal learning claim. Manual remediation series closed."],["[NV-03 protocol](experiments/nv03-remediation-protocol.md).","[NV-03 protocol](experiments/nv03-remediation-protocol.md) · [NV-03 review](experiments/nemotron-nv03-review.md) · [Rejected source](benchmarks/remediation/nemotron-nv03/)."],["six curated archived checkpoints through NV-02","seven curated archived checkpoints through NV-03"],["NV-03 operator-reported regression is not yet included in the public archive; further manual screening is deferred.","NV-03 is archived as a rejected candidate; further manual screening is deferred."],["NV-02 adds one separate remediation version (three source files, three screenshots): 12 generation applications, one remediation version, 29 source files and 22 evidence screenshots overall.","NV-02 and NV-03 add two separate remediation versions (six source files, six screenshots): 12 generation applications, two remediation versions, 32 source files and 25 evidence screenshots overall."]],"ROADMAP.md":[["- [x] NV-03 feedback-guided attempt performed; operator reports Add Task regression, archive integration pending\n- [ ] Archive NV-03 separately when convenient; defer additional manual screening","- [x] NV-03 feedback-guided attempt archived: 163 s, creation regression and edit failure operator-reported; 12 browser checks pending; no comparable diagnostic score\n- [x] Close manual Nemotron remediation series; preserve NV-01, NV-02 and rejected NV-03"]],"CHANGELOG.md":[["# Changelog\n","# Changelog\n\n## Unreleased — NV-03 archive closure\n\n- Preserve rejected NV-03 source, diff, review, three evidence screenshots and two checksum manifests.\n- Record guided remediation regression and conditional usage deltas in the separate dataset, dashboard and historical Office replay. No new diagnostic score or full acceptance claim.\n- Preserve NV-01/NV-02 and Smart-coding V2; close manual remediation screening.\n"]],"experiments/nv03-remediation-protocol.md":[["Prepared 30 November 2026; planned, no result yet.","Prepared 30 November 2026; executed, rejected candidate. See [NV-03 review](nemotron-nv03-review.md) for observed results and incomplete acceptance."]],"experiments/nemotron-nv02-review.md":[["Dashboard integration records a partial remediation; NV-03 remains planned.","Dashboard integration records a partial remediation. Subsequent [NV-03](nemotron-nv03-review.md) regressed task creation; this baseline remains unchanged."]],"docs/agent-office.md":[["six curated research checkpoints (BP-03, OR-01, OR-02, OR-03, NV-01, NV-02)","seven curated research checkpoints (BP-03, OR-01, OR-02, OR-03, NV-01, NV-02, NV-03)"],["NV-03 is excluded pending archive.","NV-03 is included as an operator-reported regression checkpoint; no new diagnostic score is claimed."]],"docs/advanced-coding-v1.md":[["NV-03 operator reported creation regression; archive pending.","NV-03 operator-reported creation regression is archived; diagnostic score unknown."]],"docs/dashboard.md":[["NV-03 is planned; no full browser acceptance or model-learning claim.","NV-03 records rejected guided remediation (163 s), operator-reported creation regression and edit failure, 12 pending browser checks, conditional usage deltas and three further screenshots. No comparable diagnostic score, full browser acceptance or model-learning claim."],["six curated records through NV-02","seven curated records through NV-03"],["twelve SHA-256 manifests","fourteen SHA-256 manifests"],["twenty-two evidence screenshots","twenty-five evidence screenshots"]],"docs/quality-gate.md":[["NV-03 remains unarchived and is not run.","NV-03 is archived as a rejected candidate with operator-reported creation regression and edit failure. It is shown separately in the Quality Lab as historical evidence, not executed by the pinned NV-01/NV-02 diagnostic gate. No comparable NV-03 diagnostic score is asserted."]],"office/index.html":[["Curated checkpoints through NV-02.","Curated checkpoints through NV-03."],[" NV-03 archive pending."," NV-03 records operator-reported regression."]],"office/checkpoints.js":[["evidence:\"experiments/nemotron-nv02-review.md\"}\n];","evidence:\"experiments/nemotron-nv02-review.md\"},\n{id:\"NV-03\",station:\"nemotron\",title:\"Guided remediation regression\",route:\"Codex + 9Router · NVIDIA NIM\",status:\"Rejected candidate\",tone:\"bad\",room:\"QA lab\",duration:\"163 s · Codex Worked for\",qa:\"Operator browser: creation and edit fail; 12 pending\",detail:\"Creation regressed relative to NV-02. Syntax passes; init() missing invocation. No comparable diagnostic score. Archives preserved.\",evidence:\"experiments/nemotron-nv03-review.md\"}\n];"]],"office/replay.js":[["record?.id===\"NV-01\"","[\"NV-01\",\"NV-03\"].includes(record?.id)"]],"scripts/test_office.cjs":[["assert.equal(data.records.length,6);","assert.equal(data.records.length,7);\nassert.equal(replay.snapshot(data.records,6).latest.nemotron.id,\"NV-03\");"],["assert.equal(replay.next(5,6,1),5);","assert.equal(replay.next(6,7,1),6);"],["assert.throws(()=>replay.snapshot(data.records,6),RangeError);","assert.throws(()=>replay.snapshot(data.records,7),RangeError);"],["assert.equal(nodes.feed.children.length,6);","assert.equal(nodes.feed.children.length,7);"],["tick();assert.equal(nodes.position.textContent,\"6 / 6\");assert.equal(tick,null);","tick();assert.equal(nodes.position.textContent,\"6 / 7\");\ntick();assert.equal(nodes.position.textContent,\"7 / 7\");assert.equal(tick,null);"]],"scripts/build_pages.py":[["    \"screenshots/evidence/nv02-usage-today.png\",","    \"screenshots/evidence/nv02-usage-today.png\",\n    \"screenshots/evidence/nv03-remediation-duration.png\",\n    \"screenshots/evidence/nv03-usage-before.png\",\n    \"screenshots/evidence/nv03-usage-after.png\","],["    verify_manifest(\"screenshots/evidence/NV02-SHA256SUMS.txt\")","    verify_manifest(\"screenshots/evidence/NV02-SHA256SUMS.txt\")\n    verify_manifest(\"benchmarks/remediation/NV03-SHA256SUMS.txt\")\n    verify_manifest(\"screenshots/evidence/NV03-SHA256SUMS.txt\")"],["twelve manifests verified","fourteen manifests verified"]],"index.html":[["NV-03 target is 11/11 (if compatible) plus independent feature checks, not a result.","NV-03 was attempted and rejected. Its browser observations are separate from the diagnostic scores above."],["NV-03 planned protocol ↗","NV-03 protocol ↗"],["<noscript>","<section id=\"nv03\"><div class=\"section-head\"><div><p class=\"eyebrow\">REMEDIATION CLOSURE</p><h2>NV-03 · Guided repair rejected</h2></div></div><p>163 s · Operator reported Add Task and Edit Task fail; 12 browser checks pending. Creation regression relative to NV-02; no comparable diagnostic score. Static review: syntax passes, init() not invoked, search not wired, CSS unchanged.</p><p>Before/after delta: 10 requests, 308,566 input, 0 additional cached, 11,111 output, 319,677 input + output. Attribution conditional on interval isolation; actual billing unknown. Preserve all three versions; no further manual repair planned.</p><figure class=\"panel\" style=\"margin:16px 0\"><img src=\"screenshots/evidence/nv03-remediation-duration.png\" alt=\"NV-03 duration: 2m 43s\" loading=\"lazy\" style=\"width:100%;height:auto;border-radius:8px\"><figcaption>NV-03 duration: 163 s</figcaption></figure>\n<figure class=\"panel\" style=\"margin:16px 0\"><img src=\"screenshots/evidence/nv03-usage-before.png\" alt=\"NV-03 before usage snapshot\" loading=\"lazy\" style=\"width:100%;height:auto;border-radius:8px\"><figcaption>Before: 127 requests; daily counters</figcaption></figure>\n<figure class=\"panel\" style=\"margin:16px 0\"><img src=\"screenshots/evidence/nv03-usage-after.png\" alt=\"NV-03 after usage snapshot\" loading=\"lazy\" style=\"width:100%;height:auto;border-radius:8px\"><figcaption>After: 137 requests; daily counters</figcaption></figure><div class=\"actions\"><a href=\"https://github.com/alpuyy/AI-Router-Lab/blob/main/experiments/nemotron-nv03-review.md\">NV-03 review ↗</a><a href=\"https://github.com/alpuyy/AI-Router-Lab/tree/main/benchmarks/remediation/nemotron-nv03\">Rejected source ↗</a></div></section>\n<noscript>"]],"office/quality.html":[["</main><footer>","<section class=\"replay\"><p class=\"eyebrow\">SEPARATE ARCHIVED BROWSER EVIDENCE</p><h2>NV-03 · Rejected candidate</h2><p>Operator reported Add Task and Edit Task failed; 12 checks pending. Creation regressed relative to NV-02. Static review found missing init() invocation. No comparable diagnostic score. This observation is not a result of the pinned NV-01/NV-02 gate above.</p></section></main><footer>"]],"scripts/test_dashboard.cjs":[["  const error = await boot(true);","  const nv03 = fs.readFileSync(path.join(root,\"datasets/remediation_benchmarks.csv\"),\"utf8\").trim().split(\"\\n\")[2].split(\",\");\n  check(\"NV-03 archived rejection\", [nv03[0],nv03[1],nv03[7],nv03[10],nv03[18],nv03[29]], [\"NV-03\",\"NV-02\",\"163\",\"\",\"regression_rejected\",\"archived_sha256\"]);\n  check(\"NV-03 conditional interval\", [nv03[23],nv03[24],nv03[25],nv03[26],nv03[27]], [\"10\",\"308566\",\"0\",\"11111\",\"319677\"]);\n  check(\"NV-03 evidence\", [\"nv03-remediation-duration.png\",\"nv03-usage-before.png\",\"nv03-usage-after.png\"].every(name=>html.includes('src=\"screenshots/evidence/'+name+'\"')&&fs.existsSync(path.join(root,\"screenshots/evidence\",name))), true);\n  const error = await boot(true);"]]}''')
def git(*args):
    return subprocess.check_output(["git",*args],cwd=ROOT,text=True).strip()
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive",type=Path)
    args=parser.parse_args()
    archive=args.archive.expanduser().resolve()
    if not archive.is_file() or archive.stat().st_size!=437740:
        raise ValueError("Select the original NV03-Nemotron-final-archive.zip")
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=ZIP_SHA:
        raise ValueError("Archive digest mismatch")
    allowed=""
    if archive.parent==ROOT and archive.name=="NV03-Nemotron-final-archive.zip":
        allowed="?? "+archive.name
    if any(line!=allowed for line in git("status","--porcelain","--untracked-files=all").splitlines() if line):
        raise ValueError("Working tree is not clean (except the original transfer ZIP). No files changed.")
    with zipfile.ZipFile(archive) as z:
        if sorted(z.namelist())!=sorted(NAMES) or z.testzip() is not None:
            raise ValueError("Archive entries or CRC mismatch")
        content={name:z.read(name) for name in NAMES}
    for manifest in ("benchmarks/remediation/NV03-SHA256SUMS.txt","screenshots/evidence/NV03-SHA256SUMS.txt"):
        for line in content[manifest].decode().splitlines():
            digest,name=line.split(maxsplit=1)
            if hashlib.sha256(content[name]).hexdigest()!=digest:
                raise ValueError("Manifest mismatch")
    # Preflight every path and replacement before any write.
    for name in NAMES:
        p=ROOT/name
        if p.resolve()!=p or p.exists():
            raise ValueError("Existing or linked destination: "+name)
    updates={}
    for name,rules in RULES.items():
        p=ROOT/name
        if p.resolve()!=p or not p.is_file():
            raise ValueError("Missing or linked tracked file: "+name)
        text=p.read_bytes().decode("utf-8")
        for old,new in rules:
            if text.count(old)!=1:
                raise ValueError("Unexpected repository content: "+name)
            text=text.replace(old,new,1)
        updates[name]=text.encode()
    # Preserve archived source/evidence exactly; update only review status metadata.
    review="experiments/nemotron-nv03-review.md"
    content[review]=content[review].replace(b"Archive prepared locally; remote commit not yet made.",b"Archive preserved separately; see repository history for publication.")
    for name,data in content.items():
        p=ROOT/name
        p.parent.mkdir(parents=True,exist_ok=True)
        with p.open("xb") as stream:
            stream.write(data)
    for name,data in updates.items():
        (ROOT/name).write_bytes(data)
    print("Six NV-03 checksums verified. Running existing offline CI checks; no model requests.",flush=True)
    subprocess.run(["node","scripts/test_dashboard.cjs"],cwd=ROOT,check=True)
    subprocess.run([sys.executable,"scripts/build_pages.py"],cwd=ROOT,check=True)
    subprocess.run(["git","add","--",*NAMES,*updates],cwd=ROOT,check=True)
    print("NV-03 imported and staged. Review git diff --cached --stat, then commit and push. ZIP retained until you remove it.")
if __name__=="__main__":
    try:
        main()
    except (OSError,ValueError,KeyError,zipfile.BadZipFile,subprocess.CalledProcessError) as e:
        print("Import stopped: "+str(e),file=sys.stderr)
        print("If a check failed after writing, inspect git status; files are retained, not automatically deleted.",file=sys.stderr)
        raise SystemExit(1)
