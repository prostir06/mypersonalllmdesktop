# Design specs

Superpowers SDD specs for this project. Newest first:

| Spec | Status |
|------|--------|
| [2026-12-13-project-evolution-v23-optimization-and-i18n-design.md](./2026-12-13-project-evolution-v23-optimization-and-i18n-design.md) | Implemented — W1 hotspots + bundle baseline (`v23.0`); W2 i18n uk/en (`v23.1`); framework majors remain parked |
| [2026-12-13-project-evolution-v22-hardening-design.md](./2026-12-13-project-evolution-v22-hardening-design.md) | Implemented (W0–W3, tags v22.0–v22.3) — security hardening, error hygiene, openai 7 / genai 3 / Zod 4, ESLint `--max-warnings=0` |
| [2026-11-09-project-evolution-v21-framework-upgrades-design.md](./2026-11-09-project-evolution-v21-framework-upgrades-design.md) | Implemented — Express 5.3.0 and React 19.3.1; TypeScript 7 parked until ts-jest accepts it; Prisma 8 waits for a stable release |
| [2026-11-07-project-evolution-v20-optimization-and-docx-design.md](./2026-11-07-project-evolution-v20-optimization-and-docx-design.md) | Implemented — W1 code optimization and W2 full-cycle `.docx` artifacts |
| [2026-11-07-project-evolution-v19-hardening-design.md](./2026-11-07-project-evolution-v19-hardening-design.md) | Implemented (W1–W5, tags v19.0–v19.4) — hot fixes, provider unification, multi-user, performance, dependencies/tests/CI |
| [2026-11-04-theme-modernization-design.md](./2026-11-04-theme-modernization-design.md) | Implemented — Cyber Aura Nexus dark theme and Clean Minimalist light theme |
| [2026-11-03-product-tour-design.md](./2026-11-03-product-tour-design.md) | Implemented — onboarding tour `v18.1` |
| [2026-11-01-project-evolution-v18-tools-websearch-design.md](./2026-11-01-project-evolution-v18-tools-websearch-design.md) | Implemented (W1–W4) — provider adapters, tool orchestration, universal web search. Deferred: MCP, multi-model comparison, Redis/BullMQ, ReAct, Prisma 8 (v19 backlog) |
| [2026-10-31-system-self-knowledge-advisor-design.md](./2026-10-31-system-self-knowledge-advisor-design.md) | Implemented — System Self-Knowledge Registry, Live Advisor, Auto-Sync & UI Guide |
| [2026-10-30-project-evolution-roadmap-v16-design.md](./2026-10-30-project-evolution-roadmap-v16-design.md) | Implemented (W1–W4) — Debt & Modularity, Hybrid RAG & Token Telemetry, Interactive Artifacts, Anthropic Claude |
| [2026-10-28-google-gemini-integration-design.md](./2026-10-28-google-gemini-integration-design.md) | Implemented — Gemini 2.0/1.5, Grounding, Multimodal |
| [2026-10-27-project-evolution-roadmap-v15-design.md](./2026-10-27-project-evolution-roadmap-v15-design.md) | Implemented (W1–W4) — E2E Runtime, Debt & Optimization, UX Polish, Memory 2.0 |
| [2026-09-21-error-handling-hygiene-design.md](./2026-09-21-error-handling-hygiene-design.md) | Done — catch taxonomy lives in the spec |
| [2026-09-21-project-evolution-v14-memory-ux-e2e-design.md](./2026-09-21-project-evolution-v14-memory-ux-e2e-design.md) | Implemented (P47–P48; P49 E2E runtime completed in v15) |
| [2026-09-21-code-quality-v13-thin-controllers-fe-split-design.md](./2026-09-21-code-quality-v13-thin-controllers-fe-split-design.md) | Implemented |
| [2026-08-24-performance-roadmap-design.md](./2026-08-24-performance-roadmap-design.md) | Implemented — P0 + Docker SLI closeout (2026-09-21) |
| [2026-08-21-project-evolution-v12-design.md](./2026-08-21-project-evolution-v12-design.md) | Implemented (P44–P46) |
| [2026-08-19-project-evolution-v11-design.md](./2026-08-19-project-evolution-v11-design.md) | Implemented (P41–P43) |
| [2026-08-17-project-evolution-v10-design.md](./2026-08-17-project-evolution-v10-design.md) | Implemented (P38–P40) |
| [2026-08-15-project-evolution-v9-design.md](./2026-08-15-project-evolution-v9-design.md) | Implemented (P35–P37) |
| [2026-08-12-project-evolution-v8-design.md](./2026-08-12-project-evolution-v8-design.md) | Implemented (P31–P34) |
| [2026-08-12-project-evolution-v7-retro.md](./2026-08-12-project-evolution-v7-retro.md) | Implemented (P24–P30) |
| [2026-08-10-ollama-embeddings-rag-design.md](./2026-08-10-ollama-embeddings-rag-design.md) | Implemented (P23) |
| [2026-08-10-project-evolution-v6-design.md](./2026-08-10-project-evolution-v6-design.md) | Implemented (P18–P22) |
| Older `*-design.md` files | Historical / implemented |

Implementation plans under `docs/superpowers/plans/` are local-only (gitignored); tracked specs in this directory are the source of truth.
