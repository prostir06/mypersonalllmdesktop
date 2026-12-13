# npm audit baseline

**Recorded:** 2026-12-13 (post v23.1 Dependabot CVE triage)  
**Policy:** CI fails on a high or critical advisory that is not in the allowlist. Do not run `npm audit fix --force`. TypeScript 7, Prisma 8, Jest 30, Vitest 5, and `electron-builder` ≥26 stay parked until an explicit wave.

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

Full tree after overrides (`builder-util-runtime` `^9.7.0`, `minimatch` `^11.0.8`, `tar` `^8.0.2`): **0 critical**, **4 high**, residual moderate.

Allowlisted in `scripts/audit-allowlists/desktop.json` (electron-builder **25** packaging tree only):

| Id | Notes |
|----|-------|
| `GHSA-7g7r-gx96-252g` | `app-builder-lib` — fix is electron-builder 26 |
| `package:dmg-builder` | same EB26 gate |
| `package:electron-builder` | same |
| `package:electron-builder-squirrel-windows` | same |

`tar` / `builder-util-runtime` highs from the previous baseline are closed by overrides without bumping electron-builder. EB26 remains Dependabot-ignored until a dedicated desktop packaging wave.

CI runs `npm run audit:ci` on the full tree and fails on any id outside that file.

## Verification

```bash
cd backend && npm run audit:ci
cd frontend && npm run audit:ci
cd desktop && npm run audit:ci
```
