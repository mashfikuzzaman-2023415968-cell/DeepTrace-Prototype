# p5-taeen plan: full demo spec, rehearsal kit

Built directly on the person's "complete taeen part" (no separate plan approval round).

- `apps/web/e2e/demo.spec.ts`, both viewports, from the `/demo` launcher (follows `p3-salwa.spec.ts` and `p0-taeen.spec.ts`):
  1. six scenarios: each opens at its 5.1 screen; the stored plan's rules and steps equal `expectedRules` and
     `expectedSteps` from the seed (read in the browser, so there is one source of truth);
  2. seven beats: each step lands on its route and shows what the presenter points at;
  3. beat 7 monitoring alert: `test.fixme`, issue #45 (Salwa's monitor module);
  4. safe-exit stopwatch: 5 random case screens, Exit under 2000 ms, sessionStorage cleared.
- `docs/demo/`: script cards, one-page architecture (proposal 14.1, with the prototype's differences), Monday
  checklist, video shot list (not recorded; recorded Sunday from `demo-final`).
- Offline check of the built demo with the network cut.
- Skills: ponytail full. No app code changes, no new dependencies.
