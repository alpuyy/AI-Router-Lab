# NV-01 — Nemotron 3.5 Lightning via NVIDIA NIM

30 November 2026 (WIB). Codex 0.172.0 via 9Router 0.5.123, requested route `nvidia/nvidia/nemotron-3.5-lightning-30b-a3b`. Same TaskFlow prompt as BP-03, OR-01, OR-02. Single exploratory trial.

## Screening and interoperability

Communication MODEL_OK, Codex Worked for 2 s. Gateway showed two requests on the NVIDIA route: one DONE 2609 ms (TTFT 1480 ms, input 15467, output 168), one HTTP 400 (876 ms), unsupported parameter `text`. Role/correlation of the secondary request not established. Tool screening TOOL_TEST_OK, 18 s; shell file creation followed by `node interview.js` output 42. No explicit assertion shown. Technical request logs not supplied. The requested NVIDIA route is distinct from OR-03 OpenRouter; the latter returned MODEL_OK in 2 s but technical screening was blocked by daily quota HTTP 429, wrapped as 503. No model capability failure inferred from quota.

## Development result

Codex Worked for 95 s; three source files created. Agent ran Node syntax check and an inappropriate Python compilation attempt, recognized the latter mistake, reported basic HTML validation and proposed opening the browser, but no runtime acceptance demonstrated. Operator reports Add Task does not work; light/dark screenshots show empty statistics and task list, with a typed title in dark mode. Original source preserved. Physical newline counts HTML 110, CSS 403, JS 374 (887 total). Independent Node syntax check passes (Node 22.16.0). Missing search input/implementation is a prompt-compliance defect. Low contrast of dark mode form heading/stat numbers observed; no formal WCAG audit. CSS dark filter variable has a self-reference. Theme toggle uses a div without evident keyboard activation.

## Reproduced failures

`node experiments/nemotron-nv01-logic-check.cjs` runs diagnostic tests in Node VM with DOM/storage stubs; expected nonzero exit because six checks fail. Five of eleven checks passed. Init calls undefined updateFilterButtons after event registration. Form submit and direct createTask throw ReferenceError: title is not defined (also unbound priority and status). Separate status and priority filters pass undefined for the other criterion, resulting in no matches. Global statistics update to filtered subset. Explicit combined predicate, registered submit handler, seeded update/delete and theme persistence pass in simulation. Seeded data used to isolate functions, not to claim functional CRUD acceptance. No real browser E2E run performed. Harness cases differ from previous trials; counts are not comparable scores. Build files exist but core functionality fails; no overall model ranking.

## Usage evidence — daily aggregate only

9Router Today screenshot: 105 requests, 4,156,155 input, 3,681,984 cached, 121,884 output, estimated cost ~USD 0.00 (not actual billing). Matching pre-build screenshot not supplied. Do not subtract the previous Flint snapshot: screening, rate-limit and other activity may intervene. Benchmark-specific tokens/cost unknown. No verified cache savings or actual billing claim.

## Archive

Original three source files are unchanged. Browser screenshots cropped to remove address bar/bookmarks and terminal timing line cropped to avoid local path. Four screenshots and three source files covered by separate SHA-256 manifests. No raw gateway screenshot with account identifier included. Source archive is a failed first-pass benchmark, not a repaired application. If remediation is tested, use a separate workspace and experiment ID with separate measurements. Smart-coding V2 unchanged.

## Archive checkpoint

Evidence, manifests and diagnostic harness were added in [49ecbaf](https://github.com/alpuyy/AI-Router-Lab/commit/49ecbafe5137cb6b97056551ab4e2ce828515240); the three original source files were added in [7ea7001](https://github.com/alpuyy/AI-Router-Lab/commit/7ea7001064668a6b7082e6f2bb668a039987d7ee). Operator confirms clean synchronized working tree. Local diagnostic rerun output is not supplied in this checkpoint. NV-02 uses a separate copy; the original failed build is never overwritten. See [protocol](nv02-remediation-protocol.md).
