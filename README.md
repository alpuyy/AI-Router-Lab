![AI-Router-Lab — Independent Research Lab](assets/banner.svg)

# AI-Router-Lab

**Route smarter. Code better. Spend less.**

An independent, experimental research lab for multi-provider AI routing, coding-agent benchmarking, context compression, and resource-efficient software development.

![Status](https://img.shields.io/badge/status-experimental-blue) ![Environment](https://img.shields.io/badge/environment-WSL%202-orange) ![Data](https://img.shields.io/badge/data-preliminary-yellow)

**[Explore the public research dashboard](https://alpuyy.github.io/AI-Router-Lab/)** · [Source & methodology](RESEARCH.md)

## Overview

AI-Router-Lab explores a local 9Router gateway on Windows with Codex CLI in Ubuntu WSL 2, using Gemini, NVIDIA NIM, OpenRouter and OpenCode configurations. The objective is to assess practical coding quality, reliability, latency and token usage under free-tier constraints; zero actual cost is a goal, not a guarantee.

```mermaid
flowchart TD
    A[Codex CLI in Ubuntu WSL 2] --> R[9Router on Windows]
    R --> T[RTK tool output compression]
    T --> G[Gemini primary]
    G -. eligible failure .-> O[OpenRouter fallback]
    O -. eligible failure .-> N[NVIDIA fallback]
    R <-. experimental compression .-> H[Headroom]
    C[OpenCode CLI] --> P[Separate model benchmarks]
```

## Preliminary results

Calculator trials: Gemini Flash-Lite completed in 9 s; Big Pickle in 73 s with strong UI; OpenRouter Nemotron in 79 s with working operations but weaker layout. NVIDIA Nemotron completed in 24 s with functional defects. These are individual trials, not general model rankings.

| To-Do List experiment | Requests | Input + output tokens | Duration |
|---|---:|---:|---:|
| A: RTK only | 6 | 34,309 | 32 s |
| B: Headroom 3 s | 11 | 92,433 | 26 s |
| C: Headroom 10 s | 8 | 55,367 | 30 s |

All three applications met the operator's reported acceptance standard; individual feature scores were not retained. Headroom reported 36 and 54 saved tokens for B and C respectively, but end-to-end token usage was higher than A. No causal conclusion is justified from one run per condition.

Primary Gemini routing and automatic fallback to OpenRouter were verified. The third NVIDIA fallback remains untested.

## Explore

- [Research dashboard — source](index.html) and [local setup / deployment](docs/dashboard.md)
- [Visual research evidence](screenshots/evidence/)
- [Architecture](docs/architecture.md)
- [Research methodology](RESEARCH.md)
- [Benchmark application archive and verification](benchmarks/)
- [Benchmark datasets](datasets/)
- [Experiment prompts](experiments/)
- [Configuration templates](configs/)
- [Roadmap](ROADMAP.md)
- [Security](SECURITY.md)
- [Visual identity](docs/branding.md)

## Phase 2 checkpoint — coding access (2026-11-28)

The operator reports working Windows desktop launcher, VS Code WSL task and `Ctrl+Alt+A` shortcut for the existing smart-coding CLI. The official Codex sidebar remains unresolved after two extension versions; Webview renderer timeouts and intermittent WSL remote-host responsiveness are recorded as follow-up research. No GUI routing test succeeded. The stable combo is unchanged.

- [Coding infrastructure and troubleshooting record](docs/coding-infrastructure.md)
- [Infrastructure status on the dashboard](https://alpuyy.github.io/AI-Router-Lab/#infrastructure) (available after the next Pages deployment)

Big Pickle and DeepSeek V4.1 Flash passed dashboard health checks but encountered HTTP 429 during Codex sessions through 9Router (28 November 2026). Final minimal responses were not verified. Endpoint health and coding-agent readiness are distinct observations. Big Pickle is not a validated fallback. [Readiness study](experiments/agent-readiness.md) · [Dataset](datasets/agent_readiness.csv). Advanced-coding and vision/full-stack trials remain pending.

## Infrastructure recovery (2026-11-30)

IR-01: Smart-coding CLI access recovered after a missing environment variable and gateway HTTP 401. Re-entering the existing gateway credential changed the direct models probe to HTTP 200; the operator confirmed successful CLI access after local credential persistence and daemon restart. The stable combo remains unchanged. Post-recovery launcher and cold-restart checks are pending. [Sanitized incident record and local recovery runbook](docs/infrastructure-recovery.md).

## Multi-client frontend benchmark (2026-11-30)

BP-02 returned the exact expected response via native OpenCode. BP-03 generated the three-file TaskFlow dashboard in 315.077 s using Big Pickle (96,474 input + output subtotal, 27 tool calls, USD 0 reported by OpenCode). Agent self-tests reported 36/36 plus 6/6 additional checks; browser feedback was positive but not itemized. The three original source files and dark-mode screenshot are archived with SHA-256 manifests. Initial static review and reproduction of the agent's own harness are recorded; itemized independent browser acceptance remains pending. This is a frontend baseline, not a model ranking or a verified billing claim.

[Native-client experiment](experiments/big-pickle-native.md) · [Reusable prompt](experiments/multifile-taskflow-prompt.md) · [Dataset](datasets/multifile_benchmarks.csv) · [Original TaskFlow source](benchmarks/multi-file/big-pickle/) · [Dark-mode evidence](screenshots/evidence/bp03-taskflow-dark.png)

OR-01: Particle-1 passed the minimal response and tool screening through Codex/9Router, then generated TaskFlow (Codex Worked for 309 s). Three source files and two evidence screenshots are archived, with five matching SHA-256 checks and 21/21 isolated logic checks reported by the operator. The daily gateway snapshot is not a session total; OR-01 session tokens and cost remain unknown. Different client timing and test methodologies prevent direct ranking.

[Particle-1 review](experiments/particle-1-review.md) · [Original source](benchmarks/multi-file/particle-1/) · [Browser evidence](screenshots/evidence/or01-taskflow-dark.png) · [Model comparison dashboard](https://alpuyy.github.io/AI-Router-Lab/#multifile) (after next Pages deployment).

OR-02: Flint passed communication (3 s) and tool screening (28 s), and generated a compact three-file TaskFlow implementation (860 physical newline counts). Build time is an operator estimate of approximately 11 minutes, without a final Codex screenshot. Initial independent simulated DOM/storage checks passed 22/22; full browser acceptance remains pending. The before/after gateway counters differ by 43 requests, 1,555,410 input and 32,941 output tokens, and 1,515,136 cached tokens. Attribution is conditional on no unrelated activity during the interval. Gateway estimated cost displayed ~USD 0.00; actual billing is unverified. The operator preferred Particle-1's visual design; no overall ranking.

[Flint review](experiments/flint-review.md) · [Original source](benchmarks/multi-file/flint/) · [Light-mode evidence](screenshots/evidence/or02-taskflow-light.png).

NV-01: NVIDIA NIM Nemotron Lightning passed communication (2 s) and tool screening (18 s), with a secondary communication request rejected for unsupported parameter `text`. TaskFlow files were generated in 95 s (Codex Worked for), but Add Task fails at runtime, initialization and filters have defects, and search is absent. Diagnostic VM checks: 5/11 passed, six failed. Original source and four evidence screenshots are archived; daily usage is not session usage. OR-03 OpenRouter screening was blocked by daily quota after a successful minimal response, not a demonstrated coding failure. NV-02 tested blind remediation on a separate copy with the same requested model route.

[NV-01 review](experiments/nemotron-nv01-review.md) · [Original source](benchmarks/multi-file/nemotron-lightning-nvidia/) · [NV-02 protocol](experiments/nv02-remediation-protocol.md).

## Remediation research — separate from generation

NV-02: blind remediation recovered task creation in 102 s (Codex Worked for). One JS line changed, HTML and CSS remained byte-identical. The unchanged diagnostic harness improved from 5/11 to 7/11, with two recovered checks and zero observed new regressions; the operator reproduced the result and verified all six source/evidence checksums. Initialization, single filters, global statistics and missing search remain unresolved. Browser evidence supports successful creation, not full acceptance. Session token/cost attribution is unavailable; daily interval deltas are recorded separately. NV-03 feedback-guided remediation (163 s) regressed task creation; operator also reported edit failure, with 12 browser checks pending. Syntax passed, but init() was not invoked. Search HTML was not wired; CSS unchanged. No comparable diagnostic score or causal learning claim. Manual remediation series closed.

[Remediation dataset](datasets/remediation_benchmarks.csv) · [NV-02 review](experiments/nemotron-nv02-review.md) · [Repaired source](benchmarks/remediation/nemotron-nv02/) · [NV-03 protocol](experiments/nv03-remediation-protocol.md) · [NV-03 review](experiments/nemotron-nv03-review.md) · [Rejected source](benchmarks/remediation/nemotron-nv03/).

## Research direction — Agent Office

The roadmap now extends from coding infrastructure to observability, a replay-first 2D Agent Office, explicit multi-agent collaboration, and optional intelligent virtual office features. Provider avatars represent observed routing states, not autonomous agents. Agent Office v0.2 replays seven curated archived checkpoints through NV-03 in a six-room pixel-art campus, with five selectable avatars, illustrative movement, director panel, activity feed, replay speed and evidence links. It is not raw request telemetry. V0.3 adds a separate loopback-only console-file observer and local monitor. It supports a labeled synthetic preview and explicit file following; an actual console excerpt import was verified by the operator (20 recognized lines); continuous installed 9Router log integration remains unverified. V0.4 adds a browser-local Director Command Center for task briefs, candidate assignments, priority, proposed budgets, approval and cancellation history. No execution. V0.5 adds a separate offline Quality Lab: pinned archive integrity, syntax and unchanged diagnostic harness, per-check regression comparison and fail-closed decisions. No arbitrary code execution or automated rollback. V0.6 adds a local Meeting Room for labeled synthetic collaboration replay and ordered, human-recorded handoffs on approved plans. V0.7 adds an offline Execution Desk with approved-plan export, explicit terminal confirmation, private per-run preparation artifacts and independent integrity receipt. V0.8 adds an opt-in single gateway text-draft attempt for two explicit :free routes, with local authorization and private artifacts. CI mocks the transport; live compatibility, upstream usage and billing are unverified. Actual coding-agent execution and orchestration are later work.

[Provider-backed execution](docs/provider-execution.md) · Existing offline runner remains available.

[Execution Desk](docs/execution-desk.md) · Run `python3 scripts/office_live.py --runner-demo --quality` and open `http://127.0.0.1:8765/runner`.

[Meeting Room](docs/meeting-room.md) · Open `http://127.0.0.1:8765/meeting` after starting the local server.

[Quality Lab](docs/quality-gate.md) · Run `python3 scripts/office_live.py --quality` and open `http://127.0.0.1:8765/quality`.

[Director Command Center](docs/director-command-center.md) · Run `python3 scripts/office_live.py` and open `http://127.0.0.1:8765/director`.

[Local monitor setup](docs/local-observability.md) · Start the synthetic preview with `python3 scripts/office_live.py --sample`, or select a real console source using `python3 scripts/office_live.py --discover`. Paste import is labeled as a static snapshot; no automatic capture claimed.

[Agent Office prototype](office/index.html) · [Advanced-coding V1 design](docs/advanced-coding-v1.md) · [Published Office (after Pages deployment)](https://alpuyy.github.io/AI-Router-Lab/office/). NV-03 is archived as a rejected candidate; further manual screening is deferred.

[Six-phase roadmap](ROADMAP.md) · [Agent Office concept](docs/agent-office.md) · [Native OpenCode results](experiments/big-pickle-native.md)

## Getting started

Clone this repository, review the configuration templates, and use your own authorized free-tier credentials locally. This repository does not distribute 9Router, Codex, or model weights. No credentials are required to inspect the published datasets or run the local dataset summary script.

```bash
git clone https://github.com/alpuyy/AI-Router-Lab.git
cd AI-Router-Lab
python3 scripts/summarize_tokens.py
```

## Status

Initial research scaffold, November 2026. Eight original benchmark applications (14 source files) are archived in [benchmarks/](benchmarks/) with a SHA-256 manifest. BP-03, OR-01, OR-02 and NV-01 add four applications (twelve source files) and eleven evidence screenshots with separate manifests: 12 archived applications, 26 source files, and 19 generation-related evidence screenshots. NV-02 and NV-03 add two separate remediation versions (six source files, six screenshots): 12 generation applications, two remediation versions, 32 source files and 25 evidence screenshots overall. A static research dashboard is implemented and the operator reports successful GitHub Pages access. Independent HTTPS and full online interaction checks remain pending. Experimental observations are operator-reported; repeated controlled trials remain pending. No software license has been selected yet.

## Dispatch resilience (V0.9)

[Dispatch Control](docs/dispatch-control.md) adds persistent task attempt budgets, explicit recovery of prior receipts and local cooldown policy. First actual gateway attempt returned 503 (upstream 429 according to operator log), no draft. Actual model success and multi-agent orchestration remain pending.

## Mission Control (V0.9.1)

[Mission Control](docs/mission-control.md) joins existing local director plans, operator handoffs and dispatch receipts into a read-only mission view. Open `http://127.0.0.1:8765/mission`. Human-led coordination only; no automated model orchestration.

## Agent Office Foundation 1.0

Start with `python3 scripts/start_office.py` and open `http://127.0.0.1:8766/` (see the V1.1 section below for ports and browser-storage origins). Console monitor moved to `/operations`; other departments and browser data retained. [Release guide](docs/agent-office-v1.md). Human-led virtual office, no automatic dispatch or successful model collaboration claim.

## Agent Office V1.1 — source connectivity

Connect an existing console source with `python3 scripts/start_office.py --connect`. The source selector never sends a provider request; file-readable, observed file growth, stream EOF and imported snapshot are distinct. See [source setup](docs/local-observability.md#v11-source-connectivity). Installed 9Router continuous logging still requires operator verification.

## Agent Office V1.1 — live telemetry

Read-only 9Router usage telemetry (Windows bridge → local SQLite collector → read-only API → Telemetry Command Center) in the unified launcher, alongside the observer-only source options. Telemetry shows collected usage records only: it does not prove provider availability, current execution or billing. [V1.1 guide](docs/AGENT-OFFICE-V1.1.md).
