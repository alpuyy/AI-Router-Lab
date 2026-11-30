# OR-01 — Particle-1 frontend benchmark

30 November 2026 (UTC+7). Codex via 9Router, route `openrouter/particle-ai/particle-1:free`. Same TaskFlow prompt as BP-03. One exploratory workflow trial; no intrinsic model ranking.

- Minimal response: MODEL_OK; two gateway requests reported DONE. First duration 1130 ms, TTFT 1112 ms, input 8100, cached 256, output 5; second duration 1462 ms, TTFT 1017 ms, input 3950, output unknown. Correlation/function of second request not established.
- Tool screening: interview.js created, Node assertion 17 + 25 = 42, TOOL_TEST_OK; Codex Worked for 8 s, shell tool 2.32 s (operator screenshot).
- TaskFlow: Codex Worked for 5m 9s (309 s), not shell wall time. Three original files, syntax and static checks reported by agent. No agent runtime test count reported.
- Browser evidence: dark mode, edited task title, medium priority, To Do, due tomorrow, matching counts 1/1/0/0. Light mode also observed in earlier screenshot; no itemized browser acceptance results.

## Usage snapshot — not session totals

9Router Today: 40 requests, 2,245,475 input tokens, 2,142,976 cached tokens, 85,303 output tokens, estimated USD 0.00. This includes other activity unless proven otherwise. Before snapshot or isolated request export unavailable. Do not attribute these totals to OR-01, subtract cache as verified savings, or infer actual billing. Token metrics are not directly comparable with OpenCode accounting. Need matching before snapshot or filtered request records to isolate the run.

## Initial independent review

Original files preserved. Node syntax check passed, 74 HTML IDs (no duplicates), all 51 getElementById references resolved, SVG use references resolved, no top-level CSS parser errors, no external resource references or network calls detected in static review, no credential-pattern matches with word-boundary secret screening. One innerHTML assignment uses internally selected constant SVG icon references, with message and task text assigned via textContent. No exhaustive security audit.

21 isolated logic checks passed using Node VM with minimal DOM/storage stubs, covering normalization, date validation, corrupt storage, duplicate IDs, persistence, sorting, search, combined filters, stats and stored theme validation. Initial harness expectation omitted the word 'completion'; corrected the test expectation, not the application. These are not end-to-end CRUD/browser tests. Automated Chromium navigation blocked by environment policy for file and loopback HTTP. Full browser acceptance pending.

Notable features: native dialog, explicit New task accessible label, reusable SVG sprite, four sort modes, completion meters, contextual greeting, duplicate-ID normalization. Potential limits: same storage keys as BP-03 but differing In Progress values (progress vs inprogress); avoid same-origin shared storage between benchmark apps. Theme persistence failure is silent. No cross-tab synchronization observed. No source changes made to improve benchmark.

Archive: `benchmarks/multi-file/particle-1/`, `benchmarks/multi-file/OR01-SHA256SUMS.txt`, `screenshots/evidence/or01-taskflow-dark.png`, `screenshots/evidence/or01-usage-today.png` (cropped summary), and `screenshots/evidence/OR01-SHA256SUMS.txt`. No executable demos on Pages before review. Actual billing, independent browser acceptance, session token metrics and comparative score remain pending.

## Archive checkpoint

Commit [8c077a5](https://github.com/alpuyy/AI-Router-Lab/commit/8c077a554c1c763c9efe797b70bf80f624bde84b) contains all nine archive files. The operator independently ran both OR-01 manifests (five files OK) and the isolated VM harness (21/21 PASS). The earlier HTML/CSS/JS source counts and screenshot observations are descriptive, not a quality score. No full independent browser test or session-level usage measurement is claimed. The transfer ZIP remains local and is not needed in the repository.
