# p0-taeen decisions

- **D-9 (scaffold, 7 Dec):** the Vite template of 7 Dec needs Node ≥ 20.19 (Vite 8, Vitest 5 need 22; TypeScript 7 is unsupported by typescript-eslint). Taeen's laptop has Node 20.18.1, so the scaffold pins majors that run on Node ≥ 20.18:
  - Vite 6, Vitest 3, @vitejs/plugin-react 4, vite-plugin-pwa 1, TypeScript ~5.9;
  - i18next 26, react-i18next 17, @axe-core/playwright 4.13, @testing-library/jest-dom 6, concurrently 9.

  React 19 and everything else are current. A script confirmed that every installed package accepts Node 20.18.1. **No one upgrades a major during the build** (spec 3.1). Approved by Taeen with the P0 plan.
- **ESLint instead of the template's oxlint**, because the spec's `react/jsx-no-literals` and no-raw-hex module rules need ESLint.
- Shells reach `core/store/session`, `core/theme` and `core/i18n` by `import.meta.glob` until p0-sara and p0-raisa are merged; with no vault the lock guard fails closed. Replaced by direct imports when wiring.
- T-ROUTES lives in `core/shells/routes.test.ts` because `core/*.test.ts` is outside p0-taeen's owned paths.
- e2e helper `goInApp(page, path)` added next to the six of spec 9.2: a full page load locks the vault by design, so tests navigate in-app after `unlock(page)`.
