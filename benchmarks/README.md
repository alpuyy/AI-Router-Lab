# Benchmark application archive

Eight operator-supplied AI-generated frontend applications were archived in [commit 9961efe](https://github.com/alpuyy/AI-Router-Lab/commit/9961efeefaad355b2a463d910430a21995eebc4f) on 2026-11-28. Preserve these artifacts, including defects, as experimental evidence.

| Application | Source | Operator observation |
|---|---|---|
| [Gemini calculator](calculator/gemini-flash-lite/) | Gemini 3.5 Flash-Lite | Working, good UI |
| [NVIDIA calculator](calculator/nvidia-nemotron/) | Nemotron Lightning | Operation defects |
| [OpenRouter calculator](calculator/openrouter-nemotron/) | Nemotron Lightning Free | Working, layout issues |
| [OpenCode calculator](calculator/opencode-nemotron/) | Nemotron Lightning Free | Operation defects |
| [Big Pickle calculator](calculator/opencode-big-pickle/) | OpenCode Big Pickle | Working, strong UI |
| [To-Do A](todo-list/experiment-a/) | RTK only | Reported acceptance met |
| [To-Do B](todo-list/experiment-b/) | RTK + Headroom, 3000 ms | Reported acceptance met |
| [To-Do C](todo-list/experiment-c/) | RTK + Headroom, 10000 ms | Reported acceptance met |

## Verification

- All 14 source files and the checksum manifest were confirmed present on GitHub.
- The operator reported passing `node --check` for all three To-Do List scripts and no matches in an initial credential-pattern scan. This is not a comprehensive security audit.
- From the repository root, run `sha256sum -c benchmarks/SHA256SUMS.txt` to compare source bytes to the recorded manifest. Checksums do not establish functional correctness.
- Browser functionality and byte-level source-to-archive comparison were not independently verified in this documentation update.

## Observed deviations and demo safety

To-Do A and B reference Google Fonts; B additionally references Font Awesome CSS via cdnjs. This conflicts with a fully self-contained/offline interpretation of the task. C contains SVG namespace identifiers, which are not by themselves network requests. All three To-Do scripts use innerHTML; assess escaping and DOM handling before public interactive hosting. These are review flags, not confirmed vulnerabilities. Keep original files unchanged; use a separate reviewed demo copy if changes are needed. No live demo is deployed yet.
