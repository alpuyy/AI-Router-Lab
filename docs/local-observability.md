# Agent Office v0.3 — local console observer

This is a new local-only monitor, separate from the public checkpoint replay. No direct 9Router API, database, paid model call, or credentials are needed. The adapter targets the console text format observed in earlier research; actual file availability and format on the installed 9Router version still need local confirmation. A bounded, opt-in discovery assistant is available; compatible files and continuous logging on the installed gateway still require local confirmation.

## Open the synthetic preview

From repository root in Ubuntu / WSL:

~~~bash
python3 scripts/office_live.py --sample
~~~

Open http://127.0.0.1:8765/ in a browser (WSL localhost forwarding must be available). The sample is explicitly labeled simulated; no provider traffic occurs. Ctrl+C stops the observer. If the port is occupied, use --port 8766 and the printed URL.

## Connect to your own logs

From the repository root, stop any previous sample server with Ctrl+C, then run:

~~~bash
python3 scripts/office_live.py --discover
~~~

The assistant checks candidate 9Router directories under the current Linux home and, on WSL with Windows interoperability, the current Windows user's roaming AppData directory. It checks only bounded tails of regular .log / .log.N files, skips symlinks and sensitive filenames/directories, and lists candidates with recognizable event lines. It does not access SQLite, configuration or credential files, or enumerate other Windows users. No source is followed until you explicitly select its number. Candidates are not proof that a file is actively updated. If needed, use --discover --root PATH to specify an application log directory. Search is bounded (three subdirectory levels, 4,000 directory entries, 80 candidate files, 64 KiB per file); files outside these limits may be missed.

If no file is available, choose P, or launch directly with --paste. Copy timestamped console lines from the 9Router window, paste into Ubuntu, then type END_LOG on a new line and press Enter. The snapshot is imported in memory (up to 524,288 characters), labeled operator-reported and not live. No raw log file is created by the importer. It does not automatically read your clipboard. Avoid copying credential text. Ctrl+C stops the monitor; imported events are not persisted. Open the printed localhost URL.

## Observe actual console text

Use an existing UTF-8 9Router console log file, if your installation produces one, or save copied console text as a local .log file outside the repository. Do not publish raw logs. The monitor does not assume any specific 9Router log directory.

~~~bash
python3 scripts/office_live.py --log "$HOME/router-console.log" --from-start
~~~

Replace the path with the actual file. --from-start reads existing complete lines and follows appended lines. Without it, the initial existing content is skipped. A saved static export is an imported snapshot, not a continuous stream; updates require the underlying file to receive new lines. The adapter handles common file replacement/truncation but cannot guarantee lossless ingestion during rotation or rapid replacement. Do not redirect an already-running gateway unless you understand the local process setup.

## Event contract

Parser recognizes timestamped POST with explicit requested/resolved route, DONE with duration and optional token counts, ERROR with HTTP status and explicit route, and FALLBACK notices. Clock is recorded as printed, with no invented date/timezone. Only exact known route aliases are exported; unknown route strings and message bodies are discarded. Color marker association is tentative and ambiguous overlaps are left unattributed. No request ID or trace ID is inferred. Fallback notice is not proof of successful fallback or destination. Missing metrics are null, not zero. A recorded rate limit is historical, not a prediction of current quota. Counts refer to parsed lines, not unique requests.

## Director Command Center v0.4

After starting the local server, open `/director` to manage plans even without a console source. The task board is a separate browser-local store, not the observer event stream. See [director workflow](director-command-center.md). No execution endpoints are added.

## Safety and limitations

Read-only file reader, loopback-only HTTP server, strict static allowlist, no write endpoints, no cross-origin permission, Host validation. Events are bounded to the latest 300 in memory; aggregate counts are process-local. No raw logs are served or stored by this tool. Do not publish local.html or local.js; Pages allowlist remains unchanged. The UI polls the local observer, not 9Router, every 1.5 seconds; pause stops automatic refresh. No active health checks, token billing estimates or automatic task dispatch. Live status depends on the actual log source. On 30 November 2026 the operator imported an actual console excerpt and reported a successful browser display: 20 recognized lines (9 starts, 10 completions, 1 HTTP 400 error, no fallback notices). The final completion showed 2139 ms, TTFT 980 ms, 46,328 input and 132 output tokens, with tentative marker association. This validates that imported excerpt, not continuous file capture or live integration. Raw logs and screenshot are not published here.

Automated tests: python3 scripts/test_office_live.py. They exercise synthetic parsing, privacy, ambiguous completion, partial lines, tail offsets, bounded history, restricted discovery, in-memory import and local HTTP serving. Existing CI invokes these tests; no model requests.

## V1.0 navigation

The root URL now opens headquarters; original console monitor is at `/operations`. Existing observer flags and evidence semantics remain. `python3 scripts/start_office.py` launches headquarters without dispatch.

## V1.1 source connectivity

Start with `python3 scripts/start_office.py --connect` to discover compatible files, then select a listed number. Discovery is bounded and may find none; choose P to import a static snapshot, Q to exit. No request or 9Router configuration change. For a known regular source use `python3 scripts/start_office.py --log "/actual/path.log" --from-start`. Without --from-start the initial file backlog is skipped. A readable file alone is not live activity; recent observed file growth is distinguished from initial backlog. File absence is retried locally. File replacement/truncation is best effort, not lossless. Only regular files, no symlinks or special input files.

For an operator-selected external console text producer, pipe its stdout into `python3 scripts/start_office.py --stream`. This is a generic adapter; no assumption of a specific 9Router CLI or producer command. It parses complete bounded lines, does not persist raw logs, and marks EOF as ended. Restart to reconnect. Stream evidence is operator-streamed, not authenticated provider traces. A static copy piped in is not a continuous source. Never pipe credential dumps or start model requests for monitoring.

Headquarters displays last successful source read age, last event ingestion age, recent source growth/input age, recognized line count and source state. These are observer times, not provider event times. File-growth state expires after 30 seconds; quiet files are not necessarily offline. No active health probes, no source path or raw text served. Source polling/streaming uses no API key. Existing ledger and explicit dispatch policy unchanged. V1.0 rendered in operator browser on 1 December 2026, with 3 plans, 1/1 gateway slots and actual receipt timeline; console source was disconnected. V1.1 continuous installed 9Router connection is pending operator verification. Automated file/stream tests use fixtures, not live model calls.
