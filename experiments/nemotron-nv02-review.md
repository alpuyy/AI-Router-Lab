# NV-02 — Blind remediation of NV-01

30 November 2026 (WIB). Requested route `nvidia/nvidia/nemotron-3.5-lightning-30b-a3b` through Codex 0.172.0 and 9Router. Parent source archived at 7ea7001; protocol at d552c54. First remediation attempt, separate workspace. Codex Worked for 102 s. Screenshot shows the agent identifying the unbound creation variables and applying parameter destructuring. It says the variables are undefined, but the original runtime throws ReferenceError. The screenshot ends before the promised verification; no completed agent self-test report shown. Same-route trial, not evidence of model learning.

## Source comparison

All three uploaded NV-02 files are retained byte-for-byte. Compared against the original NV-01 archive, whose three source digests match the published manifest: HTML and CSS are identical; JS changes exactly one line, `function createTask(task) {` to `function createTask({ title, priority, status }) {`. Physical newline count unchanged (887 total). See separate diff. Original NV-01 never modified.

## Independent regression results

Node 22.16.0 syntax check passes. Original diagnostic harness rerun against both original and repaired source using its path argument (same eleven tests; DOM/storage stubs, not real browser E2E). NV-01 5/11; NV-02 7/11; two creation checks recovered, all five previous passes retained. Exit code 1 remains expected for both due to remaining failures. Browser screenshot supplied by operator shows two rendered tasks, total 2, To Do 1, In Progress 1, Done 0, and successful add feedback in dark mode. This supports creation recovery, not full CRUD or browser acceptance.

Remaining: undefined initialization function, status-only and priority-only filter failures, global stats count filtered tasks; search remains absent (outside the eleven-case harness), dark mode low contrast persists. Explicit combined predicate passes, not proof of UI combined filtering. Other full browser checks remain pending. Status: partial remediation; not full acceptance.

## Usage

9Router Today after snapshot: 127 requests, 4,824,899 input, 3,681,984 cached, 128,580 output, estimated ~USD 0.00. Prior NV-01 after snapshot: 105 requests, 4,156,155 input, 3,681,984 cached, 121,884 output. Interval delta 22 requests, 668,744 input, 0 cached, 6,696 output, input/output subtotal 675,440. Prior screenshot is not confirmed as NV-02 pre-launch baseline, so these are interval deltas only, not session totals. Actual cost and benchmark-specific tokens unknown. No billing guarantee.

## Diagnostic output (reproduced locally)

### NV-01

```text
FAIL initialization without exception — updateFilterButtons is not defined
PASS submit handler registered
FAIL create task via form submit — title is not defined
FAIL createTask with explicit task object — title is not defined
FAIL status-only filter includes matching task — Expected values to be strictly equal:

0 !== 1

FAIL priority-only filter includes matching task — Expected values to be strictly equal:

0 !== 1

PASS explicit combined filter predicate
FAIL global statistics preserved after filtering — Expected values to be strictly equal:

1 !== 2

PASS seeded task update
PASS seeded task deletion
PASS theme toggles and persists
5/11 checks passed; 6 failed. Diagnostic VM stubs, not browser E2E.
```

### NV-02

```text
FAIL initialization without exception — updateFilterButtons is not defined
PASS submit handler registered
PASS create task via form submit
PASS createTask with explicit task object
FAIL status-only filter includes matching task — Expected values to be strictly equal:

0 !== 1

FAIL priority-only filter includes matching task — Expected values to be strictly equal:

0 !== 1

PASS explicit combined filter predicate
FAIL global statistics preserved after filtering — Expected values to be strictly equal:

1 !== 2

PASS seeded task update
PASS seeded task deletion
PASS theme toggles and persists
7/11 checks passed; 4 failed. Diagnostic VM stubs, not browser E2E.
```

## Evidence

Timing screenshot cropped to the Worked for line to avoid local paths. Usage and full application screenshots retained as supplied; no visible account IDs or credentials. SHA-256 manifests cover the three source files and three screenshots. No source repair by reviewer. Archive commit [229812b](https://github.com/alpuyy/AI-Router-Lab/commit/229812ba5d1ab270a8a93f19f04cd4e131de8ede) contains all ten files. Operator independently confirmed all six checksums and reproduced the same seven passes and four failures on Ubuntu. Repository clean after transfer ZIP removal. Dashboard integration records a partial remediation. Subsequent [NV-03](nemotron-nv03-review.md) regressed task creation; this baseline remains unchanged.
