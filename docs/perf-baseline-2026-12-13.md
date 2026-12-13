# Perf baseline — v23.0

- Date: 2026-12-13
- Tree: `chore/v23-roadmap-closeout` (post v22.3 optimization + i18n)
- Environment: local Windows. Vite production build (`frontend` `npm run build`).
- Hardware: Intel Core i5-12400F (same class as prior baselines)

## S5 — bundle

Initial JS is the gzip sum of scripts referenced from `build/index.html` (same rule as `npm run check:bundle`, limit 350 KB). `jspdf` / `docx` are not in that set.

| Metric | Value |
|--------|-------|
| Initial JS | **218.76 KB** gzip across 9 files |
| Budget | 350 KB gzip |
| Gate | `Bundle budget OK` + neither jspdf nor docx preloaded |

Growth vs v19 W5 (142.40 KB) is expected from v20–v22 feature surface (virtuoso chat, themes, tool UI) plus Rolldown code-splitting that keeps heavy exporters out of the initial set.

## S1 — TTFT

**N/A.** No live provider and no running API stack for a first SSE `token` frame on this machine during the measurement window. Harness path remains `backend` `npm run perf:baseline` against a healthy Compose stack with a real OpenAI/Claude/Gemini/Ollama key. Prior note: `docs/perf-baseline-2026-11-07.md` §S1.

## Stream render

Harness `frontend/src/perf/streamRenderCost.test.tsx` remains the unit-level proxy for chat render cost; not re-timed in this baseline (behavior unchanged by the v23.0 module splits / i18n layer).
