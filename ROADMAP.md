# Roadmap

Updated 2026-12-01. This is an evolving independent research project, not a promise of completed features. Checkmarks record implemented or operator-reported milestones; validation gaps remain explicit.

## Phase 1 — Research Foundation (baseline established)

- [x] Local multi-provider gateway and WSL environment
- [x] Initial calculator benchmark and Headroom A/B/C exploratory experiments
- [x] Primary routing and first fallback verification
- [x] Repository documentation scaffold, logo, banner and visual identity
- [x] Import original benchmark applications, selected sanitized screenshots and checksum manifests
- [x] Implement static analytics dashboard and confirm initial browser rendering
- [x] Add regression test script and allowlisted Pages workflow
- [x] Deploy GitHub Pages (operator-reported access)
- [x] Run local token summary script successfully
- [x] Prepare v0.1.0 release notes
- [ ] Independently confirm CI, deployment logs and published HTTPS access
- [ ] Complete Headroom and To-Do List visual evidence
- [ ] Review demo security and external assets before interactive hosting
- [ ] Review licensing and confirm v0.1.0 release status

## Phase 2 — Coding Infrastructure (active)

- [x] Smart-coding V2 baseline; primary and first fallback verified, third fallback untested
- [x] Windows desktop launcher and custom icon (operator-reported)
- [x] VS Code WSL workspace, terminal task and Ctrl+Alt+A shortcut (operator-reported)
- [x] Record Codex sidebar failure and sanitized diagnostics
- [x] IR-01: recover smart-coding CLI authentication (operator-reported; direct gateway probe 401 → 200)
- [x] Document local credential persistence and sanitized recovery runbook
- [ ] Verify desktop launcher, VS Code shortcut and credential persistence after a fresh terminal / cold restart
- [x] [Big Pickle router retest BP-01](experiments/big-pickle-retest.md): rate limited; not accepted as fallback
- [x] DeepSeek AC-01 and eight-model dashboard health snapshot; [readiness study](experiments/agent-readiness.md)
- [x] BP-02 native OpenCode minimal response passed; billing and duration not measured
- [x] BP-03 TaskFlow multi-file baseline, self-test log and project-scoped usage analysis
- [x] Archive sanitized metrics and exact reusable benchmark prompt
- [x] Archive original TaskFlow source and dark-mode screenshot; record initial static review and checksum cross-check
- [ ] Record itemized independent browser acceptance checks
- [x] OR-01 Particle-1 communication, tool calling and frontend trial; source and evidence archived, five checksum checks and 21 isolated logic checks operator-confirmed
- [x] Record cross-client comparison with timing/test limitations and missing metrics
- [ ] Isolate OR-01 benchmark token/cost metrics if matching request records are available
- [x] OR-02 Flint communication, tool screening and frontend trial; archive source, four screenshots and 22 simulated DOM/storage checks
- [x] Record OR-02 before/after gateway delta and approximate operator-reported duration
- [ ] Confirm OR-02 usage interval isolation and complete browser acceptance (including dark mode)
- [x] OR-03 Nemotron Lightning minimal response passed; technical screening blocked by OpenRouter daily quota (429)
- [ ] Resume OR-03 after authorized quota availability; screen OR-04 separately
- [x] NV-01 NVIDIA NIM communication/tool screening and frontend trial; record secondary HTTP 400 and core functional failure, archive source/evidence
- [x] Define separate NV-02 blind remediation protocol
- [x] NV-02 blind remediation: 102 s, 5/11 to 7/11 on unchanged diagnostic harness; operator-confirmed six checksums, partial creation recovery
- [x] Compare original and repaired artifacts without modifying NV-01
- [x] Archive NV-02 separately and define feedback-guided NV-03 protocol
- [x] NV-03 feedback-guided attempt archived: 163 s, creation regression and edit failure operator-reported; 12 browser checks pending; no comparable diagnostic score
- [x] Close manual Nemotron remediation series; preserve NV-01, NV-02 and rejected NV-03
- [ ] Confirm full browser acceptance and session-specific usage where available
- [ ] Repeat frontend benchmark with other eligible clients/models
- [ ] Screen authorized free-tier OpenRouter and NVIDIA candidates for advanced-coding
- [ ] Verify primary credentials and third fallback
- [ ] Validate experimental smart-coding V3 before adoption; preserve V2 until acceptance
- [x] Draft Advanced-coding V1 architecture, eligibility rules, quality gate and approval boundaries
- [ ] Implement and validate advanced-coding combo and model metadata (stable V2 unchanged)
- [ ] Evaluate live preview workflow and Vision Adapter
- [ ] CRUD and full-stack benchmarks; repeat controlled benchmarks and reconcile request logs
- [ ] Capture minimal sanitized structured events during new experiments

