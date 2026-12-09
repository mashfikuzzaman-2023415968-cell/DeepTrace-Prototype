# p3-raisa decisions (one line each)

- 2026-12-10: `frontend-design` and `ponytail` are not installed here; followed `deeptrace-ui` and CLAUDE.md's wording of ponytail.
- 2026-12-10: Hand check: Raisa confirmed all 6 numbers and every checklist link; `phone_verified: true` only for the 6 entries that have a number (StopNCII and the name-only services have nothing to call), `verified_by_hand: true` in `platforms.yaml`; the checklist footer now says the links were checked by hand.
- 2026-12-10: "Police refused?" writes both the ladder (`pcsw_complaint` escalated, `note: 'police_refused'`) and the intake answer `triage.policeRefused`, so rule R7 also puts the s.40 route in the plan.
- 2026-12-10: "Escalated" is not a status a person picks by hand; only "Police refused?" (and the S5 seed) sets it. The hand-set statuses are not started, in progress, done, skipped.
- 2026-12-10: A step's check time shows only while it is open (not started or in progress); `checkAt` is set when a step is started, from the hours of proposal 10.4 (48 to 72 h is stored as 72 h).
- 2026-12-10: The partner reply is stored as an i18n key (`reply.<step>`) in `LadderStep.simulatedReply`, so it follows the language; it lands on the live step furthest down the ladder.
- 2026-12-10: Check-ins are scheduled from the case's start the first time the ladder opens (content-free by type: no field can carry case details). Channel detail is cut (cut line).
- 2026-12-10: Privacy: the receipts router keeps nothing (HMAC only), so the server layer says so instead of offering a withdraw. Hand-overs have no delete endpoint yet (`referral` is empty): withdraw per hand-over is cut, with the honest note of proposal 9.6.
- 2026-12-10: Withdrawing the monitoring watch list repeats the two steps of Salwa's `stop()` (`DELETE /api/monitoring/watch/{id}`, then monitoring off) in my module, because her `api` exports only `getMode`.
- 2026-12-10: The delete confirmation accepts DELETE in any case or মুছুন, trimmed; the button stays disabled until then. After the wipe, `/app` replaces the history entry, as QuickExit does.
- 2026-12-10: Each module keeps its own small `LinkButton`/`Page` (modules may not import each other).
- 2026-12-10: /code-review low (4 findings, all fixed): a network error during withdraw still turns monitoring off; a store error shows the default ladder instead of a blank page; ladder and control saves use functional state updates; a failed delete re-enables the button and shows an error.
- 2026-12-10: /simplify applied: unused string `refused.done` removed; one check-time line; the `deleteEverything` wrapper dropped (the page calls `caseStore.wipeAll()`); privacy reads `getMonitoring().enabled` directly; only step 4 looks up legal aid.
- 2026-12-10: /simplify skipped: calling the monitor's own `stop()` (needs Salwa to export it in her `api`; I don't edit her module); a shared link-styled Button and page shell (core is frozen: a contract-patch idea for Taeen); ignoring the page's own `ladder:updated` reload (3 small reads); check-ins stay stored, as the brief asks (`listCheckIns` / `setCheckIns`).
