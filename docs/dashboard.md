# Research & Analytics dashboard

The dashboard is a static site at the repository root. It uses local HTML, CSS, JavaScript, SVG assets and three CSV datasets. It makes no AI provider API calls. The only data requests are for repository-hosted CSV files. Model health is a historical observation, not a real-time service.

## Local preview (Ubuntu)

From the repository root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000 in the browser (WSL localhost forwarding permitting). Use Ctrl+C to stop. If WSL forwarding is unavailable, diagnose it locally instead of exposing the server publicly. Do not open index.html directly as file://; browser fetch restrictions may prevent CSV loading.

## Verification checklist

- Confirm all four KPI cards load and the loading status reports 3 token trials, 5 calculator trials, and 6 model observations.
- Total tokens: A 34309, B 92433, C 55367. B and C change vs A: +169.41% and +61.38%.
- Switch chart metric to duration, requests, input and output tokens.
- Gallery filters: 8 all, 5 calculator, 3 To-Do.
- Health filters: 2 verified, 1 unstable, 3 unavailable.
- Verify screenshot paths, responsive layout, keyboard focus, and browser console.
- Confirm original benchmarks with `sha256sum -c benchmarks/SHA256SUMS.txt`.
- Confirm evidence integrity with `sha256sum -c screenshots/evidence/SHA256SUMS.txt`.

The CSV parser and token aggregation were checked against repository datasets during implementation. Full browser verification is pending.

## GitHub Pages

Deployment is optional and has not been enabled. For a branch-based static deployment, review the repository contents and use repository Settings > Pages > Deploy from a branch > main > / (root). Note that publishing the root also serves files in the benchmark archive, even though the dashboard links only to source. Complete the demo security review before enabling root deployment, or use a separate reviewed publishing artifact that excludes original executable benchmarks. No release tag has been created.

Expected project URL, only after a successful deployment: https://alpuyy.github.io/AI-Router-Lab/

## Limitations

Live demos are not included in the dashboard. The original benchmark artifacts are unchanged. The results are preliminary, single-run observations; no statistical claim or billing guarantee is made.
