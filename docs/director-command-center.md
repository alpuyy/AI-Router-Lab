# Director Command Center — v0.4

Local planning workflow, not an execution engine. Start from the repository root:

```bash
python3 scripts/office_live.py
```

Open http://127.0.0.1:8765/director. A console source is optional. The Operations floor link returns to the observer; use --sample, --paste, or --log PATH if desired. Existing imported events are in memory and are lost when the old process stops.

Create a plan with title, scope/acceptance criteria, candidate model, priority, maximum requests and time budget. Both budget values are integers between 1 and 30. Automatic selection is explicitly unresolved. All route choices are exploratory. A newly created plan awaits approval; an explicit confirmation records an approved plan, not authority to execute. Cancel queued or approved plans with confirmation. Cancelled plans cannot be approved again. Statuses do not imply active work, completion or actual dispatch. No paid fallback, provider requests, file edits, command execution or package installation are available through this board.

Plans and history are stored in browser localStorage for the loopback origin (scheme/host/port). Use the same browser profile and URL; clearing site data removes them. No secrets or sensitive project details should be entered. Up to 200 plans; no deletion, synchronization, backup or concurrency locking. Use one director tab. The page refuses to overwrite unreadable data. This is not encrypted storage. No task content is published to GitHub or sent to the local HTTP API. A user with access to that browser profile may be able to read it.

Approved plans can be prepared in the [Meeting Room](meeting-room.md) for human-recorded handoffs. Cancellation blocks further handoffs. The local Python server still exposes only allowlisted GET resources. Pages excludes the director HTML and JavaScript. Budgets are planning metadata, not enforced. V0.5 adds a separate [Quality Lab](quality-gate.md) for pinned archived diagnostics. It is not linked to plan execution; only a later isolated runner can enforce limits and perform approved execution. No task is inferred from a console log.

Automated tests: node scripts/test_director.cjs, including pure transition logic and a DOM/storage double; Python loopback tests check the new allowlisted resources. The operator confirmed the V0.4 page rendered in a browser; itemized browser interaction verification remains pending.
