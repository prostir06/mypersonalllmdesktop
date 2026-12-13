# npm audit baseline

**Recorded:** 2026-12-13 (post v23.1 Dependabot CVE triage)  
**Policy:** CI fails on a high or critical advisory that is not in the allowlist. Do not run `npm audit fix --force`. TypeScript 7, Prisma 8, Jest 30, Vitest 5, and `electron-builder` ≥27 stay parked until an explicit wave.

The deployment is a small trusted team on one server.

## Backend (`backend/`)

| Severity | Count |
|----------|-------|
| critical | 0 |
| high | 0 |
| moderate | residual (jest / exceljs / testcontainers transitive `glob`) |
| low | — |

`npm run audit:ci` allows no high/critical GHSA (`ALLOWED_GHSA` is empty).

Overrides: scoped `nodemon.minimatch` `^11.0.8` (global minimatch override breaks Jest coverage/`test-exclude`). Residual medium: transitive `glob` ≤14.0.5 and `minimatch` 9.x under `testcontainers`/`exceljs` — wait for Jest 30 / tooling wave.

`xlsx` was replaced with `exceljs` on 2026-10-30 (`GHSA-4r6h-8v6p-xvw6`, `GHSA-5pgg-2g8v-p4x9`).

## Frontend (`frontend/`)

| Severity | Count |
|----------|-------|
| critical | 0 |
| high | 0 |
| moderate | 0 |
| low | 0 |

Zod 4 shipped in v22.3; `scripts/audit-allowlists/frontend.json` may still list the historical `GHSA-mrhx-c7xc-m3w5` entry. `npm audit` reports 0 vulnerabilities.

## Desktop (`desktop/`)

`electron-builder` **^26.18.1** (not 27). Overrides still pin `builder-util-runtime` `^9.7.0`, `minimatch` `^11.0.8`, `tar` `^8.0.2`.

Full tree: **0 critical**, **0 high**. Residual moderate (`glob` via packaging tools). `scripts/audit-allowlists/desktop.json` is empty.

Dependabot ignores `electron-builder` `>= 27` only.

CI runs `npm run audit:ci` on the full tree and fails on any high/critical id.

## Verification

```bash
cd backend && npm run audit:ci
cd frontend && npm run audit:ci
cd desktop && npm run audit:ci
```
