# NV-02 — Blind remediation protocol

Prepared 30 November 2026; executed, partial remediation archived. See [NV-02 review](nemotron-nv02-review.md) for results and [NV-03 protocol](nv03-remediation-protocol.md) for the next trial. Parent NV-01, archived source commit 7ea7001064668a6b7082e6f2bb668a039987d7ee. Same requested NVIDIA NIM route, Codex 0.172.0 and 9Router configuration where available. This is an exploratory same-route debugging trial, not evidence of model learning or autonomous multi-agent collaboration.

## Isolation and measurement

Create a new empty workspace outside the repository. Copy only NV-01 index.html, style.css and script.js from the archived directory, verify byte identity before starting, and use a fresh Codex session (no resume). Do not provide the review, diagnostic harness, failing line numbers, or prior conversation. No changes to gateway combo or paid fallback. Capture Usage Today before launch and after completion, avoid unrelated requests, retain sanitized route/error logs and Codex Worked for. Record elapsed time basis explicitly. Stop on exhausted quota or sustained incompatibility; do not repeatedly retry. Daily delta attribution is conditional; actual billing unverified.

## Standard remediation prompt

```text
The existing Task Management Dashboard has a user-reported issue: clicking Add Task after entering a valid title does not create a task.

Investigate the existing application, reproduce the issue if possible, identify the root cause, and repair it. Review the complete application against these original requirements:

1. Separate the application into index.html, style.css, and script.js.
2. Implement create, read, update, and delete operations for tasks.
3. Support task priorities: Low, Medium, High.
4. Support task statuses: To Do, In Progress, Done.
5. Include task search and filtering by status and priority.
6. Display dashboard statistics for all task statuses.
7. Persist tasks and theme preferences using LocalStorage.
8. Implement dark and light modes.
9. Create a modern, professional, responsive interface.
10. Validate required inputs and confirm task deletion.
11. Include an empty state and helpful user feedback.
12. Ensure all buttons and features work correctly.

Preserve the existing design and structure where practical. No external libraries, frameworks, CDN dependencies, backend, paid APIs, or package installation. Only modify files within the current workspace. The application must run by opening index.html. Perform syntax and functional checks using appropriate tools available locally. Report the root cause, changes, actual test results, and any checks you could not perform. Do not claim browser testing unless it was actually performed.
```

## Acceptance and evidence

Keep the original diagnostic harness unchanged; run it against the repaired script using its path argument. Original baseline 5/11, target 11/11 if interfaces remain compatible. If a legitimate refactor changes internal interfaces, report harness incompatibility rather than treating it as a functional failure, and separately map equivalent behavior tests. Do not give harness to the agent before the first repair attempt. Verify search (missing in NV-01), CRUD including delete cancellation, combined filters, global statistics, reload persistence, theme persistence, blank title rejection, empty state and responsive browser behavior. Record pass/fail/not tested independently, not just agent claims. Archive repaired files and diff separately with new SHA-256 manifest; report duration, usage, failures and remaining limitations. Never replace NV-01 originals.
