# p1-sara concept: the proposal in 12 bullets

Phase 1, Tuesday 8 December 2026. First session: the whole of `docs/proposal/DeepTrace_Proposal.md` was read once
(v2.0, 6 December 2026). Section numbers in brackets are the proposal's; `[n]` is its reference list (Section 26).

1. **The promise.** "Seal it. Prove it. Get help." A free, Bangla-first, no-install web app for anyone in Bangladesh
   facing image-based abuse: a leaked or fake sexual image, a threat to share one, or sextortion. In about ten minutes,
   with no name and no upload, the survivor keeps proof, learns the lawful next step and is followed up. Survivors
   never pay (6.1, 6.10).
2. **Fingerprints, not images.** The Pornography Control Act s.4 forbids *storing* pornography [4], so an "evidence
   locker" would itself be unlawful. The phone computes a SHA-256 and a pHash; DeepTrace keeps hashes plus context
   (link, account, time, caption). The server never holds an image, and a test proves it (6.3, 14.1, NFR-1).
3. **Seven promises shown to the survivor.** No need to tell your story (tap instead of typing); images are never
   uploaded; you decide each step; you can leave in one tap; you can say "not yet"; never "this is your fault" and
   never "this is real"; delete everything at any time (6.1).
4. **The journey.** "Notes" landing, safety question, age check, what happened, what you want first, **seal evidence**,
   optional signal check, your plan (2 to 5 steps), evidence pack with an optional hand-over, then check-ins at
   24 hours, 72 hours, 7 days and 14 days (6.2).
5. **Seal now, decide later.** Proof is kept before any decision to report, because fear of retaliation stops people
   reporting [25]. A device clock can be wrong, so an optional server receipt gives an independent time for the hash.
   The sealed record answers "it was never there" if the post is deleted. Escrow with a partner is roadmap (6.3).
6. **The modules.** Safe entry and PIN lock; intake; evidence sealing; manipulation signals; re-post mapping and the
   Telegram distribution map; legal information and routing; the evidence pack; referral and warm hand-over; outcome
   tracking and check-ins; the institution workbench; the rule table and audit log; privacy controls; threat response
   (Module B); the account registry with four labels (Module A); survivor-controlled monitoring, off by default
   (Module C) (6.5 to 6.8, 11.2).
7. **Safety rules.** QuickExit on every screen to a neutral page; tab title "Notes"; auto-lock after 2 minutes; a
   wrong PIN shows nothing; images are blurred unless the on-device check says safe; Skip or "Not now" on every
   question; no pre-ticked consent; no push notifications; the under-18 answer is never stored and the child path
   writes nothing (8.1, 8.2, 8.4).
8. **Fail closed.** Classifier unsure or failing: the picture stays blurred. Hash step failing: nothing is sealed and
   the survivor is told. A rule that cannot run: helplines are shown. The server refuses anything but small JSON
   (spec 0.3, NFR-10).
9. **Routing rules R1 to R16.** A plain table a lawyer can read and sign, not machine-learned. Danger first (999,
   109); under-18 to the child path; then removal, proof, police, counselling, helper, university and factory
   committee routes. **R10: image abuse is never sent to mediation**, because the Legal Aid Ordinance covers nine
   other laws, not these [7] (9.3, 10.3).
10. **Signals, not verdicts.** The best open-source detector scored AUC 0.58 on real-world media [23], so detection is
    a three-state signal with reasons, never a percentage and never "real" or "fake". AI is used only for on-device
    blurring, that optional signal, and pHash grouping (15.1 to 15.3).
11. **What is simulated [S].** Partner acknowledgements, check-in messages, platform-report status changes, the
    institution dashboard, monitoring alerts from a fictional feed, all on six fictional, non-explicit scenarios.
    **Roadmap [R]:** disguised install, helper mode, C2PA reading, real monitoring sources; a cross-case account
    database is rejected by design (6.6, 6.7, 20.1).
12. **Honesty limits.** A hash proves a file matched a fingerprint at a time, not who made or posted it. The pack is
    not a certificate: a responsible official signs the s.65B(4) certificate [5]. The nudity classifier is imperfect
    (about 90 percent is self-reported [26]). No crawling, no face search. The app cannot remove content or stop a
    threat. It gives legal information, not advice; it has not been tested with survivors, audited or legally
    reviewed; every price and target is an estimate; no partnership is claimed (6.3, 25).
