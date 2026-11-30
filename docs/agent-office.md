# Agent Office — research concept

Status: initial static checkpoint replay prototype implemented in `office/`; live trace ingestion and orchestration remain planned. Adopted into roadmap 2026-11-28.

## Research objective

Investigate whether a spatial, interactive representation of AI coding workflows improves understanding of routing, errors, fallback, task handoffs and resource consumption compared with conventional tables and charts.

## Architecture and scope

The existing 9Router gateway remains the routing engine. Codex CLI and other clients remain execution interfaces. An observability layer will collect local events, validate/redact them, and produce replayable traces. The Office consumes these traces; it does not control providers in its initial version.

```mermaid
flowchart LR
    A[Coding clients] --> B[9Router]
    B --> C[Model providers]
    A -. observed events .-> D[Local trace collector]
    B -. observed events .-> D
    D --> E[Validate and redact]
    E --> F[Historical research dashboard]
    E --> G[2D Agent Office replay]
    H[Future orchestration] -. later integration .-> D
```

A provider avatar is a representation of a model endpoint, not an independent autonomous agent. Multi-agent roles require an explicit orchestrator, a later phase. The gym is a visual metaphor for observed idle/cooldown state, not model training or literal resource recovery.

## Prototype checkpoint (2026-11-30)

Five selectable stations and seven curated research checkpoints (BP-03, OR-01, OR-02, OR-03, NV-01, NV-02, NV-03), step/slider/play controls, historical station state and links to archived evidence. Checkpoints are not raw per-request traces or live status. NV-03 is included as an operator-reported regression checkpoint; no new diagnostic score is claimed. No live gateway calls. See [Advanced-coding V1 design](advanced-coding-v1.md). Automated checks cover replay state and static references; browser verification remains pending.

## Pixel campus v0.2

Six furnished rooms: Development Studio, QA Lab, Meeting Room, Gym/Cooldown, Server Room and Reception/Archive. Five selectable avatars move between illustrative positions as replay progresses. The director panel displays recorded checkpoint state and counts; the feed only includes reached checkpoints. Reset and speed controls work on replay only. Meeting and server rooms are visual placeholders, not working services. Motion is illustrative, not evidence of task handoffs; reduced-motion users receive static transitions. Small displays can scroll the floor plan. No model calls or live monitoring. V0.1 operator reported successful opening; V0.2 browser acceptance remains pending.

## Local observability v0.3

A separate loopback-only service reads explicitly selected console text files and presents bounded sanitized events on the same floor plan. A synthetic preview is labeled separately. V0.3.1 adds bounded source discovery and explicit in-memory paste import, labeled as a static snapshot. Actual gateway log file availability is not yet verified; color-marker associations are tentative, and no trace IDs or fallback destinations are inferred. Public Pages continues to expose historical replay only. See [setup and limitations](local-observability.md).

## Full MVP target

A 2D office with reception/router desk, provider workstations, server room, research lab and archive. A replay timeline displays request start, completion, errors and verified fallback transitions. Show missing metrics as unknown rather than zero. Clearly label historical, simulated and live data. A static public dashboard may replay sanitized archived events; live monitoring stays local.

## Proposed event contract (draft v0.1)

Fields: schema_version, event_id, trace_id, sequence, timestamp_utc, source, event_type, client, requested_model, resolved_model (when observed), provider (when observed), status_code (when observed), latency_ms (when measured), input_tokens and output_tokens (when reported), and evidence_kind (observed, operator_reported or simulated). Missing fields are null or omitted. Do not infer fallback from elapsed time alone. Validate ordering and correlation before replay.

Proposed event types: request_started, request_succeeded, request_failed, fallback_started, rate_limited, cooldown_started, cooldown_ended. Record only transitions supported by evidence; do not fabricate intermediate events. Future orchestration adds task and handoff events separately.

## Evaluation plan

Compare a standard dashboard with the Office on predefined tasks: identify the failing provider, reconstruct fallback order, locate latency bottlenecks, and distinguish historical from live state. Measure answer accuracy, completion time and perceived clarity. Repeat trials before drawing conclusions; report usability and performance overhead independently.

## Security and cost

No keys, raw prompts, private paths, user identifiers or raw request bodies in public traces. Local adapter must be read-only by default; no direct browser-to-gateway connection in public Pages. Respect free-tier quotas; no automatic paid fallback. Multi-agent experiments require explicit budgets, bounded tools and human approvals. Begin with local static replay and no additional paid infrastructure.

## Dependency order

Phase 2 captures minimal events during coding experiments; Phase 3 builds and verifies observability; Phase 4 implements replay-first Office; Phases 5 and 6 add orchestration and optional richer graphics. Existing GUI troubleshooting is separate.
