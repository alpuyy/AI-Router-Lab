# Agent Office Foundation 1.0

Run `python3 scripts/start_office.py` from the repository and open the printed URL (V1.1 default `http://127.0.0.1:8766/`). Director plans and Meeting handoffs live in browser storage, which is scoped per origin (scheme + host + port). Data created at `http://127.0.0.1:8765/` does not appear at `http://127.0.0.1:8766/` (or at `localhost` on any port); to keep seeing earlier plans, start with `--port 8765` and open `http://127.0.0.1:8765/`. Stop the old server first. The launcher starts local historical QA with no provider calls. Node.js is needed for pinned historical diagnostics. Advanced observer, recovery and explicitly authorized worker options remain in office_live.py. Original console monitor moved to /operations; all other existing departmental URLs remain. Public historical replay remains unchanged.

## Product features

- Eight furnished clickable pixel-style rooms, seven selectable evidence avatars, responsive dashboard, reduced-motion support and existing department navigation.
- Director briefing reuses validated browser stores and mission projection. No plan copies or mutations. Existing budgets persist.
- Resource monitor shows total recorded budget and consumed attempt slots across all ledger IDs, including reservations, failed and imported attempts. Not upstream request counts. Latest 100 task summaries and 40 attempt records; missing data is unknown. SQLite snapshot uses one transaction.
- Separate dated task/receipt timeline and clock-only console events. No claim of full audit coverage. Local GET polling every three seconds, pause/resume, task filter and agent inspector.
- Read-only degraded startup on ledger failure only without recovery/provider dispatch. Recovery/provider mode fails closed; never delete the ledger to reset budgets.
- Agent markers indicate local evidence, not active model execution. Historical QA remains separate. Successful text draft, task-specific acceptance, autonomous collaboration, availability and upstream billing remain unverified.

## Verification boundary

On 1 December 2026, the operator demonstrated V0.9.1 browser rendering: 3 plans, 2 cancelled, 1 approved, one held mission with 1/1 gateway attempts, HOLD, Particle-1 review required, Flint unknown, historical REJECT, no unlinked receipts. Private state parent mode was corrected to 0700; import succeeded. This is a screenshot checkpoint, not full browser E2E. V1.0 adds automated projection, DOM-double and HTTP tests; actual browser verification pending. Prior research archives and Smart-coding V2 unchanged. No paid dependency or model call required to open the office. Foundation release, not autonomous-agent certification.

Operator V1.0 screenshot received 1 December 2026: headquarters, eight rooms, seven avatars, three plans, held mission, 1/1 budget, timeline and historical QA rendered. Console disconnected; full interaction coverage not independently established. For V1.1 source setup see local-observability.md.
