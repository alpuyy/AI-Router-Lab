# Big Pickle router retest — BP-01

Status: executed on 2026-11-28; rate-limited, minimal response not verified.

## Question

Can the Big Pickle model, previously successful in a direct OpenCode CLI calculator trial, reliably respond through the current 9Router endpoint and support Codex coding operations?

## Controls

Keep smart-coding V2 untouched. Record the exact model ID from the local 9Router catalog, account/free-tier status, client, gateway version and test date. Confirm no paid fallback or billing changes. Use a direct model route, not a combo, to prevent fallback from obscuring the result. Keep RTK/Headroom settings unchanged for comparable coding tests.

## Stages

1. Inspect OpenCode provider and copy the exact Big Pickle model ID from the local gateway. Confirm authorized free-tier access.
2. Send one minimal Codex request using that model in an isolated workspace. Prompt: Reply with exactly BIG_PICKLE_OK. Do not modify files or run commands. Check the actual resolved provider/model in gateway logs. Stop if rate limited, unavailable, or routed elsewhere; record status and do not retry aggressively.
3. If successful, test a small coding task in a fresh directory, then repeat the standardized calculator prompt if its exact original text is available. Archive generated files separately; never overwrite previous benchmarks.
4. Verify basic functionality and record request count, elapsed time, input/output tokens, error code and resolved provider. Repeat controlled trials within confirmed quota before claiming reliability.
5. Only then consider a separate smart-coding-v3 combo and test controlled fallback without affecting the stable combo.

Record unknown metrics as unknown. A successful response alone does not prove coding compatibility or zero cost. Do not publish credentials or unsanitized logs.

## Results

Direct OpenCode CLI historical trial: 73 seconds, functional calculator and strong UI (single exploratory trial).

BP-01: Codex CLI → 9Router 0.5.123 → oc/big-pickle. Operator reported waiting more than 60 seconds without a verified final response. Router screenshot showed HTTP 429 / FreeUsageLimitError, with the message indicating the free usage limit had been reached and free models work in OpenCode. Two 429 entries were visible. One request was logged as completed: 6,074 ms duration, 1,992 ms time to first token, 4,693 input, 807 output, 256 cached tokens. These are request-level observations, not session totals; exact correlation of log entries to the prompt is not independently verified. The later dashboard health check passed.

Decision: do not promote Big Pickle into smart-coding V3 yet. Do not retry the constrained gateway repeatedly. A separate direct OpenCode CLI test (BP-02) will compare the supported client path. See [readiness study](agent-readiness.md).

Follow-up: BP-02 succeeded through the native client and BP-03 produced TaskFlow. See [native-client results](big-pickle-native.md). The router outcome remains unchanged.
