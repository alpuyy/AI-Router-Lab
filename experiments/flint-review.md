# OR-02 — Flint V1.0 TaskFlow benchmark

30 November 2026 (UTC+7). Codex v0.172.0 via 9Router 0.5.123, route `openrouter/recursive/flint-v1.0:free`. Same standardized TaskFlow prompt as BP-03 and OR-01. One exploratory workflow trial, not a model ranking.

## Screening

- Minimal response MODEL_OK; Codex Worked for 3 s. Tool screening TOOL_TEST_OK; 28 s. Editing tool created interview.js; Node console returned 42 (no explicit assertion). Five gateway DONE requests; 36,750 input, 1,333 output, 21,760 explicitly displayed cached tokens. One cache field not displayed. No visible fallback. These are screening metrics, separate from development.
- Build duration approximately 11 minutes (660 s), operator-reported estimate; final agent report and timing screenshot not supplied. Three original source files received. Operator prefers Particle-1 visual design. Two screenshots show light mode, edited In Progress medium-priority task, matching statistics, combined filter empty state and feedback. Dark-mode browser evidence pending.

## Usage snapshots (Today)

| Metric | Before | After | Delta |
|---|---:|---:|---:|
| Requests | 45 | 88 | 43 |
| Input | 2282225 | 3837635 | 1555410 |
| Cached | 2164736 | 3679872 | 1515136 |
| Output | 86636 | 119577 | 32941 |
| Estimated USD | ~0.00 | ~0.00 | ~0.00 |

Input + output delta: 1,588,351; cached/input ratio ~97.41%. Attribution to OR-02 conditional on no unrelated activity between snapshots. No actual billing guarantee; cache ratio is not measured savings. Accounting differs from native OpenCode. Do not compare as equivalent totals.

## Independent review

Original source preserved byte-for-byte. Physical newline counts: HTML 111, CSS 433, JS 316 (total 860). Node syntax check passed, 26 HTML IDs, no duplicates, all 24 DOM ID references resolved. CSS braces balanced (not full CSS validation). No external HTML src/href, CSS import/url or fetch/XMLHttpRequest/WebSocket calls detected in static pattern review; not exhaustive security analysis. Task title/description rendered as textContent; innerHTML assignments construct stats from fixed status labels and counts or constant empty state strings.

22/22 checks passed in Node VM with simulated DOM/storage, including form submission, CRUD, combined filtering, statistics, deletion confirmation/cancellation, theme, and invalid JSON fallback. Harness exercises selected handlers, not browser E2E; does not certify layout, real focus, accessibility or mobile responsiveness. Automated Chromium file navigation blocked by environment policy (ERR_BLOCKED_BY_ADMINISTRATOR). No browser pass claimed.

Design limitations: 4-column stats layout with 3 generated cards; no due dates, sorting, quick status action or contextual greeting (not required by benchmark). Potential code limitations: storage writes and theme reads lack error handling; stored arrays are not normalized; custom modal no evident focus trap/Escape handling; invalid title styling/aria state may persist on reopen; deletion lacks explicit success feedback. These are static findings, not all reproduced browser bugs. Source unchanged. Flint uses distinct storage keys from Particle-1.

Pending: final agent report/timing screenshot (not retained), dark-mode screenshot, independent itemized browser acceptance and confirmation of isolated usage interval. Do not rerun simply to reconstruct the original timing. No score or model winner assigned.

## Archive checkpoint

Commit [41fccbd](https://github.com/alpuyy/AI-Router-Lab/commit/41fccbd9d31fbd766caf339f9e11474a861b8204) contains the eleven source/evidence/review files. The operator reports a clean synchronized local working tree. The source and screenshot manifests cover seven files; local checksum/harness rerun output was not supplied in this checkpoint. The comparison dataset uses an approximate duration and conditional gateway daily deltas, with no claim of measured session billing. No source changes made.
