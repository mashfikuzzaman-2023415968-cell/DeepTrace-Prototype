# p1-taeen "Safe entry and intake": plan (module `entry`)

- Skills: deeptrace-ui, frontend-design, ponytail (full).
- Screens: `/app` S0 neutral Notes · `/app/start` S1 · `/app/danger` · `/app/age` S2 · `/app/child` · `/app/pin` ·
  `/app/unlock` · `/app/situation` S3 · `/app/wish` S4 · `/app/home` hub. Shared layout `components/Step.tsx` (stepSlide).
- Logic: `lib/triage.ts` (draft ⇄ TriageAnswers), `lib/useIntake.ts` (load and save through `caseStore.updateTriage`),
  `lib/session.ts` (idle lock 120 s, clear the QuickExit mark on unlock and on Open).
- Contracts: TriageAnswers, Case, PlanStep; `caseStore`, `session`, `useUi` (danger, under18 in memory), `manifests` hubTiles.
- Tests: triage mapping, T-LOCK, T-CHILD (Vitest); `e2e/p1-taeen.spec.ts` (journey, wrong PIN, child path, QuickExit from S3, idle lock).
- Cut (spec): caseworker-call offer on `/app/danger`; contact-channel chooser (default none only). Both cut.
