# Progress (p7-taeen)

## AI check, measured 12 Dec 2026 (images never used in training)

| Test set | Pretrained only | Recalibrated head |
|---|---|---|
| HiDF held-out (n = 48) | AUC 0.556 | **AUC 0.785** |
| 140k test split (n = 300) | AUC 0.550, 37% of real flagged | **AUC 0.921, 7% of real flagged** |

States with the head, 140k: real 116 no indicators / 23 cannot assess / 11 indicators; fake 107 indicators / 33
cannot assess / 10 no indicators. The two signals fixtures and app screenshots now answer "cannot assess".

## Assistant
50 paraphrased questions: 38/42 right answer first, 41/42 in the top three; 1 of 8 off-topic answered.

## Tracing (live)
Wikipedia page: same picture at distance 0; unrelated page: no match; localhost, LAN and cloud-metadata addresses
refused; t.me/durov/400 dated; channel scan of @telegram found the picture among 40 posts; m.facebook.com → needs a
login.

## 12 Dec: Know the law (homepage)
- Four tabs: your situation (6), the laws (10 instruments, 33 sections, search in bn or en, 7 topics, official bdlaws links for [3][4][5]), complaint to verdict (animated CSA timeline, honest evidence steps, what the law does not do), who does what (10 offices).
- Checked at 360 bn, 390 en and 1440 en: no sideways scroll, no page errors. vitest 365 pass; tsc, eslint clean; home e2e pass (four /app specs failed once under parallel load and pass alone).
- Later, 12 Dec: Know the law gains "Get ready" (9-item checklist, nothing stored), "Questions" (13 fixed answers as a chat, with sources), "Checked: December 2026" and "Lawyer review pending" on every fact, a 7th situation (abusive comments, harassment or threats), and "Safe place, health and support" (OCC, DMP Women Support and Investigation Division, government shelters; refs [49] to [51], no phone numbers until called). Reviewer recommendations covered; ASK halfway home and economic assistance left out (no source found).
- 12 Dec, P7.6: Law-Mate tab (ask in own words; e5 search over 49 passages, optional Claude answer with guard and citations, word search offline), complaint draft builder in "Get ready", fingerprint demo under How it works, business points (B2B2C model, partner groups, cautions, Law-Mate cost) in proposal 17.1 with ref [52]. Live Haiku: English and Bangla answers cited and guarded, about 2 s warm, about 600 output tokens in Bangla; the second call reads 17k cached tokens. vitest 371, pytest assist 14, tsc and eslint clean, e2e 48 pass serially. Checked at 360 bn and 1440 en: no sideways scroll, no page errors.
- 12 Dec (late), P7.7: Know the law grows to 11 instruments and 42 sections (CSA ss.18, 19, 21, 22; Penal Code threats, anonymous threats, extortion, defamation; Constitution art. 43) and 10 situations (hacked account, account pretending to be me, private details shared). Law-Mate is a chat with follow-ups over all 88 passages, structured answers (direct answer, law and section with penalty, next steps with checked numbers), compact source cards with tap-to-call. Live evaluation: 22 questions in bn and en, all law questions answered, cited and guarded; off-topic declined; uncovered law (domestic violence) answered honestly with 16699 and 109. vitest 371, pytest assist 16, e2e 48 pass serially; 360 bn and 1440 en clean.
- 12 Dec (night), P7.8: three new situations (13 in all), under-18 switch, BLAST in "who does what"; Law-Mate inside /app/assist (AI answer with review label, cited help steps, law cards); homepage Law-Mate shows kb cards from the server; cost caps (per visitor, per minute, daily budget). Live: 9 questions in bn and en, all cited and guarded, France declined, 2.2 to 5.6 s warm, no gendered pronouns after the prompt fix. vitest 373, pytest pass, own OK, e2e 74 pass serially (2 skipped). Checked /app/assist at 360 bn and the under-18 switch at 1440 en: no sideways scroll.
