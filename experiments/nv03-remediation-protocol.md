# NV-03 — Feedback-guided remediation

Prepared 30 November 2026; executed, rejected candidate. See [NV-03 review](nemotron-nv03-review.md) for observed results and incomplete acceptance. Parent NV-02 source commit 229812ba5d1ab270a8a93f19f04cd4e131de8ede. Same requested route `nvidia/nvidia/nemotron-3.5-lightning-30b-a3b`, Codex 0.172.0 via 9Router. This is a sequential exploratory repair trial with explicit QA feedback; it is not a controlled causal comparison or evidence of model learning.

## Isolation and measurement

Create a fresh empty workspace outside the repository, copy only the three NV-02 source files, verify byte identity, and start a new Codex session without resume. Do not provide a proposed patch or test harness. The prompt below supplies observed QA failures (unlike NV-02). Capture 9Router Today counters immediately before launch and after completion, with no unrelated requests; save sanitized route/error logs and Codex Worked for. No paid fallback, no combo changes; stop on quota exhaustion or sustained incompatibility. Daily counter delta attribution is conditional; billing unverified.

## Standard feedback prompt

```text
The existing Task Management Dashboard has undergone one repair. Adding tasks now works. Independent QA found the following remaining issues:

- Initialization throws ReferenceError: updateFilterButtons is not defined.
- Filtering by status alone returns zero matching tasks even when a matching task exists.
- Filtering by priority alone returns zero matching tasks even when a matching task exists.
- Dashboard statistics incorrectly count only the filtered tasks rather than all stored tasks.
- Task search is missing.
- Dark-mode headings and statistics have poor contrast.

Fix these issues while preserving working task creation, editing, deletion with confirmation, status changes, LocalStorage persistence, theme switching, validation, and responsive layout. Make status, priority, and search filters work individually and together. Keep global statistics independent of filters.

Use the existing index.html, style.css, and script.js. No external libraries, frameworks, CDNs, backend, paid APIs, or package installation. Only modify files within the current workspace. The app must run by opening index.html. Run appropriate available syntax and functional checks, including regression checks on previously working behavior. Report changes, actual results and any untested behavior. Do not claim browser testing unless performed.
```

## Acceptance

Run the unchanged NV-01 diagnostic harness against the NV-03 script. Baselines: NV-01 5/11, NV-02 7/11, NV-03 target 11/11 if interfaces remain compatible. If refactored, distinguish harness incompatibility from functional failure and map equivalent behavior checks. Independently test actual browser creation/read/edit/delete and cancel confirmation, search, individual and combined filters, global statistics, reload persistence for tasks and theme, blank-title validation, empty state, keyboard interaction and responsive layout. Assess contrast without claiming formal accessibility certification. Record pass/fail/not tested; archive source, diff, timing, usage and evidence separately. Never overwrite NV-01 or NV-02. No autonomous feedback loop has been implemented.
