# V0.9 — Dispatch Control (resilience foundation)

First actual gateway integration checkpoint, operator-reported 1 December 2026 09:34 WIB: one client attempt to Particle-1 :free, HTTP 503 in 868 ms, no draft. The console showed upstream HTTP 429, fleet_capacity_exhausted, shared provider pool, and a 256-second local account cooldown. Gateway account fallback was attempted according to the console; exact upstream count and billing unknown. No account ID, raw log, local task ID or private brief is published. This demonstrates connectivity and safe client stopping, not successful model generation or multi-agent execution.

V0.9 records gateway attempt reservations and route cooldowns in private SQLite at ~/.local/state/ai-router-lab/dispatch.sqlite3 (0700 parent and 0600 file on POSIX). The server reads this ledger via /api/dispatch and shows /dispatch. All reservations consume budget, including uncertain or crashed attempts. Job ID is bound to the exact exported envelope, including budget. SQLite BEGIN IMMEDIATE serializes reservations across processes sharing this ledger. No automatic retry. A still-reserved attempt blocks the route until reviewed; no automated clearance or repair UI in this version. Do not remove the ledger to bypass controls. A new task requires a new separately authorized brief; not a way to evade provider rate limits.

HTTP 429 or 503 triggers a conservative local five-minute cooldown from receipt completion. It is a policy delay, not evidence of upstream quota expiry. Explicit import of a prior local receipt can record an operator-reported cooldown in seconds:

```bash
python3 scripts/office_live.py --recover-run provider-RUN_ID --observed-cooldown 256 --quality
```

Replace provider-RUN_ID with the actual local run directory basename. Recovery checks the brief and intent against the manifest, validates the receipt and deduplicates run IDs. Receipt itself is local operator evidence, not cryptographically authenticated. Pre-V0.9 runs must be imported explicitly to count toward the budget; unimported runs are not known to the ledger. Do not repeat a historical task until its receipt is imported. A one-attempt task that already spent one attempt is exhausted even after cooldown. The browser cannot send work or reset counters. The registry shows at most 100 recent tasks and permits at most 10,000 recorded attempts; no secret, brief or artifact content is displayed.

Cooldown expiry requires fresh human verification; it never confirms availability. Existing terminal authorization still applies. Budget is a client-to-gateway limit per task on this machine/ledger, not an upstream model request limit or billing guarantee. Actual multi-agent orchestration and provider-backed successful draft still pending. CI uses local SQLite/temp directories and mocked gateway, not live calls. Public Pages allowlist and Smart-coding V2 unchanged.
