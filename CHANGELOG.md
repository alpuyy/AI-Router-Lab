# Changelog

## Agent Office 1.1 — live telemetry (merged with source connectivity) — 2026-12-01

- Add read-only Windows 9Router usage-history bridge (`router_bridge.cjs`), persistent local SQLite collector (`router_sqlite.py`), read-only telemetry API and Telemetry Command Center in headquarters. Evidence-based avatar states; fresh / stale / unavailable connection states.
- Unified launcher: telemetry collector + office server in one process group, single-instance lock, private 0700/0600 state. Launcher now also accepts the observer-only source options from the source-connectivity work (`--connect`, `--log`, `--stream`, `--paste`, `--sample`, `--from-start`, `--root`); interactive modes inherit the terminal and wait up to 300 s for the operator.
- Reconcile `feat/agent-office-v1.1` with `main` (source connectivity); both feature sets present and all suites pass.
- Operator-reported browser checkpoint: Fresh synchronization, 20 collected records, 100 % recorded success rate over those records, 680,678 input / 12,899 output / 693,577 total tokens, cursor 719, ledger available, no automatic dispatch, Agent Inspector working. `Console observer: disconnected` is independent of telemetry. Figures cover the initial 20-record collection window, not total gateway usage.
- Operator-reported cold restart: header, Fresh telemetry and collected records returned after stopping and restarting the launcher. Launcher now prints `http://127.0.0.1:{port}/` (IPv4 loopback it binds) because `localhost` can resolve to IPv6 on Windows and fail to load.
- Not established: provider availability, current execution, verified billing, continuous installed-log integration, collection beyond the first 20 records, full browser E2E.

## Agent Office 1.1 — source connectivity

- Add observer-only launcher options, source health with separate ingestion timestamps, file growth/read status, and operator-selected stdin streaming. Reject linked/special files in file follower; retry reads on missing sources.
- Show source health in headquarters and distinguish static imports, synthetic preview and ended streams from ongoing sources. No provider health claims.
- Record operator V1.0 browser display checkpoint; continuous installed gateway source pending.

## Agent Office Foundation 1.0 — 2026-12-01

- Unified local headquarters with eight furnished clickable rooms, seven evidence avatars, director briefing, resource overview and separate task/console timelines.
- No-dispatch launcher, read-only degraded startup and HTTP/DOM/projection tests. Preserve existing stores, department routes, research archives and Smart-coding V2.
- Record operator-verified V0.9.1 display. V1.0 actual browser verification, successful model draft and autonomous orchestration remain pending.

## Unreleased — Agent Office v0.9.1 Mission Control

- Join browser-local director plans and operator-recorded handoffs with dispatch ledger evidence in a read-only mission projection.
- Distinguish cooldown, consumed budget, held receipts, draft review and unknown acceptance; show unlinked receipts without inventing plans.
- Add projection and HTTP allowlist checks. No automatic model execution, retry or actual autonomous collaboration.

## Unreleased — Agent Office v0.9 dispatch resilience

- Record sanitized operator-reported first live attempt: gateway 503, upstream shared-capacity 429, no draft.
- Persist per-task attempt reservations, conservative cooldowns and explicit idempotent prior receipt recovery. Expose read-only registry; no automatic retry or upstream billing guarantee.
- Add offline ledger tests. Actual multi-agent orchestration and successful live draft remain pending.

## Unreleased — Agent Office v0.8 single-gateway draft worker

- Add CLI-authorized, single-attempt request for Particle-1 or Flint :free routes to a specified local gateway. No client retries, redirects, tools or fallback; upstream billing and routing unverified.
- Store unexecuted text and integrity receipt privately. Extend Execution Desk receipt, retain offline worker, and mock transport for CI. Actual gateway call not tested; no coding-agent execution or orchestration claim.

## Unreleased — NV-03 archive closure

- Preserve rejected NV-03 source, diff, review, three evidence screenshots and two checksum manifests.
- Record guided remediation regression and conditional usage deltas in the separate dataset, dashboard and historical Office replay. No new diagnostic score or full acceptance claim.
- Preserve NV-01/NV-02 and Smart-coding V2; close manual remediation screening.

## Unreleased — Agent Office v0.7 Execution Desk

- Add approved-plan export and explicit terminal authorization for offline package preparation; synthetic demo creates real local artifacts.
- Add unique private run directories, hash manifest, independent read-back checks and read-only receipt. Task acceptance remains unknown. No provider requests, arbitrary command execution or repository modifications.
- Extend automated tests; actual browser export and WSL execution remain unverified.

