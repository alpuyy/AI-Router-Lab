# Research methodology

## Questions
1. How do model/provider configurations compare on small frontend coding tasks?
2. Does context compression reduce end-to-end token use while maintaining functionality?
3. Can routing recover from unavailable credentials?

## Design
Use fresh sessions, empty separate workspaces, the same task prompt and model for each compression condition, unchanged RTK settings, and no concurrent agents. Record CLI and router versions, provider, model ID, date, cache counts, request count, execution time, and functional results. Measure usage by subtracting dashboard totals before and after each run; reconcile with per-request logs where possible. Cached tokens are reported separately and not added again to input plus output.

For future controlled studies, repeat each condition at least five times, randomize order, record cache state, use identical prompts and tool permissions, and report median and dispersion. Separate API reachability, streaming compatibility, coding correctness and cost.

## Acceptance tests
Calculator: arithmetic, decimal input, AC, DEL, division by zero, event handling, layout and console errors. To-do: add/edit/delete, completion, filters, search, counts, persistence after refresh, responsiveness and console errors. Record pass/fail/not tested per feature; do not infer scores from general user approval.

## Limitations
Current trials are exploratory single runs. Model output and tool-call paths vary. Dashboard aggregates may differ from visible request logs. Headroom counts only eligible compressed context, not all provider input; reported savings are not necessarily billed-token savings. Estimated cost is not an invoice. Earlier calculator prompts and settings may differ. No independent replication or statistical inference has been performed.
