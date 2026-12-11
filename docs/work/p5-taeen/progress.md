# p5-taeen progress (Fri 11 Dec)

## Done
- `e2e/demo.spec.ts`: 6 scenario tests, the 7 beats, the safe-exit stopwatch, on mobile (390) and desktop (1440).
  The six scenarios match spec 5.1 exactly (open screen, fired rules, plan steps in order).
- Safe-exit stopwatch: 5 random screens per run, each Exit under 2 s (about 0.1 s measured by the test).
  The stopwatch by hand on the presenter laptop is still a person's check (Monday checklist).
- Offline: built the demo (`vite build`), served it like `npm run demo` (on :8001, because the dev server held :8000),
  cut the network in Chromium after the first load. The launcher, S1, plan, spread, pack print and ladder all opened;
  Exit went to `about:blank` in 75 ms; 0 requests left localhost. Turning the laptop's Wi-Fi off for real is on the
  Monday checklist.
- `docs/demo/`: `script-cards.md`, `architecture.md`, `monday-checklist.md`, `video-shot-list.md`.

## Not done / for others
- Beat 7 monitoring alert does not show: issue #45 (Salwa). The test for it is `test.fixme` until then.
- The video is not recorded (Sunday, from `demo-final`).
- Script card timings are planned, not measured; replace them after Sunday's rehearsal.
