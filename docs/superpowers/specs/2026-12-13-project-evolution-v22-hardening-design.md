# Project Evolution v22 — Audit, Hardening & Dependency Hygiene

**Date:** 2026-12-13  
**Status:** Implemented (tags `v22.0`–`v22.3`, tip `104fc30`)  
**Parent:** Post v21 (Express 5.3.0, React 19.3.1)  
**Target:** Small trusted team (2–10) on the existing Docker Compose stack  
**Scope:** Security/prod hardening, error-path coverage, major-compatible dependency refresh, zero ESLint warnings. No new chat product surfaces.

| Wave | Tag | Focus |
|------|-----|--------|
| W0 | v22.0 | Audit & security hardening — fail-closed prod secrets, non-root runtime, CSP/HSTS, AbortSignal, SSRF, RAG fusion/indexes, stream abort, ~24 Playwright E2E |
| W1 | v22.1 | Error handling hygiene + unit gaps; nightly `e2e-smoke` on mock stack; `unzipper` override |
| W2 | v22.2 | Dependency refresh — `openai` ^7, `@google/genai` ^3, Prisma ^7.10.1, `express-rate-limit` ^8; Dependabot minor/patch groups + ignore incompatible majors |
| W3 | v22.3 | ESLint `--max-warnings=0`; frontend a11y/hooks splits; Zod ^4.6.7; helmet ^9; dotenv 18 |

**Shipped stack pins (as of v22.3):**

- Backend: Express `5.3.0`, Prisma `^7.10.1`, `openai` `^7.69.0`, `@google/genai` `^3.7.0`, helmet `^9.0.0`, Jest 29
- Frontend: React `19.3.1`, Vite `^8.4.2`, Zod `^4.6.7`, Vitest 4
- Desktop: Electron `^45.6.1`
- TypeScript stays `^5.6.0` / `^5.9.3` (e2e) — **not** TypeScript 7

**Non-goals (still parked after v22):**

- TypeScript 7 until `ts-jest` on Jest 29 accepts its compiler API
- Prisma 8 until a stable `8.x` (no `-rc`) keeps `$extends`, nested writes, and `P2002`
- Jest 30, Vitest 5, electron-builder 26, bcryptjs 3 (Dependabot `ignore`)
- pgvector Docker major `>=1.0` until a coordinated Postgres migration plan
- Product backlog: i18n, MCP, multi-model compare, ReAct, vector long-term memory, Redis/BullMQ
- Electron code-signing / auto-update feed wiring

## Gates that stayed green

- Backend unit: 839 tests; frontend unit: 358 tests; desktop unit suite green
- Playwright E2E: 24 tests with mock-llm + searxng-stub
- `any`-ratchet at 0; CodeQL / Trivy / Gitleaks green on merge to `master`
- Initial JS gzip within 350 KB budget (~204 KB after Rolldown codeSplitting)

## Follow-on

- **v23.0** — remaining `max-lines` hotspots + TTFT perf baseline closeout  
- **v23.1** — i18n `uk` / `en` for core UI surfaces  
- Framework majors only when the holds above clear (see framework watchlist in the v23.0 spec)
