# Architecture

Windows hosts 9Router v0.5.123 and the optional Headroom v0.45.0 process. Ubuntu WSL 2 hosts Codex CLI v0.172.0, Node.js and isolated experiment directories. The WSL client connects to the Windows host gateway on port 20128; do not assume the gateway IP remains constant after reboot. Headroom listens on Windows loopback port 8787. 9Router sends eligible context to its compression endpoint when enabled. RTK compresses tool output independently.

## Routing
The smart-coding combo uses ordered fallback: Gemini Flash-Lite, OpenRouter Nemotron Lightning Free, then NVIDIA Nemotron Lightning. Primary and first fallback were verified using short response tests; third fallback and quality-based routing remain unverified. OpenCode was also used for separate coding trials.

## Security boundary
Keep gateway and compression services local or restricted to authorized interfaces. Do not expose them publicly. Use placeholders in versioned configuration and review provider terms and billing settings before making requests.
