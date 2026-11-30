# NV-03 — Feedback-guided remediation (regression observed)

30 November 2026. Requested NVIDIA NIM Nemotron Lightning route via Codex 0.172.0 and 9Router. Codex Worked for: 163 s. Parent NV-02, archived in 229812b. Operator reported Add Task and Edit Task fail in browser; other 12 acceptance items pending. Creation regression relative to NV-02 is observed; edit was not independently browser-verified in NV-02.

Static review: node --check passes. The script defines init() but does not invoke it, and listeners are registered only within setupEventListeners reached through init(). This explains the reported inert form. Search input exists in HTML but is not wired in JS. CSS byte-identical to NV-02. Filter state and global count logic were changed, but behavior is not independently validated. No new diagnostic harness score is asserted. Full browser acceptance not achieved. No repair by reviewer.

9Router Today before/after: requests 127/137; input 4824899/5133465; cached 3681984/3681984; output 128580/139691; daily estimated cost display ~USD 0.00 both. Deltas: 10 requests, 308566 input, 0 cached, 11111 output, 319677 input+output. Conditional on interval isolation; actual billing unverified.

Recommendation: stop repeated manual remediation, retain NV-03 as rejected candidate; keep NV-02 baseline unchanged (partial recovery, not release-ready). Propose quality gate, automatic regression checks, and preservation of prior versions for future workflow. No autonomous healing or causal effectiveness claim. Archive preserved separately; see repository history for publication.
