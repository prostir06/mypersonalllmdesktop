# Perf baseline — v23.0

- Date: 2026-12-13
- Tree: `master` @ `bc1ddc1` (post electron-builder 26)
- Environment: local Windows. Vite production build for the bundle row. Live SLIs against `docker compose` dev (`llm-assistant-backend` on `:5000`, Postgres in Compose). Ollama is `zrozumiloai-ollama` on `127.0.0.1:11434`, reached from the API as `host.docker.internal`.
- Hardware: Intel Core i5-12400F

## S5 — bundle

Initial JS is the gzip sum of scripts referenced from `build/index.html` (same rule as `npm run check:bundle`, limit 350 KB). `jspdf` / `docx` are not in that set.

| Metric | Value |
|--------|-------|
| Initial JS | **218.76 KB** gzip across 9 files |
| Budget | 350 KB gzip |
| Gate | `Bundle budget OK` + neither jspdf nor docx preloaded |

Growth vs v19 W5 (142.40 KB) is expected from v20–v22 feature surface (virtuoso chat, themes, tool UI) plus Rolldown code-splitting that keeps heavy exporters out of the initial set.

## S1 — TTFT

Client on the host, `POST /api/chat/stream`, tools and web search off. Clock starts at `fetch` and stops at the first SSE `data` frame with `type: "token"`. Provider **Ollama**, model `ayushshah/qwen3-1.7b-chat:q4_k_m`. Two back-to-back turns after Ollama was idle:

| Run | SSE `init` | First token |
|-----|------------|-------------|
| 1 | 99 ms | **7819 ms** |
| 2 | 128 ms | **8055 ms** |

An earlier cold sample of **77517 ms** is discarded: it ran while `perf:baseline` was saturating the same Ollama with embedding calls.

OpenAI chat TTFT was not measured. The configured key is rejected by the embeddings API.

## S2 — hybrid retrieve

`npm run perf:baseline` inside `llm-assistant-backend`: **614 ms**, 0 chunks, `userId=1`. That user has no documents.

After the live Compose checkout was fast-forwarded to `89d0148` and the backend restarted, one `.txt` was indexed for user 230 (`default_provider=ollama`): status `ready`, 1 Ollama embedding. Remeasure with `PERF_QUERY=pine-quartz-7741`: **586 ms, 1 chunk** (hybrid). The same run's S3 Ollama batch was **273 ms, 8/8**.

## S3 — embedding batch

Same run, 8 short strings:

| Backend | Result |
|---------|--------|
| Ollama `nomic-embed-text` | **61378 ms**, 0/8 ok (30s timeout per call; overlapped the discarded TTFT turn) |
| OpenAI | **1096 ms**, 0/8 ok (invalid API key) |

`POST /api/embed` itself is fine: host **588 ms** (768 dims), container via `host.docker.internal` **93 ms**. The batch died because four parallel calls waited behind the chat runner and each axios timeout was 30s. Default is now concurrency 1 and timeout 120s. Idle remeasure through `OllamaEmbeddingProvider`: **242 ms, 8/8**.

## S4 — recent messages

Skipped: `PERF_CONVERSATION_ID` was not set.

## Stream render

Harness `frontend/src/perf/streamRenderCost.test.tsx` remains the unit-level proxy for chat render cost; not re-timed in this baseline (behavior unchanged by the v23.0 module splits / i18n layer).
