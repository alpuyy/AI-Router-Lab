# Research & Analytics dashboard

The dashboard is a static site at the repository root. It uses local HTML, CSS, JavaScript, SVG assets and six CSV datasets. It makes no AI provider API calls. The only data requests are for repository-hosted CSV files. Model health is a historical observation, not a real-time service.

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

The CSV parser and token aggregation were checked against repository datasets during implementation. The operator confirmed initial browser rendering. Repeatable DOM simulation checks are available with `node scripts/test_dashboard.cjs`; they do not replace real browser or HTTP verification.

The multi-file comparison section shows BP-03, OR-01, OR-02 and NV-01 separately from the original eight-app gallery. It provides source links and eleven additional screenshots. OR-01 session token/cost fields remain blank; OR-02 duration is approximate and gateway before/after delta is conditional on isolation. Timing and test methods differ. The OR-01 daily usage snapshot is not a session total; the OR-02 gateway cost display is not actual billing. NV-01 records core functional failure and 5/11 diagnostic checks; session usage unknown. The separate remediation section records NV-02 partial recovery (5/11 to 7/11), interval-only usage and three additional evidence screenshots. NV-03 records rejected guided remediation (163 s), operator-reported creation regression and edit failure, 12 pending browser checks, conditional usage deltas and three further screenshots. No comparable diagnostic score, full browser acceptance or model-learning claim.

## Agent Office prototype

Open `/office/` from the local preview or Pages after deployment. This is a static checkpoint replay, separate from the historical tables. V0.2 includes a pixel-art floor plan, illustrative character transitions, director panel, activity feed and playback speed. Meeting/server rooms are visual placeholders. It uses seven curated records through NV-03, not live gateway traffic. The existing CI calls `scripts/test_office.cjs` for automated state, static-reference and DOM-double interaction checks; full browser testing remains pending. No API calls or credentials. The Pages allowlist includes four Office assets.

## Local-only monitor (v0.3)

The local console observer is launched separately with `python3 scripts/office_live.py --sample` or `--log PATH --from-start`. It is not part of the Pages allowlist. See [setup](local-observability.md). No raw log publication or direct gateway calls.

## GitHub Pages

Deployment uses the custom workflow `.github/workflows/pages.yml`. Pushes and pull requests to main run checks only; deployment requires a manual workflow dispatch from main. The build script verifies fourteen SHA-256 manifests and copies only an explicit allowlist of dashboard files, six CSV datasets, branding and twenty-five evidence screenshots into `_site/`. Original benchmark executables, configs, and repository metadata are excluded from the Pages artifact (they remain in the public source repository).

1. In repository Settings > Pages, choose **GitHub Actions** as the source. Do not select main/root.
2. Open Actions > Research dashboard CI and Pages > Run workflow, select main, and run it.
3. Verify both jobs succeed and open the deployment URL. Check the CSV downloads, images and filters over HTTPS.

For a local publication rehearsal, run `node scripts/test_dashboard.cjs` and `python3 scripts/build_pages.py`, then serve `_site` with `python3 -m http.server 8000 --bind 127.0.0.1 --directory _site`. No release tag has been created. The operator reports successful access to the deployed site; independent HTTP and workflow-log verification remain pending.

Public project URL (operator-reported working): https://alpuyy.github.io/AI-Router-Lab/

## Limitations

Live demos are not included in the dashboard. The original benchmark artifacts are unchanged. The results are preliminary, single-run observations; no statistical claim or billing guarantee is made.
