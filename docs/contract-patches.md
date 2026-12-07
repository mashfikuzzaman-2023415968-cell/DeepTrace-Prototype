# Contract patches

Additive changes to frozen files (spec 3.4): at most 3 per phase, each a one-commit PR `cp/<n>` merged by Taeen.
After each one, everyone runs `git merge origin/main`.

| # | Date | Phase | Requested by | Change (additive only) | Files |
|---|---|---|---|---|---|
| CP-1 | 2026-12-08 | 1 | Taeen | ESLint `react/jsx-no-literals`: `ignoreProps: true`, so `className`, `variant` and other props are allowed; visible JSX text is still rejected (the rule's purpose) | `apps/web/eslint.config.js` |
