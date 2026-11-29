# Infrastructure recovery and credential persistence

Incident IR-01 — 2026-11-30 (UTC+7). Environment: Ubuntu WSL 2, Codex CLI 0.172.0, Windows-hosted 9Router. Scope: restore the existing smart-coding V2 access path without changing the routing combo, reinstalling software, disabling authentication or creating new credentials.

## Observed sequence

| Stage | Observation | Interpretation |
| --- | --- | --- |
| Initial launch | Missing environment variable: ROUTER_API_KEY | Codex could not access the required credential |
| Shell recovery | Variable available; child process also reported AVAILABLE | Bash export confirmed, not yet proof of Codex authentication |
| Configuration inspection | model_provider = "9router"; env_key = "ROUTER_API_KEY"; wire_api = "responses" | Provider configuration matched the intended route |
| Client restart and retry | HTTP 401: API key required for remote API access | Gateway reachable; authenticated access not established |
| Direct gateway probe | GET /v1/models with bearer credential returned 401 | Failure reproduced independently of Codex |
| Re-enter existing gateway key | Same direct probe returned HTTP 200 | Gateway accepted the newly entered credential |
| Final recovery | Persist accepted key, restart Codex daemon, launch with --model smart-coding | Operator confirmed CLI worked again |

Both a Linux and Windows npm Codex executable were present on PATH, with Linux listed first. The configured default model was Gemini Flash-Lite; the explicit --model smart-coding invocation was retained. Neither observation established a cause.

The direct 401-to-200 change after re-entering the gateway credential supports a credential mismatch or incorrect previously supplied value. Its precise cause is unknown. Restarting the daemon was part of the recovery, but stale daemon environment was not independently isolated. HTTP 200 on the models endpoint is an authentication check, not proof of model inference or fallback. The final successful CLI result is operator-reported; the resolved provider and billing were not separately checked.

## Local recovery runbook

Use the existing authorized 9Router gateway key, not an upstream provider key. Do not paste credentials into chat, Git, task definitions, screenshots, shell command arguments typed literally, or public logs. Disable shell tracing before handling secrets. The gateway base URL below is a placeholder: substitute the operator's actual configured endpoint locally.

### 1. Diagnose without printing credentials

```bash
if [ -n "${ROUTER_API_KEY:-}" ]; then
  echo "API KEY: AVAILABLE"
else
  echo "API KEY: MISSING"
fi
bash -c 'if [ -n "$ROUTER_API_KEY" ]; then echo "CHILD PROCESS: AVAILABLE"; else echo "CHILD PROCESS: MISSING"; fi'
type -a codex
grep -E '^[[:space:]]*(model|model_provider|env_key|wire_api)[[:space:]]*=' ~/.codex/config.toml
```

Inspect configuration locally; do not publish unredacted terminal output. If the key is missing or rejected, copy the active gateway key from the local dashboard and enter it without echo.

```bash
read -rsp "Enter 9Router gateway API key: " ROUTER_API_KEY
echo
export ROUTER_API_KEY
```

### 2. Check the gateway directly

Set the base URL to the actual trusted local gateway address (including /v1). Use HTTPS for non-local or untrusted networks. The recovery used a bearer-authenticated curl request to GET /v1/models, retaining only the HTTP status. For future use, the following passes the header via stdin rather than exposing the expanded credential in curl's process arguments. Run only after confirming the URL and a nonempty key.

```bash
# Replace the placeholder locally before running.
ROUTER_BASE_URL='http://<trusted-local-gateway>:<port>/v1'
if [ -n "${ROUTER_API_KEY:-}" ]; then
  printf 'Authorization: Bearer %s\n' "$ROUTER_API_KEY" |
    curl -sS --max-time 15 -H @- -o /dev/null \
      -w 'HTTP Status: %{http_code}\n' "$ROUTER_BASE_URL/models"
else
  echo "API KEY: MISSING"
fi
```

200: credential accepted for this endpoint. 401: check key and gateway authorization configuration. Connection errors: inspect local service/network before model troubleshooting. This probe does not submit an inference prompt. Do not weaken gateway authentication.

### 3. Persist only the accepted key

The recovery stored an exported variable in a user-only file outside the repository, then sourced that file from interactive Bash startup. The following is a guarded example for Bash; review existing startup settings before changing them.

```bash
if [ -n "${ROUTER_API_KEY:-}" ]; then
  (
    umask 077
    mkdir -p "$HOME/.config/ai-router-lab" &&
    chmod 700 "$HOME/.config/ai-router-lab" &&
    printf 'export ROUTER_API_KEY=%q\n' "$ROUTER_API_KEY" > "$HOME/.config/ai-router-lab/env" &&
    chmod 600 "$HOME/.config/ai-router-lab/env"
  ) && {
    grep -Fxq 'source ~/.config/ai-router-lab/env' ~/.bashrc ||
      printf '\nsource ~/.config/ai-router-lab/env\n' >> ~/.bashrc
    source ~/.bashrc
  }
else
  echo "Refusing to persist an empty API key."
fi
```

This is plaintext local storage with restricted permissions, not an encrypted secret manager. It does not protect against processes running as the same user or privileged access. Never publish the file; rotate credentials if exposed. Interactive Bash startup does not automatically cover all launchers or services.

### 4. Restart and verify

Close active Codex sessions first. The observed CLI accepted the daemon restart workflow; check local command help if a different version does not support it.

```bash
source ~/.config/ai-router-lab/env
codex app-server daemon restart
codex --model "smart-coding"
```

Send a minimal prompt and inspect the local gateway log to confirm the resolved route. Avoid repeated attempts after authorization or quota failures. The operator reported successful CLI access after recovery.

## Follow-up

- Fresh terminal and desktop shortcut after recovery: not yet verified.
- VS Code task and Ctrl+Alt+A shortcut after recovery: not yet verified.
- Persistence across Windows/WSL restart: not yet verified.
- Resolved upstream provider, actual billing and third fallback: not revalidated.
- Consider a local secret manager and a credential-safe preflight check in future infrastructure work.

No key values, machine/user identifiers, private network addresses or raw logs are published. The stable combo and original benchmark artifacts remain unchanged.
