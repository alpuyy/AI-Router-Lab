# Execution Desk v0.7

Actual deterministic offline preparation worker, not an autonomous coding agent. Run from repository root:

```bash
python3 scripts/office_live.py --runner-demo --quality
```

Open http://127.0.0.1:8765/runner. The demo uses a synthetic brief but creates real files and validates them. No API key, paid service, model call or package installation.

For an actual director plan, approve it in Director, select it in Execution Desk, download job JSON, then stop the server and start `python3 scripts/office_live.py --run-plan "PATH"` using the downloaded file. Confirm the plan is still approved by typing PREPARE. The export is a snapshot, not authenticated or automatically synchronized approval. No provider authorization is inferred. Browser download and local user interaction remain unverified.

Each run creates a new private directory under ~/.local/state/ai-router-lab/runs (mode 0700 on POSIX; files 0600). The worker writes brief.json, implementation-plan.md (fixed template), acceptance-checklist.json, handoff.json, SHA256SUMS.txt and report.json. It independently reads back hashes, brief, acceptance states and no-model declaration. Original repo and prior runs are not modified. Partial output may remain after error. No commands or generated code are evaluated. This is directory separation, not an OS sandbox. A cooperative local deadline is checked between stages; no hard process isolation is implemented. Provider request count is zero by construction; proposed request budget is not an actual provider limit.

PACKAGE_VERIFIED means the preparation artifacts satisfy the package contract only; software acceptance remains unknown. Historical Quality Lab remains separate. Browser server exposes only the startup receipt, not the private path, task content or artifact downloads; no write endpoints. Task plans and workflow records are unchanged. No automated model dispatch, retry, merge, rollback or live agent communication. Do not enter or export secrets. Downloaded files remain in the chosen download directory; remove them when no longer needed. Public Pages allowlist unchanged.

Tests: python3 scripts/test_office_runner.py. CI verifies real offline file creation, repeat-run isolation, tamper detection, input validation and no execution of task text; HTTP tests cover allowlist. Actual WSL browser flow is pending.

## V0.8 extension

The offline workflow above remains unchanged. A separate explicit CLI path can request a single text draft for an eligible free-route plan; see [Provider-backed execution](provider-execution.md). No browser dispatch, coding-agent shell or task-specific acceptance.
