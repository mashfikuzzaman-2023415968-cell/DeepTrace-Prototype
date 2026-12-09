# p2-raisa decisions (one line each)

- 2026-12-08: `frontend-design` and `ponytail` are not installed here; followed `deeptrace-ui` and CLAUDE.md's wording of ponytail (smallest complete change).
- 2026-12-08: The B2 shared-phone rule lives in the threat plan (`lib/plan.ts`), not in the legal engine: `/app/plan` keeps its normal order; `/app/threat/prevent` folds `block` and `secure` into "Later, when it is safe".
- 2026-12-08: "Shared phone" is the B2 answer when given; when skipped it falls back to the intake's `triage.sharedPhone` (S2 says yes there). "No" on B2 overrides the intake.
- 2026-12-08: Carry-over in my own legal module: `legal.api.service(id)` exposes the services directory, so every number and site on the threat screens comes from `services.yaml` (never typed twice). A missing entry drops the step.
- 2026-12-08: Take It Down has no address in the proposal [19], so it is named, with "search for it by name", never linked.
- 2026-12-08: Help links: only pages fetched on the platform's own domain with a matching title (Facebook 5, WhatsApp 2, Telegram FAQ 3 anchors, Google 3). Instagram, Messenger and imo get only their general help page. All show "To verify" until the hand check (Appendix A item 28).
- 2026-12-08: All seven platforms built (the cut line was not needed).
- 2026-12-08: Sara's seal page ends on `/app/evidence/:id`, not back here, so the registry offer shows whenever `/app/threat` lists a sealed threat whose account is not in the registry yet.
- 2026-12-08: Registry entries from B3 have `includeIn: []` (nothing on by default); the person chooses packs in the registry or pack screens.
- 2026-12-08: Under 18 the threat module writes nothing (`saveThreat` is a no-op) and shows only Take It Down, 1098 and 109.
- 2026-12-08: Phone labels keep every digit (`telLabel`, `minimumIntegerDigits`): the first screenshot showed PCSW as 1320000888.
- 2026-12-08: Saves to `case.ext.threat` run one after another, so two quick ticks cannot overwrite each other.
- 2026-12-08: /simplify: the shared-phone and money rules now live once in `lib/store.ts` (`isCloseBy`, `wantsMoney`); `CallButton` and `Note` replace 3-4 copies; the first-seen date is computed once in `threatAccounts`; the hook reads `ext.threat` from the case it already has. The planned `api: { threatPlan }` was dropped (nothing reads it).
- 2026-12-08: /simplify skipped: `LinkButton` copying core Button's classes (core does not export them, core is frozen); core `Toggle` for the checklist (a switch is a different design from a tick list); reloading only the changed list on bus events (a handful of records).
- 2026-12-08: /code-review low read only part of the 86 KB diff and found nothing; its one open point (`legal.api.service` may return undefined) is handled: the step is dropped, covered by a T-THREAT test.
