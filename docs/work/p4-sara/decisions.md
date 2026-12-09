# p4-sara decisions

One line each: what differs from the brief, the plan or the spec, and why.

- **D-Q1 P3 decisions stay as merged.** `docs/work/p3-sara/` is not in p4-sara's paths, so today's updates to D-P5, D-P8 and D-P10 are recorded here instead.
- **D-Q2 D-P8 resolved by CP-6.** In P3, core `get_db` failed with two tabs polling at once, so `referral` opened its own connection in each endpoint. Taeen fixed it in core (CP-6: cross-thread, autocommit, WAL), and in P4 `referral` went back to `Depends(get_db)`. The test with 80 parallel polls stays and passes.
- **D-Q3 Prototype limits, for the jury (D-P5, D-P10).**
  - No partner login: in the prototype, anyone who opens `/partner` sees every hand-over. In a pilot, only verified partner staff would sign in and see only their office's cases (proposal 14.4); no real case is sent before that.
  - Partner actions are keyed by the hand-over `id`: this is the same id the survivor withdraws with, because the spec routes ack and not-usable by `{id}`. In a pilot the partner side would act by its link token only.
  - Outcome rows are not tied to a hand-over: in a pilot they would be recorded per hand-over, so padded rows could not lift a small group over the k-threshold.
- **D-Q4 Expiry purge kept on every request (D-P6).** `/simplify` suggested running it only on writes, to save a no-op UPDATE on each 4 s poll. Kept as it is: that would change when case text is emptied, and the cost is negligible at demo scale.
- **D-Q5 The Vite warm-up stays in the spec.** The root fix is `optimizeDeps.include: ['@xyflow/react']` in the frozen `vite.config.ts`: a contract-patch request for Taeen.
