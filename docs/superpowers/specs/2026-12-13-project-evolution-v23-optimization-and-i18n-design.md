# Project Evolution v23 — Optimization, i18n & Framework Watchlist

**Date:** 2026-12-13  
**Status:** Implemented (W1 hotspots + perf note; W2 i18n uk/en). Framework majors remain parked.  
**Parent:** Post v22.3 (`104fc30`)  
**Target:** Small trusted team (2–10) on the existing Docker Compose stack  

| Wave | Tag | Focus |
|------|-----|--------|
| W1 | v23.0 | Split registry / ollama helpers / Settings / docxExport; perf baseline `docs/perf-baseline-2026-12-13.md` (bundle 218.76 KB gzip; Ollama TTFT ~7.8–8.1 s idle) |
| W2 | v23.1 | UI i18n `uk` (default) / `en` for Login, Register, Navigation, Settings tabs, Product Tour, 404 |

**Non-goals for v23:**

- MCP client, multi-model comparison, ReAct fallback, vector long-term memory, Redis/BullMQ
- Electron signing / auto-update feed
- TypeScript 7, Prisma 8, Jest 30, Vitest 5, electron-builder 27, bcryptjs 3, pgvector image ≥1.0

## 1. W1 — Hotspots (v23.0)

ESLint `max-lines` warn threshold remains 400. Priority extract targets measured on `v22.3`:

| Lines | Path | Split intent |
|------:|------|--------------|
| 390 | `backend/src/services/systemKnowledge/registry.ts` | Domain sections → sibling modules re-exported by registry |
| 367 | `backend/src/services/ollamaService.ts` | Stream/helpers extract |
| 368 | `frontend/src/components/ChatBoxOptimized.tsx` | Shell vs composer/controls |
| 364 | `frontend/src/components/chat/ArtifactPanel.tsx` | Docx/preview helpers |
| 363 | `frontend/src/pages/Settings.tsx` | Tab body already componentized — thin page wrapper |
| 356 | `backend/src/services/tools/orchestrator.ts` | Iteration / SSE emit helpers |
| 352 | `frontend/src/utils/docxExport.ts` | Style / table builders |

**Perf gate:** run `backend` `npm run perf:baseline` when a live provider is available; write `docs/perf-baseline-2026-12-13.md` including TTFT. If no live provider, record N/A with the same measurement harness path and keep the prior non-TTFT metrics from `docs/perf-baseline-2026-11-07.md`.

**Bundle gate:** `frontend` `npm run build` + `npm run check:bundle` ≤ 350 KB gzip initial JS.

## 2. W2 — i18n (v23.1)

- Default locale: `uk`. Alternate: `en`.
- Mechanism: lightweight `I18nProvider` + dictionaries under `frontend/src/i18n/`; persist choice in `localStorage` key `ui.locale`.
- Surfaces in scope: Login / Register, Navigation, Dashboard sidebar (`sidebar.*` on `DashboardSidebar` and `MessageSearch`) + composer chrome (`composer.*` on `MessageInput`), Settings tab labels, Product Tour step copy.
- Out of scope: LLM system prompts, system knowledge registry body (stays Ukrainian advisory as today), backend error messages.

## 3. Framework watchlist (do not start)

| Hold | Entry condition |
|------|-----------------|
| TypeScript 7 | `ts-jest` on Jest 29 (or adopted Jest 30 path) accepts TS 7 compiler API |
| Prisma 8 | `npm view prisma version` is stable `8.x` without `-rc`; smoke `$extends`, nested writes, `P2002` |
| Jest 30 | Separate wave after TS 7 decision |
| Vitest 5 / bcryptjs 3 | Dependabot ignores until explicit wave |
| electron-builder ≥27 | 26.18.1 shipped; ESM v27 stays parked |
| pgvector `>=1.0` image | Coordinated with Postgres major + restore drill |

## 4. Testing

- W1: affected unit tests + lint `--max-warnings=0` + bundle budget  
- W2: unit tests for locale switch; smoke Login + Dashboard string presence for both locales
