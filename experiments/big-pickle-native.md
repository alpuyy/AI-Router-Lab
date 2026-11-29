# Native OpenCode — BP-02 and BP-03

Checkpoint: 2026-11-30 (UTC+7). Evidence: operator terminal transcript, browser screenshot, and project-scoped before/after OpenCode JSON statistics, transcribed into a sanitized CSV. Raw logs and screenshots containing local paths are not published.

## BP-02: minimal response

Native model catalog returned `opencode/big-pickle`. The top-level --model flag was rejected locally; no model request was made by that failed command. The supported command succeeded:

```bash
opencode run --model "opencode/big-pickle" "Reply with exactly BIG_PICKLE_OK. Do not modify files or run commands."
```

Output: BIG_PICKLE_OK. Duration, billing and token usage were not measured for BP-02. This contrasts with BP-01 via Codex/9Router (429 and no verified final response). The native path passed one minimal trial; differences in client, time, request shape and quota prevent causal attribution. Big Pickle remains excluded from the stable router combo.

## BP-03: multi-file TaskFlow

OpenCode v2.4.2, native model opencode/big-pickle, fresh workspace, one prompt. See [exact benchmark prompt](multifile-taskflow-prompt.md).

| Metric | Result |
|---|---:|
| Shell wall time | 315.077 s |
| Sessions / prompts / steps | 1 / 1 / 28 |
| Input / output tokens | 55,854 / 40,620 |
| Input + output subtotal | 96,474 |
| Reasoning tokens | 10,701 |
| Cache read / write | 876,544 / 0 |
| Reported cost | USD 0 |
| Tool calls (reported successful) | 27 (27) |
| Shell / edit / write calls | 14 / 10 / 3 |
| Subagents | 0 |
| Agent-generated DOM harness | 36/36 |
| Additional self-checks | 6/6 |

Baseline JSON reported zero sessions, steps, tokens, cost and tool calls. Post-run JSON matched the model and one session. Cache and reasoning counts are reported separately; do not infer an all-inclusive total or cache savings without validating accounting semantics. Reported cost is not an independently verified bill. The shell wall time is from the terminal transcript, not the stats range.

The agent generated index.html, style.css, script.js; reviewed and edited validation, date handling, search, styling and keyboard focus. Several simulated DOM harness attempts failed; the agent diagnosed and revised the harness. The transcript reports final 36/36 functional checks and six additional persistence/text-rendering checks passing, syntax check success, 39 unique HTML IDs and no external HTTP references detected by its HTML scan. These are self-tests, not an independent browser/security audit. Tool-call success is the client's aggregate metric, not a count of passing tests.

The operator opened TaskFlow in a browser (dashboard, empty state, controls visible) and reported a positive result after being asked to test features. Individual browser pass/fail outcomes, responsive viewport checks, and source review were not supplied. No numerical UX or functionality score is assigned. The three original files and a cropped evidence screenshot still need to be archived.

## Decision and next steps

Accept BP-03 as an exploratory frontend multi-file baseline, not a full-stack or multi-agent benchmark. Preserve the native OpenCode route and existing smart-coding V2. Repeat the same prompt for authorized free-tier candidates; archive original source files and run a consistent independent acceptance test. Do not claim a model ranking from one trial.

## Agent Office relevance

Observed aggregate tool counts can populate an activity summary; they cannot reconstruct ordered or timestamped individual tool events. The execution transcript supports broad observed stages (inspect, generate, review, test, diagnose, retest, deliver). Future replay must identify evidence provenance and distinguish observations from animation or simulation. No live monitoring or autonomous collaboration is implemented by this checkpoint.

[Sanitized dataset](../datasets/multifile_benchmarks.csv).
