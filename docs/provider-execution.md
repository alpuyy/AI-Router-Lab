# V0.8 — Single-gateway text draft worker

This is an explicit, limited real model request path, not a coding-agent shell or autonomous collaboration engine. CI uses mocked HTTP connections, never an actual provider. Use V0.7 offline worker freely without credentials.

1. In Director, create and approve a real, non-sensitive task. Select Particle-1 or Flint. The auto, Gemini, Nemotron and native OpenCode choices are not eligible for this worker.
2. In Execution Desk, download the approved plan JSON. The export is a local snapshot, not authenticated authorization; confirm it is still approved.
3. Confirm in your own 9Router installation that the exact requested :free model is available and that gateway-side retries/fallback will not route to paid providers. No availability, pricing, billing or upstream request count is verified by this worker. Do not send if the policy is uncertain.
4. Stop the prior local server. From the repo, run:

```bash
python3 scripts/office_live.py --provider-plan "/actual/path/office-job-ID.json" --gateway http://172.24.160.1:20128 --quality
```

Replace the path and example IP with actual values; the IP may change. Loopback or RFC1918 numeric IPv4 only, HTTP port 20128; no redirects or environment proxy. Never send a gateway credential to an untrusted host; HTTP is unencrypted. Use a trusted local gateway on your own machine/WSL network. The brief is transmitted to the configured gateway and upstream service. No secrets or private data in the brief.

The CLI displays the requested model and title and requires SEND ONE. Uses ROUTER_API_KEY or hidden terminal input; never stores the key. Sends at most one client HTTP POST /v1/chat/completions, stream false, 1024 requested output tokens, no tools or extra calls; no client retry or fallback on errors. Socket timeout is per operation (up to 90 seconds), not a hard wall-clock or upstream cancellation guarantee. Actual gateway upstream fanout, output limit enforcement, route and billing remain unknown. Stop and review on 429/error; no repeat automatically.

Run artifacts are written to a fresh private run directory outside repo. draft.txt is untrusted text, not executed. Intent, brief, checksum manifest and report are saved. Browser at http://127.0.0.1:8765/runner receives only the sanitized receipt, not brief, key, draft contents or private paths. DRAFT_RECEIVED is not acceptance; independent task checks remain unknown. A non-stop or missing completion reason holds the result. If a request times out, upstream execution may have occurred. A storage or server failure after dispatch does not authorize retry. Review the gateway log and existing run folder before any further attempt.

This worker does not run Codex/OpenCode or execute generated code. No arbitrary command execution, browser mutation endpoint, paid fallback from client, or automatic model selection. Smart-coding V2 unchanged. Future multi-agent orchestration needs isolation, actual route and billing safeguards, task-specific tests and authorization. Public Pages unchanged.

Tests: python3 scripts/test_provider_worker.py (mocked transport, not a live gateway test).

## V0.9 dispatch guard

See [Dispatch Control](dispatch-control.md). A local persistent reservation now consumes an attempt before dispatch. Import prior V0.8 receipts explicitly before attempting the same task. No automatic retries or budget resets.
