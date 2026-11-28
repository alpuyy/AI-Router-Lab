# Big Pickle router retest — planned

Status: protocol drafted; no new requests executed or results recorded.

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

Pending operator execution. Direct OpenCode CLI historical trial: 73 seconds, functional calculator and strong UI (single exploratory trial). Previous 9Router access encountered rate limiting. These are historical observations, not current availability.