## Unreleased — Agent Office v0.6 Meeting Room

- Add illustrative five-role meeting and synthetic replay, separate from approved-plan workflow records.
- Enforce ordered handoffs, current approval, blocking and human review; preserve local history. No model calls or task-specific test claims.
- Add state and DOM-double tests and local HTTP checks. Browser verification and actual agent execution remain pending.

## Unreleased — Agent Office v0.5 Quality Lab

- Add fixed archived NV-01/NV-02 diagnostic evaluation with pinned source and harness integrity, syntax checks, timeout and individual regression comparison.
- Fail closed on incomplete results; reject partial recovery if required checks still fail. Browser acceptance remains unknown.
- Expose read-only local report via explicit --quality startup; no arbitrary code runner, model calls, task dispatch, merge or automatic rollback. Extend CI with gate policy and actual archived diagnostics.

## Unreleased — Agent Office v0.4 Director Command Center

- Add local task board, candidate assignment, priority, proposed request/time limits, explicit plan approval and cancellation, persistent browser history.
- Keep execution locked and all director data local to the browser origin. No HTTP mutation endpoints or public Pages assets added.
- Add automated state, validation, persistence and interaction checks, plus local HTTP allowlist checks. Browser verification pending.
- Record operator-confirmed actual console import checkpoint: 20 recognized lines, not continuous live capture.

## Unreleased — Agent Office v0.3.1 source connection assistant

- Add bounded, opt-in current-user application log discovery and interactive source selection.
- Add in-memory console paste import, explicitly labeled operator-reported snapshot; no raw log persistence or automatic clipboard access.
- Add discovery and import tests to CI. Actual installed gateway file availability and continuous observation remain unverified.

## Unreleased — Agent Office v0.3 local observability

- Add read-only console-file follower, bounded sanitized event stream, strict known-route mapping and local HTTP monitor.
- Separate simulated preview from observed file data. Color correlation is tentative; ambiguous completions remain unattributed. No raw logs or API keys served.
- Extend CI with parser, privacy, file-following and loopback HTTP checks. No model calls, public live endpoints, or gateway changes. Installed log source and browser integration pending.

## Unreleased — Agent Office v0.2 pixel campus

- Replace station card grid with a furnished six-room pixel-art floor plan and five interactive avatars.
- Add illustrative avatar transitions, director checkpoint counts, historical activity feed, reset and replay speed.
- Extend offline checks for replay controls and UI state using a DOM double; no live provider connection or autonomous task execution. Smart-coding V2 and benchmark archives unchanged.

## Unreleased — Agent Office checkpoint prototype and Advanced-coding V1 design (2026-11-30)

- Add dependency-free historical checkpoint replay with five stations, six archived checkpoints, timeline, playback and evidence inspector.
- Add automated replay/state and static-reference checks to existing dashboard CI; allowlist reviewed Office assets for Pages.
- Draft Advanced-coding V1 candidate policy and quality gate. No live routing, multi-agent orchestration or gateway changes; defer manual screening. NV-03 archive pending.

## Unreleased — NV-02 partial remediation and NV-03 protocol (2026-11-30)

- Record archive commit 229812b, six matching checksums and operator-reproduced 7/11 diagnostic checks (two recoveries, zero new failures observed).
- Separate remediation dataset from initial-generation benchmarks; preserve interval-only usage and unknown session metrics.
- Add before/after remediation section and three reviewed screenshots to dashboard; verify twelve manifests.
- Define feedback-guided NV-03 protocol. Preserve both source baselines and Smart-coding V2; no full acceptance or autonomous healing claim.

## Unreleased — NV-01 failure baseline and NV-02 protocol (2026-11-30)

- Record complete original source/evidence archive (49ecbaf and 7ea7001), 95 s Codex duration, and 5/11 diagnostic checks; core creation failed.
- Record OR-03 quota interruption and NVIDIA secondary request incompatibility without treating either as a proven model-wide failure.
- Extend dashboard to four exploratory generation trials and allowlist four NV-01 screenshots; verify ten manifests. Session usage remains unknown.
- Define blind remediation as a separate experiment; preserve NV-01 and Smart-coding V2.

## Unreleased — OR-02 Flint archive and comparison (2026-11-30)

