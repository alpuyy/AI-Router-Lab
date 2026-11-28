# Ordered fallback verification

On 2026-11-28 the smart-coding combo routed two successful requests to Gemini (972 and 1167 ms). Gemini credentials were then disabled temporarily for a controlled test. The router reported no active credentials, status 404, tried model 2/3, and OpenRouter Nemotron succeeded (1501 and 3924 ms). No third fallback was needed.

Restore Gemini credentials after the test. Restoration has not yet been independently verified. A successful short response is not proof of full coding quality or recovery from every failure type.
