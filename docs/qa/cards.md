# Q and A cards (spec 10.2; answers from proposal section 24)

One card per row of spec 10.2. **Live proof** opens in under 10 seconds from `/demo` or a bookmark. **Answer** is two
lines taken from proposal section 24 (or the section it points to), with its [n] references. Nothing here adds a
number, a law section or a claim the proposal does not make. Print one card per page (P4 and P5).

---

### Q-A1 · "Storing intimate images is illegal (PCA s.4)"
- **Live proof:** DevTools → Network while sealing: small JSON only. Application tab: IndexedDB holds ciphertext.
- **Test:** T-GUARD, T-NOUPLOAD
- **Answer:** PCA s.4 forbids storing pornography, and DeepTrace stores no images by default: fingerprints and context are computed on the survivor's phone [4][26]. Our test asserts zero image bytes on the server.

### Q-A2, Q-N4 · "Detectors do not work; why not DINOv2?"
- **Live proof:** `/app/signals/:id`: three states, a band, "does not mean real". AD-1: no server AI on intimate pixels.
- **Test:** T-SIGNALS
- **Answer:** We agree: on real-world media the best open-source detector reaches AUC 0.58 [23], so our output is "a signal, not a verdict". Server-side embeddings would need intimate pixels on our server, which PCA s.4 and our privacy promise rule out [4].

### Q-A3 · "Will a court accept the pack?"
- **Live proof:** `/app/pack/print`: custody chain, receipt, the blank s.65B(4) page, "supports, does not replace".
- **Test:** T-PACK
- **Answer:** Not on its own: the s.65B(4) certificate is signed by a responsible official at a partner, PCSW or a forensic examiner, not by the app [5]. The pack supports it with hash, time and a custody log, and says s.88A does not presume who sent a message [5].

### Q-A4 · "Student apps die"
- **Live proof:** homepage institutions section; proposal 18.5 exit plan; the open repository.
- **Test:** none
- **Answer:** Agreed, and the design starts there [27]: a web app with no app-store dependency, hosting by an NGO or university partner, open-source code and an exit plan (18.5). We will not launch publicly without operating cost committed.

### Q-A5, Q-N8 · "Who pays? Business or charity?"
- **Live proof:** homepage section 11 (hypotheses labelled, break-even line); `/dashboard`.
- **Test:** none
- **Answer:** Survivors never pay; universities, RMG brands and factories, NGO licences and grants do [10][11][25][32]. A social enterprise: our prices are hypotheses, no LOIs exist yet, and any surplus goes to a reserve, free licences and safety work, never to selling data.

### Q-A6 · "Platforms ignore reports"
- **Live proof:** `/app/ladder` (S5): platform → StopNCII → PCSW → s.40.
- **Test:** T-LADDER
- **Answer:** Correct: one AI nude was reported twice and stayed up until the Oversight Board took the case [28]. DeepTrace tracks outcomes and escalates in steps (platform, StopNCII, PCSW, then the CSA s.40 tribunal complaint) [19].

### Q-A7 · "A perpetrator or false accuser could misuse it"
- **Live proof:** `/app/registry`: public information only, four labels, the PCA s.13 warning; the pack watermark; the consent screen.
- **Test:** T-REG1
- **Answer:** No public naming, no face search, no "authentic" certificate; packs go only to authorised bodies the survivor names. False cases are punishable (PCA s.13) [4], and CSA s.40 allows filing only by the aggrieved person, a person authorised in writing, or law enforcement [3].

### Q-A8, Q19 · "Data protection? What if the phone is seized?"
- **Live proof:** `/app/privacy` → type DELETE → Delete everything, live; encrypted IndexedDB.
- **Test:** T-WIPE, T-CRYPTO
- **Answer:** PDPO 2025: explicit, withdrawable consent, minimal sensitive data, a DPIA before pilot [8]. The sealed record is encrypted with a PIN-derived key and holds fingerprints, not images; delete-all is one tap; we do not claim protection against a forced unlock.

### Q-A9 · "Under-18s?"
- **Live proof:** `/demo` S3: the child path; IndexedDB stays empty.
- **Test:** T-CHILD
- **Answer:** Routed to 1098, 109, 999 and PCSW; nothing stored without a guardian or caseworker [8][9]. Never sent to mediation, and the app never asks a child to upload or describe images [3].

### Q-A10 · "Rural survivors, men, LGBTQ+?"
- **Live proof:** `/demo` S4 (a man, R13) and S5 (gender-diverse); Bangla by default; no install.
- **Test:** T-SCEN; `scenario-s4.spec.ts`
- **Answer:** Bangla-first, low-bandwidth PWA with gender-neutral flows: CSA s.25 covers every person [3]. We admit the digital divide remains; DeepTrace complements helplines, it does not replace them (section 25).

### Q-A11 · "Won't legal aid push the case into mediation?"
- **Live proof:** `/app/plan`: the R10 banner and the "Why am I seeing this?" sheet.
- **Test:** T-R10
- **Answer:** The 2025 ordinance makes mediation mandatory only for nine listed laws; cyber and pornography offences are not among them [7]. Rule R10 prevents any mediation route for image abuse, and a test enforces it.

