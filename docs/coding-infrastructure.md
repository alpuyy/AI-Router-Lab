# Coding infrastructure — Phase 2 checkpoint

Date: 2026-11-28 (local operator session, UTC+7)

## Objective

Make the existing smart-coding route easier to access without changing its provider order or requiring new paid credentials. This checkpoint records operator-reported results and diagnostic observations, not a controlled performance comparison.

## Working access paths

| Access path | Status | Evidence basis |
| --- | --- | --- |
| Codex CLI in Ubuntu WSL 2 | Working | Operator-reported launch with smart-coding |
| Windows desktop launcher and custom icon | Working / configured | Operator-reported setup |
| VS Code Remote WSL workspace | Working | Operator screenshot and terminal session |
| VS Code task and Ctrl+Alt+A shortcut | Working | Operator confirmed task/shortcut launch |
| Official Codex graphical sidebar | Unresolved; deferred | Two extension versions produced renderer timeouts |

The tested workspace was a separate local test project, not the benchmark archive. A task launching `bash -ic 'codex --model smart-coding'` in the workspace directory provides an integrated terminal workflow. The operator's existing shell/configuration supplies the router credentials; do not store credentials in tasks or commit them.

Example workspace task (merge into existing tasks rather than overwrite):

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "AI-Router-Lab: Smart Coding",
      "type": "shell",
      "command": "bash",
      "args": ["-ic", "codex --model smart-coding"],
      "options": {"cwd": "${workspaceFolder}"},
      "presentation": {"reveal": "always", "focus": true, "panel": "dedicated", "clear": true},
      "problemMatcher": []
    }
  ]
}
```

Example user keybinding (merge into existing keybindings):

```json
{
  "key": "ctrl+alt+a",
  "command": "workbench.action.tasks.runTask",
  "args": "AI-Router-Lab: Smart Coding"
}
```

These are illustrative setup instructions; verify shell environment and shortcut conflicts locally.

## Deferred investigation: Codex sidebar and WSL compatibility

Observed on extension versions 26.1120.50957 and 26.1007.21434: app-server startup/initialize messages followed by `renderer_ready_timeout` (configured timeout 30,000 ms). Downgrading did not resolve the problem. The older-version attempt logged elapsed time of 34,667 ms and receipt of a Webview message.

Sanitized observations from the operator's Developer Tools log:

- Remote extension host repeatedly became unresponsive and reconnected after socket timeouts.
- Remote agent initialization took 49,936 ms in one observation; this is a separate timing metric, not proof of the renderer timeout's cause.
- Copilot Chat reported an API-proposal mismatch; GitHub authentication and WSL extensions emitted navigator migration warnings.
- Auto-update activity for the Codex extension was logged; the final installed version was not rechecked.
- A font resource was blocked by Content Security Policy. Its relationship to the Codex failure is unconfirmed.
- A plugin-catalog request returned HTTP 401 and a plugin manifest emitted a prompt-length warning. Neither establishes a failure of the 9Router model endpoint.

The root cause remains unknown. No GUI-originated smart-coding request or fallback was validated. Raw logs and personal paths are intentionally excluded from publication.

## Follow-up research

1. Record VS Code/WSL versions and resource usage; isolate optional extensions and reproduce on a clean profile without changing the working CLI configuration.
2. Compare remote-host readiness and Codex renderer startup across controlled trials. Do not weaken Content Security Policy.
3. If necessary, evaluate an alternative OpenAI-compatible GUI against the local gateway with explicit routing and billing verification.
4. Re-test Big Pickle via 9Router independently. Its direct OpenCode CLI calculator trial worked, but router access previously encountered rate limiting; do not add it to the stable combo without validation.
5. Evaluate advanced-coding, model metadata, vision, and CRUD/full-stack benchmarks in separate experiments.

## Decision

Defer GUI troubleshooting to follow-up research. Keep the working CLI/task/shortcut workflow and existing smart-coding V2 configuration unchanged. No new model rankings, cost guarantees, or release claims are made.

## 2026-11-30 recovery checkpoint

IR-01: CLI access restored after a missing environment variable and HTTP 401 gateway authentication failure. A direct authenticated models request changed from 401 to 200 after re-entering the existing gateway key; the operator then confirmed successful smart-coding access after local credential persistence and daemon restart. See [incident record and recovery runbook](infrastructure-recovery.md). Desktop launcher, VS Code shortcut and cold-restart persistence need post-recovery verification. No routing changes or GUI fix claimed.
