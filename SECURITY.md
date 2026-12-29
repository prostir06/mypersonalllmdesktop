# Security Policy

## Supported Versions

Only the latest release on `master` (`v23.x`) receives active security updates.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately via GitHub Security Advisories:
- Go to **Security → Advisories → New draft security advisory** in this repository (`prostir06/mypersonalllmdesktop`), or contact the maintainer directly.

Please include:
- A clear description of the vulnerability and potential impact
- Steps or a minimal proof-of-concept to reproduce
- Affected component (`backend`, `frontend`, `desktop`, `docker-compose`)

## Security Architecture Highlights

- **API Key Encryption:** Per-user provider keys are encrypted at rest with AES-256-GCM bound to per-user AAD (`user:<id>`).
- **Auth & Sessions:** Short-lived HS256 JWT access tokens in memory + `httpOnly` SHA-256 hashed refresh cookies with reuse detection and Origin/Referer CSRF protection.
- **SSRF & Upload Guards:** DNS-checked URL allowlists for Ollama hosts, magic-byte validation, and ZIP-bomb/page/row limits on document uploads.
- **Desktop Isolation:** Electron `contextIsolation: true`, `sandbox: true`, fail-closed media permissions, and strict local `127.0.0.1` reverse proxy.