### Q-A12 · "What is new compared with StopNCII and Take It Down?"
- **Live proof:** `/app/threat/prevent`: the adult is sent to StopNCII first, then sealing, account security, legal routes, follow-up.
- **Test:** none (T-THREAT covers the StopNCII step)
- **Answer:** Those tools do hashing only and are not in Bangla; they give no Bangladeshi legal routing, pack, warm referral or outcome tracking [19]. DeepTrace sends the adult to StopNCII's pre-emptive hashing first, then adds what it does not offer.

### Q-A13 · "Can you build this in eight days?"
- **Live proof:** `/demo`: the seven beats live; the repository history with four contributors and the phase PRs.
- **Test:** `check:all`
- **Answer:** Prototype scope only: fictional, non-explicit data; hashing and redaction; the pack; a rules-table referral engine; a mock dashboard. Everything else is roadmap with milestones (section 20).

### Q-N1 · "Isn't the registry a blacklist?"
- **Live proof:** `/app/registry`: one case only, four labels, no cross-case function.
- **Test:** T-NOXCASE
- **Answer:** No: it is private to one survivor's case, never pooled and never published. Each entry carries one label (Observed, Survivor-reported, Reported, Officially verified), so an allegation is never shown as a finding.

### Q-N2 · "Can you really monitor Telegram and Facebook?"
- **Live proof:** `/app/monitor`: off by default, simulated sources badged, honest limits.
- **Test:** T-MON-OFF
- **Answer:** Not everything, and we say so: the prototype simulates monitoring. The pilot starts with link watch and partner-side hash matching like StopNCII's [19]; private groups are out of reach.

### Q-N3 · "What do you do before an image is published?"
- **Live proof:** `/app/threat` → `/app/threat/accounts` → `/app/threat/prevent` (StopNCII).
- **Test:** T-THREAT; `scenario-s2.spec.ts`
- **Answer:** The threat path: seal the threats, secure accounts, a rule-based plan, and for adults with the original a StopNCII hash so partner platforms can block it before upload [19]. CSA s.25 already covers threatening to publish [3].

### Q-N5 · "Telegram, really?"
- **Live proof:** `/app/spread/link` → map; `demo_night_feed/58` is never returned: nothing is crawled.
- **Test:** T-ANCHOR
- **Answer:** We start from a public link the survivor already has, follow the "forwarded from" trail Telegram shows, and match copies against this case only. We do not crawl, index or touch private groups: Telegram's terms prohibit scraping [42].

### Q-N6 · "Paid takedown services already exist"
- **Live proof:** the free map and legal route; no takedown is sold.
- **Test:** none
- **Answer:** Yes, for clients who pay, mostly public figures and creators [24][41]. None offers Bangla, Bangladeshi legal routing, a court-oriented pack or free access for survivors.

### Q-N7 · "How does a survivor actually benefit?"
- **Live proof:** `/demo` S1 end to end in about 60 s; the table of spec 1.2.
- **Test:** `scenario-s1.spec.ts`
- **Answer:** In about ten minutes, with no name and no install, they leave with preserved proof, a map of the spread, the right office with a ready pack, and someone checking in afterwards (section 6.10).

### Q14 · "Why trust a student team?"
- **Live proof:** homepage: promises, team, limits.
- **Test:** none
- **Answer:** They shouldn't have to: trust comes from design (no images, no real name, delete-all), independent audit, partner co-ownership and a survivor advisory group with veto, before any real user (sections 8, 18.6).

### Q15, Q16 · "Is this legal advice? Isn't the cyber law controversial?"
- **Live proof:** any law card (`/app/law/csa-25`): "information, not advice", citation, date; only in-force text.
- **Test:** T-STALE
- **Answer:** Legal information, reviewed by a lawyer, with referral to NLASO 16699 [12]. The Act has critics [15]; we confine ourselves to sexual image abuse and take no position on the draft amendment.

### Q17 · "What is the evidence of demand?"
- **Live proof:** homepage numbers band with sources.
- **Test:** none
- **Answer:** Prevalence and help-seeking numbers [1][13], legal duties for universities and employers [10][11], and the Amader Kotha precedent [25]. Not yet: willingness to pay, which the pilot tests (16.2).

### Q18 · "What if the police are the problem?"
- **Live proof:** `/app/ladder` step 4 (S5: police refused) and `/app/authorisation`.
- **Test:** T-RULES (R7)
- **Answer:** DeepTrace offers a support-first path with no police, PCSW (women officers), and the s.40 route to the tribunal if a thana refuses [3][12].

### Q20 · "Why a PWA, not an Android app?"
- **Live proof:** opens in a phone browser; "Add to home screen" shows "Notes".
- **Test:** e2e title ("Notes")
- **Answer:** App stores can remove an app and an install is visible; a PWA works in any browser, on low-end phones, and avoids the dependency that killed other apps [27].

### Q21 · "What is the AI, then?"
- **Live proof:** the on-device blur on `/app/seal`; "rules, not AI" on the plan.
- **Test:** none
- **Answer:** Three modest uses: nudity classification on the device for blurring, an optional manipulation signal, later retrieval over vetted law. No face recognition, scraping or profiling (section 15).

### "The proposal says ReportLab and PostgreSQL"
- **Live proof:** decisions D-1 and D-2 (spec 11.3).
- **Test:** none
- **Answer:** Same design, simpler runtime: the pack is a print route saved as PDF (Bangla shaped correctly, nothing uploaded), and the prototype uses SQLite for fictional data. The pilot architecture is unchanged: ReportLab or WeasyPrint and PostgreSQL.
