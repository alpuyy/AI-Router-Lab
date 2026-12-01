# Agent Office V1.1 — Live Office Connectivity

## Overview

Agent Office V1.1 extends the human-led Agent Office
foundation with persistent, read-only 9Router telemetry,
evidence-based avatar states, and a unified local launcher.

## Features

- Native Windows SQLite telemetry bridge.
- Persistent local SQLite usage history.
- Read-only telemetry API.
- Telemetry Command Center.
- Fresh, stale, and unavailable connection states.
- Evidence-based avatar activity signals.
- Unified server and collector launcher.
- Synchronization concurrency protection.
- Private state directory and file permissions.
- Explicit SQLite and HTTP resource cleanup.
- Existing dispatch budget and cooldown preservation.

## Startup

From the repository root in Ubuntu WSL:

    python3 scripts/start_office.py

Open:

    http://localhost:8766/

Press Ctrl+C to stop the launcher.

## Optional Arguments

    --port 8767
    --no-telemetry
    --no-quality

## Validation Evidence

Reported development validation:

- 52 Python unit tests passed.
- 16 collector unit tests passed.
- 12 telemetry API unit tests passed.
- 47 dashboard checks passed.
- HQ avatar and telemetry regression tests passed.
- No ResourceWarning observed in final test run.
- Local browser integration verified.
- Launcher startup and shutdown observed.

## Security Boundaries

- Localhost-only Office server.
- No automatic provider dispatch.
- No browser-triggered provider requests.
- No automatic paid fallback initiated by monitoring.
- No raw prompts or credentials collected by telemetry.
- Existing attempt budgets remain enforced.
- Runtime databases are stored outside the repository.

## Known Limitations

- Fresh telemetry does not establish provider availability.
- Usage history does not establish current execution.
- Reported cost is not verified billing.
- Initial collection covers a limited historical window.
- Upstream database replacement detection is partial.
- Avatar signals represent observed usage metadata.
- Bounded event history can omit activity during large bursts.
- DOM tests are not complete browser end-to-end tests.
- Console observer connectivity is independent of telemetry.
- Autonomous multi-agent execution is not implemented.
- The initial launcher lock conflict has not been fully diagnosed.

## Roadmap

V1.2 — Agent Workspace

Planned scope:

- Individual agent workspaces.
- Task and artifact management.
- Code diff inspection.
- Execution evidence.
- Human approval gates.
- Workspace isolation.