### Parallel deferred research (not a phase blocker)

- [ ] Isolate WSL extension-host and Codex renderer timeout
- [ ] Verify graphical client routing and fallback; evaluate alternatives if needed

## Phase 3 — Observability & Automation

- [ ] Implement live model health checker (historical view already available)
- [x] V0.5 offline archive quality gate: pinned integrity, syntax, diagnostic comparison, regression/unknown policy and local report
- [ ] General isolated benchmark runner with reproducible prompts, browser acceptance and protected checkpoints
- [x] V0.3 local console-file observer, minimal versioned events, bounded memory, known-route allowlist, synthetic preview and automated parser/HTTP tests
- [x] Add restricted 9Router log candidate discovery and explicit in-memory console import fallback
- [ ] Confirm actual 9Router log-file source and format; validate lossless ingestion, stronger correlation and complete event schema
- [x] V1.1 read-only 9Router usage-history telemetry: Windows bridge, persistent local collector, read-only API, fresh/stale/unavailable states (operator-reported browser checkpoint: 20 collected records, cursor 719; initial window only)
- [ ] Monitor request latency, token usage, fallback and rate limits (telemetry records tokens and status; latency, fallback and rate-limit analysis pending)
- [x] Telemetry survives launcher cold restart: header, Fresh status and collected records shown again (operator-reported, 2026-12-01; used `127.0.0.1` because `localhost` failed)
- [ ] Verify collector growth beyond the first 20 records and upstream database replacement
- [ ] Export sanitized historical traces for replay; verify against source logs

Gate: reliable trace capture and replay with observed versus simulated events clearly labeled.

## Phase 4 — AI Agent Office

- [x] Implement first static Office checkpoint replay with five selectable model/route stations, six checkpoints and evidence links
- [x] Add v0.2 pixel campus, six furnished rooms, illustrative avatar movement, replay speed and historical director feed
- [ ] Extend to request-level trace replay once event adapter is available; v0.2 browser verification pending
- [ ] Visualize actual routing and fallback from sanitized trace replay
- [ ] Show agent/provider detail, metrics and error states; include accessible nonvisual view
- [x] Separate public historical replay, labeled synthetic preview and local console-file monitor
- [x] Operator verified actual console snapshot import in browser: 20 recognized lines, 9 starts, 10 completions, 1 error, 0 fallback notices
- [ ] Verify continuous installed log integration and remaining browser behavior
- [ ] Evaluate comprehension of workflow/fallback against conventional dashboard

Gate: accurate state transitions and no implied multi-agent autonomy before orchestration exists.

## Phase 5 — Multi-Agent Collaboration

- [x] V0.6 local workflow coordination preview: Planner, Developer, Reviewer, Tester and Director stages; synthetic replay and operator-recorded handoffs
- [ ] Actual model-bound roles, researcher role and isolated execution
- [x] V0.4 browser-local task plans, candidate assignments, priority, proposed budgets, explicit approval/cancellation history
- [x] V0.4 director page rendered in operator browser (interaction coverage incomplete)
- [x] V0.7 deterministic offline preparation worker, approved-plan export, terminal confirmation, separate run artifacts and integrity report
- [x] V0.8 opt-in single gateway text-draft worker, explicit route eligibility and local receipt; mocked transport checks
- [x] Operator-reported actual gateway attempt: Particle-1 503, upstream shared-capacity 429; no draft
- [x] V0.9 persistent local attempt ledger, cooldown registry and deferred-work view; explicit historical receipt recovery
- [x] V0.9.1 Mission Control: read-only joined approvals, handoffs, dispatch policy and receipt evidence, separate historical QA
- [ ] Verify successful actual gateway draft and free-route policy; actual coding-agent dispatch, hard isolation, enforced upstream budgets, task-specific independent acceptance and shared workspace
- [ ] Human approval for sensitive actions; tool permissions, budgets and audit trail
- [ ] Compare single-agent and multi-agent workflows using repeated controlled tasks

## Phase 6 — Intelligent Virtual Office

- [x] V0.9.1 operator browser screenshot verified joined mission/ledger display
- [x] V1.0 foundation: local headquarters, interactive rooms, agent evidence markers, resource overview, separate timelines and launcher
- [ ] Verify V1.0 browser interaction and evaluate real-time visualization / optional 3D office
- [ ] Meeting room, resource monitoring and gym/cooldown visualization
- [ ] Scoped memory and knowledge management with access controls
- [ ] Evaluate usability, reliability, cost and collaboration effectiveness

See [Agent Office concept](docs/agent-office.md) and [coding infrastructure checkpoint](docs/coding-infrastructure.md). No live gateway, API credentials, raw logs or private prompts will be exposed through public GitHub Pages.
