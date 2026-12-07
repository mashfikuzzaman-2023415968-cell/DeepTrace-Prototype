# p0-taeen "Spine": plan (approved by Taeen, 7 Dec)

- Skills: ponytail (full).
- Step A, scaffold (done, tag `scaffold`): dependencies, configs, `contracts.ts`, spec, CLAUDE.md, ownership, proposal.
- Step B, spine on `p0/taeen`: `core/routes.ts` (43), `events.ts`, `module.ts`, `router.tsx`, `main.tsx`;
  `scripts/make_placeholders.mjs` and its output (15 modules); `core/shells/` (four shells, QuickExit, lock guard,
  title and favicon); `scripts/{check,setup_check,demo}.py` and root scripts; `e2e/helpers.ts`, `playwright.config.ts`,
  PR template, `docs/contract-patches.md`, README.
- Tests: T-ROUTES (Vitest), `e2e/p0-taeen.spec.ts` on both projects.
- Step C: merge Sara, Raisa, Salwa; wire the spine to their code; `npm run check:all`; tag `phase-0`.
- Late P0 (Tuesday): PWA manifest "Notes" and service worker; `setup:check` niceties; tag `phase-0b` about 12:30.
- Risks: the vault and theme are not merged yet, so the shells find them by glob (fail closed without a vault).
