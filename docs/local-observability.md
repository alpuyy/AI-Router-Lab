# Agent Office v0.3 — local console observer

This is a new local-only monitor, separate from the public checkpoint replay. No direct 9Router API, database, paid model call, or credentials are needed. The adapter targets the console text format observed in earlier research; actual file availability and format on the installed 9Router version still need local confirmation. No automatic log discovery or capture is claimed.

## Open the synthetic preview

From repository root in Ubuntu / WSL:

~~~bash
python3 scripts/office_live.py --sample
~~~

Open http://127.0.0.1:8765/ in a browser (WSL localhost forwarding must be available). The sample is explicitly labeled simulated; no provider traffic occurs. Ctrl+C stops the observer. If the port is occupied, use --port 8766 and the printed URL.

## Observe actual console text

Use an existing UTF-8 9Router console log file, if your installation produces one, or save copied console text as a local .log file outside the repository. Do not publish raw logs. The monitor does not assume any specific 9Router log directory.

~~~bash
python3 scripts/office_live.py --log "$HOME/router-console.log" --from-start
~~~

Replace the path with the actual file. --from-start reads existing complete lines and follows appended lines. Without it, the initial existing content is skipped. A saved static export is an imported snapshot, not a continuous stream; updates require the underlying file to receive new lines. The adapter handles common file replacement/truncation but cannot guarantee lossless ingestion during rotation or rapid replacement. Do not redirect an already-running gateway unless you understand the local process setup.

## Event contract

Parser recognizes timestamped POST with explicit requested/resolved route, DONE with duration and optional token counts, ERROR with HTTP status and explicit route, and FALLBACK notices. Clock is recorded as printed, with no invented date/timezone. Only exact known route aliases are exported; unknown route strings and message bodies are discarded. Color marker association is tentative and ambiguous overlaps are left unattributed. No request ID or trace ID is inferred. Fallback notice is not proof of successful fallback or destination. Missing metrics are null, not zero. A recorded rate limit is historical, not a prediction of current quota. Counts refer to parsed lines, not unique requests.

## Safety and limitations

Read-only file reader, loopback-only HTTP server, strict static allowlist, no write endpoints, no cross-origin permission, Host validation. Events are bounded to the latest 300 in memory; aggregate counts are process-local. No raw logs are served or stored by this tool. Do not publish local.html or local.js; Pages allowlist remains unchanged. The UI polls the local observer, not 9Router, every 1.5 seconds; pause stops automatic refresh. No active health checks, token billing estimates or automatic task dispatch. Live status depends on the actual log source. Full browser validation and actual installed gateway integration remain pending.

Automated tests: python3 scripts/test_office_live.py. They exercise synthetic parsing, privacy, ambiguous completion, partial lines, tail offsets, bounded history and local HTTP serving. Existing CI invokes these tests; no model requests.
