## Summary
<!-- Briefly describe what this PR changes and why. -->

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Security / Dependency update
- [ ] Refactor / Performance / Documentation

## Verification Checklist
- [ ] Backend unit/integration tests pass (`cd backend && npm test`)
- [ ] Frontend tests, typecheck & lint pass (`cd frontend && npm test && npm run typecheck && npm run lint`)
- [ ] Explicit `any` ratchet passes (`node scripts/any-ratchet.mjs`)
- [ ] Compose hardening check passes if Docker/Nginx files changed (`node scripts/check-compose-hardening.mjs`)
- [ ] Light and dark themes checked if UI changed
