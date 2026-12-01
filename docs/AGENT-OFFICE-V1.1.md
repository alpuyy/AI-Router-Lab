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

    http://127.0.0.1:8766/

Press Ctrl+C to stop the launcher.

Director plans and Meeting handoffs live in browser storage, which is scoped per origin (scheme + host + port). Data created at `http://127.0.0.1:8765/` does not appear at `http://127.0.0.1:8766/` (or at `localhost` on any port); to keep seeing earlier plans, start with `--port 8765` and open `http://127.0.0.1:8765/`.

### Console source options (observer-only)

The launcher forwards the V1.1 source-connectivity options to the office server. They never dispatch to a provider.

    --connect | --log FILE | --stream | --paste | --sample
    --from-start   (needs --log or --connect)
    --root DIR     (repeatable, needs --connect)

`--connect`, `--paste` and `--stream` are interactive: the server inherits your terminal and the launcher waits up to 300 s for it to become ready. All other modes run detached from stdin and time out after 20 s.

## Optional Arguments

    --port 8767
    --no-telemetry
    --no-quality

## Validation Evidence

Operator-reported browser checkpoint (screenshot, 2026-12-01):

- Header `AGENT OFFICE / LIVE CONNECTIVITY 1.1`; Telemetry Command Center shown.
- Connection Fresh; 20 collected records; 100 % recorded success rate (over those 20 records only).
- 680,678 input, 12,899 output, 693,577 total tokens; cursor 719.
- Dispatch ledger available; no automatic dispatch; Agent Inspector working.
- `Console observer: disconnected` (independent of telemetry). The browser "To exit full screen" message is a browser overlay, not application output.

Independent re-run on branch `feat/agent-office-v1.1` merged with `main` (2026-12-01, Linux, Python 3.13, Node 22; run with `PYTHONPATH=scripts` and `-W error::ResourceWarning`):

- 65 Python unit tests passed: 3 dispatch ledger, 10 office live (includes source connectivity), 4 office runner, 5 provider worker, 4 quality gate, 19 collector (`router_sqlite`), 12 telemetry API, 8 launcher (`test_start_office`, new: option validation and forwarding, no dispatch flags). No ResourceWarning.
- 6 Node suites passed (`test_dashboard`, `test_director`, `test_hq`, `test_meeting`, `test_mission`, `test_office`); DOM-double tests, not full browser E2E.
- Launcher smoke test (`--sample --no-telemetry`): server ready, HQ header served, `/api/telemetry` returned `unavailable` as expected without a collector, a request with a foreign `Host` header was rejected with HTTP 403, SIGINT shut everything down cleanly.
- Operator-reported cold restart (2026-12-01): launcher stopped with Ctrl+C and started again; at `http://127.0.0.1:8766/` the header `LIVE CONNECTIVITY 1.1`, Telemetry Command Center with Fresh status and collected records were shown again. Records beyond the first 20, upstream database replacement and the launcher lock conflict were not tested.
- Not exercised here: `router_bridge.cjs` (requires Windows `win32` and a real 9Router database).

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
- Initial collection covers a limited historical window: the first bridge call without a cursor reads only the latest 20 usage rows, so token totals describe those records (cursor 719 is the newest row id), not total gateway usage.
- The server listens on IPv4 `127.0.0.1` only. On some Windows setups `localhost` resolves to IPv6 (`::1`) and the page does not load; use `http://127.0.0.1:8766/` (operator-reported on 2026-12-01: `localhost:8766` showed nothing while `127.0.0.1:8766` worked).
- Browser storage is per origin; moving between `127.0.0.1:8766`, `127.0.0.1:8765` or any `localhost` address hides earlier Director/Meeting data.
- Upstream database replacement detection is partial.
- Avatar signals represent observed usage metadata.
- Bounded event history can omit activity during large bursts.
- DOM tests are not complete browser end-to-end tests.
- Console observer connectivity is independent of telemetry.
- Autonomous multi-agent execution is not implemented.
- The initial launcher lock conflict has not been fully diagnosed.
- CI (`pages.yml`) runs only the dashboard test and the Pages build; the Python and office test suites are not run automatically.

## Roadmap

V1.2 — Agent Workspace

Planned scope:

- Individual agent workspaces.
- Task and artifact management.
- Code diff inspection.
- Execution evidence.
- Human approval gates.
- Workspace isolation.

