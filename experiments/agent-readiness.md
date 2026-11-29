# Endpoint health versus coding-agent readiness

Checkpoint recorded 2026-11-29; observations from 2026-11-28 (local operator session, UTC+7). Evidence basis: operator-reported elapsed times and transcribed dashboard/log screenshots. Raw screenshots and sensitive logs are not republished in this checkpoint.

## Research question

Does passing a lightweight gateway health check predict readiness for an actual coding-agent session?

## Observations

| Experiment | Model | Dashboard health | Codex via 9Router | Reported session wait |
| --- | --- | --- | --- | --- |
| BP-01 | Big Pickle | Pass | HTTP 429; final response unverified | >60 s |
| AC-01 | DeepSeek V4.1 Flash | Pass | HTTP 429; final response unverified | >120 s |

BP-01 used the prompt in the [Big Pickle protocol](big-pickle-retest.md). AC-01 requested exactly MODEL_OK without modifying files or running commands. Both used direct model routes, with RTK on and Headroom off as instructed; those settings were not independently rechecked.

| Logged request observation | BP-01 | AC-01 |
| --- | ---: | ---: |
| Duration (ms) | 6074 | 2465 |
| Time to first token (ms) | 1992 | 951 |
| Input tokens | 4693 | 4819 |
| Output tokens | 807 | 152 |
| Cached tokens | 256 | 896 |

These are individual completed request metrics transcribed from logs, not session totals or proof that the expected answer was delivered. Cached tokens are not added to input totals. Exact request correlation, quota scope and billing were not independently verified.

The later OpenCode Free health-check snapshot showed five passes (Big Pickle, MiMo V2.6 Flash, DeepSeek V4.1 Flash, Nemotron 3.5 Super V1, Nemotron 3.5 Lightning) and three failures (Muse Spark 1.2, Muse Spark 1.3, Union Alpha). The other six models were not retested through Codex in this checkpoint. This is a historical snapshot, not a current availability guarantee.

## Interpretation

The health check and agent request used different request shapes in the observed logs, including Responses-to-OpenAI conversion and tool definitions on the agent path. Client eligibility, request size, quota scope, conversion and streaming are possible factors, not established causes. Neither HTTP 429 nor passing a health check establishes the quality of the underlying model. Do not bypass provider limits or retry aggressively.

## Next experiment: BP-02

Use the supported direct OpenCode CLI path, in a fresh directory, after confirming the exact native model ID and that it is currently offered for free. First list the available models locally, then submit the same minimal prompt as BP-01 once. Use a 120-second stopping rule and record response, elapsed time, model ID, any error and available usage data. Stop on rate limit; no paid fallback. If the response succeeds, a later controlled coding task may evaluate functional quality. A cross-client comparison is exploratory, because the clients differ in context and tooling.

## Follow-up outcome (2026-11-30)

BP-02 returned BIG_PICKLE_OK through native OpenCode. BP-03 also generated a three-file frontend application; see [native-client results](big-pickle-native.md). This does not validate the 9Router path or establish quota causality.

## Implications for Agent Office

Represent endpoint health and agent readiness separately. Capture a rate-limit observation without inventing a fallback or completed task. A provider avatar represents observed state, not autonomous agency. The public dashboard remains historical and does not make gateway requests.

[Dataset](../datasets/agent_readiness.csv). Blank CSV cells indicate unknown or not applicable values; elapsed_gt_s is a lower bound, not an exact duration.
