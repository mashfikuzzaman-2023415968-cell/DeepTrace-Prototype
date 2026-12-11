# p5-raisa decisions (one line each)

- 2026-12-11: `ponytail` is not installed (as in P4); I follow CLAUDE.md's wording of it: smallest complete change.
- 2026-12-11: "No pre-ticked box" (spec 8.5, 9.4) means no switch or checkbox starts on. A radio group must always have one choice, so `/app/monitor` may start on its off choice, "manual" (`MonitorPage.tsx`, `useState<Mode>('manual')`); the spec asserts that, as `main` does it.
- 2026-12-11: "Blurred previews" follows spec 6.3 rule 7 and `seal/components/Picture.tsx`: blurred unless the on-device check said `safe`, and a `safe` picture is small with a Hide button. Every seeded picture is `safe`, so the spec marks one item `unsure` through `caseStore` (test data only) to see the blurred path.
