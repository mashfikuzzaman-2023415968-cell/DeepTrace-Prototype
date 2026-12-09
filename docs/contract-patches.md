# Contract patches

Additive changes to frozen files (spec 3.4): at most 3 per phase, each a one-commit PR `cp/<n>` merged by Taeen.
After each one, everyone runs `git merge origin/main`.

| # | Date | Phase | Requested by | Change (additive only) | Files |
|---|---|---|---|---|---|
| CP-1 | 2026-12-08 | 1 | Taeen | ESLint `react/jsx-no-literals`: `ignoreProps: true`, so `className`, `variant` and other props are allowed; visible JSX text is still rejected (the rule's purpose) | `apps/web/eslint.config.js` |
| CP-2 | 2026-12-08 | 1 | Taeen | Integration fixes found when merging P1: `summary.test` waits for the legal plan and checks the summary copies its rules (legal now builds a plan for the seed); `p0-taeen.spec` checks every route renders a heading instead of placeholder text, and creates a case after unlock as the PIN screen does; Playwright runs 2 workers (8 timed out on one dev server) | `apps/web/src/core/store/summary.test.ts`, `apps/web/e2e/p0-taeen.spec.ts`, `apps/web/playwright.config.ts` |
| CP-3 | 2026-12-08 | 1 | Taeen | `session.setPin` and `session.unlock` start the 2-minute idle lock themselves, and `lock()` removes the activity listeners, so every way in (PIN screen, unlock, demo loader) is covered (FR-1.5). Additive: `startIdleTimer` is unchanged | `apps/web/src/core/store/session.ts`, `apps/web/src/core/store/store.test.ts` |
| CP-4 | 2026-12-08 | 2 | Taeen | `PageHeader`: drop the 144 px right padding kept "for QuickExit"; QuickExit lives in the app shell's sticky top bar, so titles and subtitles wrapped at half width on every screen | `apps/web/src/core/ui/PageHeader.tsx` |
| CP-5 | 2026-12-10 | 3 | Taeen | English font stacks fall back to the Bangla faces, so Bangla words in English mode (the language switch "বাংলা") no longer render as boxes on machines without a Bangla system font; reported by Salwa (p2) | `apps/web/src/core/theme/tokens.css` |
| CP-6 | 2026-12-10 | 3 | Taeen | `connect`: `check_same_thread=False`, autocommit and WAL, so concurrent requests through `get_db` no longer fail with a cross-thread error or stall on each other's commit (FastAPI runs yield-dependency clean-ups one at a time); reported by Sara (p3, D-P8). Test `tests/core/test_db_concurrency.py` | `apps/api/app/core/db.py`, `.gitignore` |
| CP-7 | 2026-12-10 | 4 | Taeen | QuickExit "Esc twice": the last-press time starts at `-Infinity`, not 0. Key event times count from page load, so a single Esc in the first second (closing a dialog) quick-exited; found by Raisa's S4 spec (p4) | `apps/web/src/core/shells/QuickExit.tsx` |
| CP-8 | 2026-12-10 | 4 | Taeen | `optimizeDeps.include: ['@xyflow/react']`, so the first map load on a fresh dev server no longer makes Vite reload the page (which locked the vault); reported by Sara (p4). Dev server only; the demo build is unaffected | `apps/web/vite.config.ts` |
