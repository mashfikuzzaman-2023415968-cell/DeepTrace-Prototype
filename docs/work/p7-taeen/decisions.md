# Decisions (p7-taeen)

- Full fine-tuning was dropped: on CPU the loss stayed at about 0.7 after an epoch (30 min). A linear head on frozen
  features (layers 4, 8, 12 CLS + mean patch token) trains in minutes and leaves the Find-copies embedding unchanged.
- Every training and test image is re-encoded the same way (512 px, JPEG q90): HiDF's reals mix PNG and JPEG and its
  fakes are JPEG, so the model could otherwise learn the file format.
- Out-of-scope guard: a picture whose features sit far from the training pictures (mean |z| above the 99th percentile)
  is answered "cannot assess" instead of guessed (screenshots, for example).
- HiDF is CC BY-NC 4.0: the head is for the non-commercial prototype and competition only.
- No ML on Telegram pictures (Telegram's terms [42]); only fingerprints are compared.
- Facebook posts behind a login are reported as "needs a login", never as "no match".
- Web search needs a Google Cloud key with billing; without one the option is hidden. No free reverse-image API exists.
- LLM: Claude Haiku through the official SDK, structured output restricted to the candidate ids; off by default and
  asked per question.
- Removal check: only a 404/410 or Telegram's "Post not found" marks a report Removed by itself; a page that is still up
  without the picture waits for the person; a login wall or outage is "could not check". Facebook posts usually sit
  behind a login, so they usually answer "could not check".
- Search removal: Google's "Remove personal sexual content from Google Search" page was read on 12 Dec 2026 [48].
  Microsoft's page did not load for us, so Bing is not named until someone checks it.
- The AI check and the assistant's text model share one lock (`analysis/model.py` TORCH_LOCK): loading a model with
  `transformers` moves PyTorch's default device for every thread, so a question answered while the other model loaded
  failed (found in the demo build). Both import from `transformers` submodules (the lazy top level is not thread-safe).
  `npm run demo` loads both models at start-up so the first question on stage never waits.
- Demo samples stay outside the repository (`tgbv/demo-samples/`): two StyleGAN faces from the 140k test split (nobody
  real, never trained on) for "indicators found", and the S1 screenshot to post on the team's Telegram channels.
- 12 Dec: Know the law replaces the four homepage law cards. Its text is the home module's own (from proposal 9.1 to 9.5), not the legal module's cards.yaml, so no cross-module import or contract patch; the in-app law cards stay the lawyer-signed source for the plan. Search treats a number as a whole number ("25" finds s.25, not 2025). New references [6] [8] [9] [19] added to the home reference list.
- 12 Dec: Support places are shown without phone numbers: official DMP pages give different numbers and OCC counts differ between reports, so names, services and sources only until the team checks by calling. The DMP centre is named by its division, since "victim" is a banned on-screen word.
- 12 Dec: Law-Mate shows AI-written text, unlike the in-app assistant (retrieval only). Allowed because: it is off until the person switches it on (question only, no picture); Claude Haiku 5.5 answers only from the 49 passages on the homepage and must cite them (structured output, cites limited to known ids); the server rejects an answer with no cite, a banned word, or any number not already in the texts; the answer is labelled "Written by AI" with "Lawyer review pending" and shown above the cited sections. Without consent or without the server, Law-Mate is e5 search, then a word search on the phone. Cost controls: cached law text (prompt caching), answer cache keyed by a hash of the question, 20 AI calls a minute, 6.5 s timeout so the app's 8 s limit still gets the sections.
- 12 Dec: The complaint draft names offence sections only (DRAFT_KINDS, a subset of SITUATIONS) and is labelled "Draft only, not an official complaint"; nothing is saved or sent. The fingerprint demo hashes in the browser (crypto.subtle) and never shows or sends the picture.
- 12 Dec (late): New law content only from official bdlaws text, read 12 Dec: CSA 2026 ss.18, 19, 21, 22 (act-print-1710), Penal Code ss.383/384, 499/500, 503/506, 507 (act-11, ref [53]), Constitution art. 43 (act-367, ref [54]). The Domestic Violence Act 2010, Children Act 2013 identity section, Telecommunication Act 2001 and Trafficking Act 2012 could not be read (garbled Bangla pages, a dead MoWCA link, a scanned PDF), so they are listed in proposal 9.1 as "not yet read" and Law-Mate says plainly they are not covered. CSA has no standalone impersonation offence; the "account pretending to be me" situation says so.
- 12 Dec (late): Law-Mate's corpus is now every part of Know the law (88 passages: sections, situations, court steps, evidence, limits, offices with checked numbers, support, checklist, answers), read from data/law.json, which now holds the situations, steps, offices and checklist too (one source for web and server). Follow-ups send up to 3 earlier turns. Claude runs with thinking off and effort low: a live set of 22 questions passed the guard more often and stayed under the 6.5 s limit (2.3 to 5 s warm), while thinking on reached 6.9 s and failed the guard once. The prompt cache (1 hour) is warmed at demo start and when the tab opens, so the first question is not slowed by the cache write. Search threshold FIRST raised to 0.055 after recalibrating on the larger corpus.
