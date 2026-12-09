# p4-raisa decisions (one line each)

- 2026-12-10: Open issues were read through the public GitHub API (`gh` is not installed): none for legal, threat, ladder or privacy; bugs for other modules are drafts in `dt-scratch` for Raisa to file.
- 2026-12-10: Hand-over withdraw is recorded in the partner module's own record `case.ext.partner.withdrawn` (id → time, the shape Sara's `readExt` reads), through core's caseStore and keeping that record's other fields, so the privacy screen and the hand-over card always agree. A 404 counts as withdrawn (the server copy is already gone); a network error records nothing and shows a toast.
- 2026-12-10: The privacy page lists hand-overs one by one instead of the P3 count, so the `handoversCount_*` strings were removed; recipient names come from the partner namespace (`partner:recipient.*`) instead of a second copy.
- 2026-12-10: Threat's "Add as survivor-reported" Bangla now matches the core label (আপনার জানানো), so the button and the chip it creates say the same thing.
- 2026-12-10: The S4 spec clears `ext.pack` before choosing the lawyer variant (as p3-taeen does), so the seed's saved choice cannot hide the radio.
- 2026-12-10: The S2 spec stubs google.com locally, so QuickExit is tested without leaving localhost.
- 2026-12-10: The usability sheet is prepared only; times, quotes and observations are left for people (brief rule).
- 2026-12-10: Q and A answers are taken only from proposal section 24 and the sections it points to; the ReportLab/PostgreSQL card cites decisions D-1 and D-2 of spec 11.3. No new number, law section or URL.
- 2026-12-10: The Step-1 failures came from a stale server on port 8000, not from code; noted for the team instead of filed as bugs.
- 2026-12-10: /code-review low (2 nits): recipient labels without a fallback is a false positive (`Handover.recipient` allows only the four keys); overlapping withdrawals could drop a mark, so Withdraw buttons are disabled while one is running.
- 2026-12-10: /simplify applied: one withdrawn record (`ext.partner`) instead of a privacy copy; partner's recipient labels; `withdrawHandover` returns the stored time, so the page shows the same time.
- 2026-12-10: /simplify skipped: an atomic `caseStore.updateExt` and a hub tile-order check (core is frozen: issue ideas for Taeen); shared e2e helpers for the in-page caseStore import and the QuickExit stub (`e2e/helpers.ts` is not in my paths).