- Record source/evidence archive commit 41fccbd and 22/22 simulated DOM/storage checks.
- Add OR-02 approximate operator-reported duration and conditional gateway before/after deltas to the dataset; keep client-reported cost and gateway estimate separate.
- Extend comparison dashboard to three workflows and allowlist four reviewed OR-02 screenshots; verify eight manifests.
- Preserve original source, historical metrics and Smart-coding V2. No full browser acceptance, verified billing or overall ranking claimed.

## Unreleased — OR-01 Particle-1 archive and comparison (2026-11-30)

- Verify source/evidence archive commit 8c077a5; operator confirmed five SHA-256 checks and 21 isolated logic checks.
- Add OR-01 dataset row with unknown session token and cost fields blank and distinguish timing and test methods.
- Add two-workflow comparison and Particle-1 dark-mode / daily usage evidence to the static dashboard; verify six manifests.
- Ignore the local OR-01 transfer ZIP; keep original application files and Smart-coding V2 unchanged.

## Unreleased — BP-03 evidence archive (2026-11-30)

- Archive the three original TaskFlow source files and dark-mode evidence in commit 0b883f0, with separate SHA-256 manifests.
- Record initial source review, reproduced agent harness results and remaining browser/accessibility limitations.
- Include screenshot in allowlisted Pages output and verify new manifests in CI; keep executable demos excluded.
- Ignore Windows Zone.Identifier metadata and preserve historical benchmark counts separately.

## Unreleased — infrastructure recovery IR-01 (2026-11-30)

- Document missing ROUTER_API_KEY, gateway HTTP 401, direct authenticated probe recovery to HTTP 200, and operator-confirmed smart-coding CLI recovery.
- Add a sanitized recovery runbook covering protected local credential storage and daemon restart; distinguish observations from unverified causes.
- Update roadmap and dashboard infrastructure checkpoint; post-recovery launcher and cold-restart verification remain pending.
- No secrets, private network addresses, routing changes or new benchmark results published.

## Unreleased — native client benchmark (2026-11-30)

- Record BP-02 native OpenCode minimal response and BP-03 TaskFlow multi-file baseline.
- Add sanitized usage dataset, reusable prompt and evidence limitations; no source archive or independent test score claimed yet.
- Add a historical multi-file benchmark dashboard section and validation checks.
- Preserve original benchmarks and stable smart-coding V2; distinguish client-reported cost from billing.

## Unreleased — agent readiness checkpoint (2026-11-29)

- Record BP-01 and AC-01 rate-limit observations and eight-model health-check snapshot; separate individual request metrics from session outcomes.
- Add agent-readiness dataset, study and static dashboard section with explicit historical labeling.
- Define BP-02 direct OpenCode CLI comparison; preserve smart-coding V2 and original benchmark datasets.

## Unreleased — Phase 2 infrastructure checkpoint (2026-11-28)

- Adopt a six-phase roadmap with observability, replay-first Agent Office and later multi-agent orchestration.
- Add the Agent Office concept, draft event contract and evaluation plan; no Office implementation yet.
- Document the isolated Big Pickle retest protocol; no new model results claimed.
- Add the research roadmap section to the dashboard.

- Document operator-reported desktop launcher, custom icon, VS Code WSL terminal task and keyboard shortcut.
- Record unresolved Codex sidebar renderer timeouts across two extension versions and intermittent remote-host responsiveness; defer root-cause investigation.
- Add dashboard infrastructure status and follow-up research priorities.
- Keep stable smart-coding V2 and original benchmark data unchanged. Big Pickle router retest and advanced-coding remain pending.

## v0.1.0 — release candidate (2026-11-28)

- Establish a local multi-provider AI coding research environment using 9Router and Ubuntu WSL 2.
- Archive five calculator trials and three To-Do List trials, including original defects and a 14-file SHA-256 manifest.
- Record three context compression experiments, six historical endpoint observations and successful primary/first-fallback routing.
- Archive eight cropped screenshots with an integrity manifest.
- Add research methodology, security guidance, configuration examples and SVG branding.
- Implement a static CSV-driven dashboard, repeatable DOM regression checks and an allowlisted GitHub Pages build workflow.
- Link the public dashboard; successful access is operator-reported, independent HTTPS verification pending.

### Limitations

Single-run exploratory data; no generalized model rankings, causal claims or billing guarantees. Third fallback, broader browser/HTTP verification, live model health checks and live benchmark demos remain pending. No release tag or license has been applied yet.
