# DeepTrace: pitch brief

**Hackathon on AI and Technology-Facilitated Gender-Based Violence (TGBV), Share-Net Bangladesh, Monday 14 December 2026. Theme 3: Empowerment and Response [2].**

*Seal it. Prove it. Get help.* · আপনার প্রমাণ, আপনার সিদ্ধান্ত (Your evidence, your decision)

Every number below comes from the DeepTrace proposal, with its reference number in square brackets. The list is at the end. Our own arithmetic is labelled as ours. The demo uses only fictional people and posts. No real person's name, photo, number or story appears in it.

---

## 1. Problem analysis

### 1.1 What happens to a survivor today

A person in Bangladesh finds their photo, real or AI-edited, on a Facebook page or a Telegram channel, or a stranger demands money to keep a picture private. Within minutes they need three things:
- to stop the panic;
- to keep proof before it disappears;
- to reach the right office without being sent in circles.

Today they get none of these reliably.

### 1.2 The scale

| Indicator | Finding | Ref |
|---|---|---|
| Women with technology access who faced TFGBV | 8.3% in their lifetime; 5.2% in the past year (a floor; the survey says the true figure may be higher) | [1] |
| Young women | 16% of women aged 20 to 24 | [1] |
| Who the perpetrators are | Strangers in 46% of cases | [1] |
| Knowing where to report | 48.5% of women know where to report; only 12% know the 109 helpline | [1] |
| Taking legal action | 13% of non-partner-violence survivors; average legal cost BDT 4,104 | [1] |
| Demand on police | 60,808 women approached Police Cyber Support for Women (PCSW) up to Sep 2024, about 16,000 a year (our arithmetic) | [13] |
| Justice | Dhaka Cyber Tribunal: 213 verdicts in 2,141 cases (2014 to 2022); 5,818 cases pending across 8 tribunals (Aug 2024). These are verdicts, not convictions. | [14] |
| Deepfakes in Bangladesh | 133 of 166 videos targeting one activist were deepfakes; 72 AI items circulated around the Feb 2026 election; schoolboys made AI sexual images of classmates (2026) | [15] |
| Telegram rings | RAB arrested five members of a Telegram ring that sold private images of female students and blackmailed them (Apr 2026) | [36][37] |
| Reach | 137.7M internet subscriptions; 75.1% smartphone penetration; about 77M Facebook users | [16] |
| Mobile money | bKash has 83M customers; 81,423 payment-fraud cases in 2025 | [16] |

### 1.3 The twelve gaps (proposal 3.3)

| # | Gap | Evidence |
|---|---|---|
| G1 | Nobody tells survivors where to go: services exist, but half of women don't know where to report | [1][12] |
| G2 | Evidence is weak or disputed: screenshots are called fake, posts vanish | [18] |
| G3 | "Is it real?" becomes the survivor's burden, though the law covers AI-made content (CSA s.2, s.25) | [3][18] |
| G4 | Platform reporting fails South Asian victims: an AI nude of an Indian public figure stayed up until the Meta Oversight Board acted | [28] |
| G5 | Hash-blocking isn't tracked or localised: StopNCII has 1M+ hashes but publishes no removal outcomes and has no Bangla legal routing | [19] |
| G6 | Fear of reputational harm and retaliation stops reporting | [25] |
| G7 | Storing evidence is itself a legal problem: PCA s.4 prohibits storing pornography | [4] |
| G8 | The wrong legal route causes harm: mediation is mandatory for nine laws, but cyber and pornography offences aren't among them | [7] |
| G9 | Shared and monitored phones: an app that announces itself can endanger the user | Assumption from practice |
| G10 | Men, boys and gender-diverse people are invisible: sextortion mainly targets boys and young men internationally | [33][35] |
| G11 | Evidence apps die: Joy (2018) vanished; 19 of 41 GBV apps reviewed are inaccessible | [27] |
| G12 | Detectors are unreliable and biased: best open-source AUC 0.58 on real-world media; bias against Asian women | [22][23] |

### 1.4 Why now

- **Generative AI makes a sexual deepfake from one public photo.** The Grok "undressing" scandal in January 2026 produced about 3 million images in days and led to EU, UK and Asian investigations and bans [29].
- **Bangladesh's Cyber Suraksha Act 2026** now names deepfake nudification in its definition of sexual harassment, and s.25 makes even *threatening* to publish an offence [3].
- **Other countries are moving to fast removal:** the US TAKE IT DOWN Act (48 hours), UK DUAA s.138, EU AI Act Art.50, Australia's eSafety 24-hour scheme [21].
- **Bangladesh has the law on paper and no survivor-facing workflow to use it.**

---

## 2. Motivation

1. **The gap between help existing and help being used.** 999, 109, 1098, PCSW and legal aid (16699) all exist [12], yet only 12% of women know 109 [1]. The help is there; survivors can't find it.
2. **The gap between reporting and justice.** About 16,000 women a year approach PCSW (our arithmetic from [13]), but Dhaka's tribunal reached verdicts in about 10% of cases [14]. Weak, disputed evidence is one reason (G2) [18].
3. **AI made the harm cheap and fast.** A deepfake now takes seconds [29], and Bangladeshi women, students and activists are already targeted [15].
4. **Existing tools stop after one step.** StopNCII blocks hashes but doesn't route or follow up [19]. Detectors score media but aren't built for survivors [23][24]. Helplines answer calls but don't keep evidence [12].
5. **Earlier apps died.** MoWCA's Joy app vanished, along with 19 of 41 GBV apps reviewed [27]. We wanted something built to last.

We built DeepTrace to answer one question existing tools don't: **"What is the next safe step for you, and did it work?"**

---

## 3. What DeepTrace does

A Bangla-first web app (PWA) that runs in the phone's browser, works offline, and keeps the picture on the phone.

| Stage | What the survivor gets |
|---|---|
| **Safe entry** | Looks like a plain "Notes" app; PIN lock; Exit on every screen (under 2 seconds); Esc twice also exits |
| **Seal it** | The screenshot or link is locked with a time and a fingerprint (SHA-256, pHash) on the phone. The picture stays encrypted and blurred and is never uploaded. A server receipt proves the time. |
| **Prove it** | A map of where the picture spread (Telegram-first, labelled links, "earliest observed", never "origin"); editing signals that never say "real" or "fake"; an evidence pack for PCSW or a lawyer with the blank s.65B(4) certificate page and no pictures |
| **Get help** | A legal plan from a rules table (R1 to R16): platform report, StopNCII, PCSW, legal aid, the s.40 tribunal route if police refuse, and never mediation; a consented hand-over to partners; an escalation ladder; monitoring the survivor turns on |
| **Before publication** | A threat path: don't pay, seal the threats, secure accounts, Bangladesh Bank hotline 16236 for mobile-money payments [12] |
| **Children** | "Are you under 18?" (answer not stored) leads to the child path: 1098, 109, 999, PCSW, Take It Down. Nothing is stored and no picture is ever asked for [8][19]. |
| **Institutions** | A partner inbox, outcome tracking and an anonymised dashboard that never shows a group smaller than 10 |

**Built and tested, not mocked:** six fictional scenarios and a 7-beat demo run end to end, with 316 unit, 134 API and 174 browser tests passing on the demo build.

---

## 4. Business strategy

### 4.1 Model: free for survivors, paid by institutions, funded to scale

DeepTrace has a **dual market**: survivors use it free; institutions pay because the law or their mission requires them to help. Amader Kotha has run on the same split since 2014: brands pay, workers call free [25].

| Revenue line | Who pays | What they get | Status |
|---|---|---|---|
| Institutional licence | Universities, factories or brands, NGOs | Workbench, hand-over inbox, anonymised dashboard, training, yearly legal-content updates | Hypothesis |
| Sponsor programme | RMG brands, telco or mobile-money CSR | Free access for a named group (a factory cluster, a campus), with anonymised reporting | Hypothesis |
| Grants | ICT Division Startup Grant (up to Tk 50 lakh), Numun Fund, UN Women/EU ESGBV, UNDP | Build and expand | Applications planned [32] |
| Training and compliance | The same institutions | Workshops on handling digital evidence | Hypothesis |
| **Never** | Survivors, advertisers, sale of data | | Principle |

Earned revenue plus philanthropy, as Thorn's Safer does [31].

### 4.2 Who pays, and why they would

| Segment | Why they would pay | Size | Ref |
|---|---|---|---|
| Universities | The 2009 High Court guideline requires harassment committees; UGC enforcement; UGC-UN Women MoU (27 Aug 2026) | 142 of about 169 universities have committees (about 84%); first wave: the 5 MoU universities | [10] |
| RMG factories and brands | ILO C190 ratified 20 Nov 2025; employer duty s.332; fines under s.307A | About 3.3M workers, about 52% women, so about 1.7M women (our arithmetic) | [11][17] |
| NGOs and legal aid | Digital intake and structured packs save caseworker time | To be mapped in Q1 2027 | Assumption |
| Mobile money and telcos | Fraud loss and trust; sextortion often ends in payments | bKash 83M customers | [16][32] |

### 4.3 Pricing (all hypotheses, to test in the pilot)

| Offer | Price (hypothesis) |
|---|---|
| University pilot | Free for 90 days |
| University licence | Tk 1.5 lakh a year |
| NGO / legal-aid licence | Tk 1.0 lakh a year |
| RMG sponsor programme | Tk 10 lakh a year per programme |
| Survivor | Free, always |

### 4.4 Go-to-market stages

| Stage | When | Goal |
|---|---|---|
| 0 Prototype | to 14 Dec 2026 | Win the room; book at least 3 partner conversations |
| 1 Co-design and compliance | Jan to Mar 2027 | Lawyer and psychosocial review, survivor advisory group, DPIA, security audit, PCSW and NLASO format sessions |
| 2 Closed pilots | Apr to Sep 2027 | 1 to 2 university campuses, 1 NGO, 1 factory cluster; at least 3 paid or sponsor commitments |
| 3 Early scale | Oct 2027 to 2028 | 10 universities, 4 NGOs, 1 RMG sponsor programme; earned revenue covers at least 40% of running cost |
| 4 Regional | 2029 | Open-source adaptation to another South Asian country |

### 4.5 What we don't know yet (stated honestly)

- Willingness to pay is untested; there are no signed letters of intent yet. The pilot's first deliverable is a paid or sponsor commitment from at least 3 institutions.
- Survivor demand is inferred from prevalence and help-seeking numbers [1][13], not from a user study of DeepTrace.
- The share of sextortion paid through mobile money is unknown and must not be quoted.

### 4.6 Why it won't die like earlier apps

- A web app: no app-store dependency.
- Hosting planned with an NGO or university; open-source code; an exit plan if the team disappears.
- Institution-funded, the model that kept Amader Kotha running [25][27][31].

---

## 5. Marketing strategy

**Principle:** we never market *to* survivors in public channels in ways that could expose them or exploit distress. We build trust through **trusted messengers** and sell **to institutions**.

**Positioning:** *For survivors of image-based abuse in Bangladesh, DeepTrace is the private, Bangla step-by-step service that keeps proof safe, shows the right legal route and follows up, unlike a hash tool or a detector that stops after one step.*

**Brand:** calm, non-clinical, non-militant, with a neutral icon and name option for shared phones.

| Audience | Message | Channel |
|---|---|---|
| University committees and registrars | "Meet your 2009 guideline duty for online cases, privately and with low effort" | Meetings through UGC and the MoU universities; a one-page compliance map; demo |
| RMG compliance leads and brands | "A silent, text-first channel that reaches women, with C190-ready reporting" | Phulki / Amader Kotha contacts; compliance forums |
| NGOs, legal aid, PCSW | "Better-prepared cases; no repeated stories" | Working sessions; a shared pack format |
| Trusted messengers (counsellors, teachers, student welfare officers, caseworkers) | "Give them this link when someone tells you" | Workshops, posters with QR codes, a one-page helper guide |
| General public (awareness, not acquisition) | "Real or fake, it is not your fault, and there are routes" | Partner social posts, campus events, short Bangla videos, timed with 16 Days of Activism |
| Funders and policymakers | "Outcome data nobody else publishes" | Briefings and an open data note |

**Institution funnel:** event or referral → demo → co-design workshop → free 90-day pilot → review against agreed KPIs → paid licence or sponsorship.

**What we won't do:** ad-target people searching for help; use testimonials or survivor stories as promotion; run scare marketing about deepfakes.

---

## 6. Why we're better than other teams and market competitors

### 6.1 Against tools already in the market

| Tool | What it does well | What it doesn't do for a Bangladeshi survivor | Ref |
|---|---|---|---|
| PCSW | Official, confidential, national | Survivors arrive without structured evidence; no outcome feedback | [12][13] |
| Helplines 999, 109, 1098, 16699 | Free, 24 hours | Low awareness (12% know 109); voice-based, so under-used by women | [1][12] |
| StopNCII / Take It Down | Image never leaves the device; 13+ platforms | Hashing only; no Bangla; no legal routing; no evidence pack; no published removal outcomes; doesn't cover Telegram | [19] |
| Deepfake detectors (Sensity, Hive, Reality Defender) | Advanced models | Enterprise products, not survivor-facing; best open-source AUC 0.58 in the wild | [23][24] |
| Unmochon (CHI 2021) | Showed that authentic evidence is a core need in Bangladesh | Research prototype, Messenger text only | [18] |
| Local safety apps (Dark Kak, Sakhi, Joy, Nibedita) | Local, Bangla | None handle image abuse, evidence or referral; Joy is gone | [27][31] |
| Paid takedown services (Loti AI, Ceartas) | Find copies and file removals | Paid, built for public figures; no Bangla or Bangladeshi law | [24][41] |

**Positioning in one line (proposal 4.3):** StopNCII asks "can this image be blocked?", detectors ask "is it fake?", a helpline asks "how can we help?". DeepTrace asks **"what is the next safe step for you, and did it work?"** We integrate with StopNCII and refer to PCSW; we don't compete with them.

### 6.2 Against other hackathon teams

Many entries in an AI hackathon will lead with a chatbot or a classifier, for example a chat companion that sorts a message into abuse types. Those are useful for *triage*. DeepTrace covers what comes **after** triage, where survivors actually get stuck:

| What judges should compare | Typical chat or classifier entry | DeepTrace |
|---|---|---|
| Evidence that holds up | A screenshot checklist, sometimes SHA-256 | SHA-256 and pHash, a server time receipt, a hash-chained custody log, a court-oriented pack with the s.65B(4) page |
| Where the image went | Not covered | A distribution map from public links, including Telegram [36] |
| Correct legal route | A law library or a complaint template | A rules engine: never mediation [7], the s.40 tribunal route past a refusing police station [3] |
| Institutions | "Here are the numbers to call" | Hand-over to PCSW and partners, a partner inbox, an anonymised dashboard, a business model |
| Follow-up | Ends when the tab closes | Encrypted case on the phone, escalation ladder, opt-in monitoring |
| Shared-phone safety | Quick exit, branded pages | Quick exit plus the "Notes" disguise and a PIN vault |
| AI honesty | Accuracy measured on synthetic text | One on-phone model for blurring; detection reported as a signal, never a verdict [23] |
| Lawful storage | Rarely addressed | Fingerprints, not pixels, because PCA s.4 prohibits storing pornography [4] |

### 6.3 Our moats (proposal 16.4)

1. A lawyer-signed, versioned rules table.
2. A verified directory of services.
3. Trusted partner relationships.
4. The only outcome dataset on takedown and referral in Bangladesh.
5. Survivor trust, earned by design and audit.

---

## 7. Why DeepTrace is significant

1. **It turns existing law into action.** The Cyber Suraksha Act 2026 [3], the Pornography Control Act 2012 [4] and the Evidence (Amendment) Act 2022 [5] already protect survivors. DeepTrace is the workflow that lets a survivor use them.
2. **It answers a legal trap others ignore.** A naive "evidence locker" storing intimate images would itself break PCA s.4 [4]. DeepTrace stores fingerprints, not pixels.
3. **It is honest about AI** when detectors score 0.58 AUC in the real world [23]. Evidence integrity, correct routing and outcome tracking are the product; detection is a signal.
4. **It closes the loop.** StopNCII publishes no removal outcomes [19]. DeepTrace logs who was told, when, and what happened, and escalates: platform → StopNCII → PCSW → s.40 tribunal [3].
5. **It acts before publication.** CSA s.25 already makes threatening to publish an offence [3]; Module B helps while the image is still only a threat.
6. **Its data becomes policy evidence.** Anonymised outcome data (groups of 10 or more) shows which routes work, which nobody publishes today.
7. **It meets the hackathon theme directly:** empowerment (the survivor controls every step) and response (proof, routing, hand-over, follow-up) [2].

**Theory of change (proposal 19.1):** survivors don't know where to go → proof is lost or disputed → reporting fails → harm continues. DeepTrace provides safe entry, sealing, routing, hand-over and check-ins, leading to faster first help, stronger evidence, fewer drop-outs and more survivor control, and in turn to policy informed by outcome data.

---

## 8. The gender issue

### 8.1 Why image-based abuse is a gendered harm

- **Women are targeted, and young women most.** 8.3% of women with technology access report TFGBV, rising to 16% at ages 20 to 24 [1]. Recent deepfake cases in Bangladesh include 133 deepfake videos targeting one woman activist, AI sexual images of school classmates and a Rajshahi University case [15], and a Telegram ring sold private images of female students [36].
- **The harm works through honour and shame.** Families focus on "is it real?" (G3) and on family honour; survivors fear reputational harm and retaliation, which stops reporting (G6) [18][25].
- **Women have less access and less voice.** Internet use is 56.6% for men and 50.2% for women [16]. On the Amader Kotha helpline about 60% of callers are men, although 53 to 60% of the workforce are women: voice channels under-serve women [25].
- **Women's phones are often not private.** Shared or monitored phones mean an app that announces itself can put a woman in danger (G9).
- **Institutions push the wrong remedy.** Survivors may be steered to "settle" through mediation, which the law doesn't apply to cyber and pornography offences [7].
- **International framing:** CEDAW General Recommendation No. 35 treats gender-based violence against women, including in technology-mediated settings, as a human-rights violation [34].

### 8.2 But it is not only women

- **Men and boys:** sextortion mainly targets boys and young men internationally [33]; a boy may think "this only happens to girls" and be close to paying.
- **Gender-diverse people:** hijra and LBQ people in Bangladesh face targeted online abuse and may fear exposure at a police station [35].
- **The law covers any person:** CSA s.25 protects anyone, with a higher penalty (up to 5 years or Tk 20 lakh) when the person is a woman or a child [3].

A women-only tool would exclude these survivors (G10). DeepTrace is designed around women's risks and open to every survivor.

---

## 9. Why DeepTrace is gender-sensitive

| Design choice | Why it matters for gender | Ref |
|---|---|---|
| **"Notes" disguise, PIN, Exit in under 2 seconds** | Protects women on shared or monitored phones from partners and in-laws | G9, [30] |
| **Picture never leaves the phone** | Removes the fear of the image being seen again by officers, staff or a server | [4][19] |
| **Never mediation, shown as a banner** | Stops survivors being pressured into "settling" a sexual-image case | [7] |
| **"Real or fake, it is not your fault" and the family card** | Lifts the burden of proving authenticity and counters honour-based blame | [3][18] |
| **Text and taps, not voice** | Reaches women who can't speak freely at home; voice channels under-serve women | [25] |
| **Gender not asked by default; neutral language** | Doesn't force disclosure; works for men, boys and gender-diverse people | [33][35] |
| **Sextortion path tested with male scenarios** (S4) | Reaches boys and men who think "this only happens to girls" | [33] |
| **Gender-diverse scenario** (S5) with a no-police "support first" option | Lets those at legal risk from reporting still seal evidence and get support | [35] |
| **Child path that stores nothing** | Protects girls and boys under 18; never asks a child for images | [8][9][19] |
| **No religion, marital-status or class questions** | Avoids honour-, marriage- and class-based judgement | Proposal 7.1 |
| **Free, low-end phone, Bangla first, legal aid 16699** | Women's lower access and income aren't a barrier | [1][12][16] |
| **Language that does no harm** | The app says "survivor" or "you", never "victim", and avoids terms like "revenge porn" | Proposal 7.3 |
| **Chayn and UNFPA trauma-informed principles as acceptance tests** | Safety, agency, equity, privacy, accountability, plurality, power-sharing, hope | [30] |
| **Participation:** a gender and SRHR lead signs off every screen; a survivor and practitioner advisory group with veto power before any pilot | Women and affected people shape the tool, not just use it | [30] |
| **Disaggregated data only in groups of 10 or more** | Lets us see which women and groups we fail, without exposing anyone | Proposal 7.2 |

---

## 10. Privacy and personal information in the demo

- **Fictional data only.** Mitu, Rakib, Shathi, Joya and Nabila are fictional composites. Every post, channel (`demo_dhaka_gossip` and so on) and account in the demo is made up, and every screen carries "Prototype · fictional data".
- **No real images.** The demo uses non-explicit fictional images; no real person's photo appears.
- **Simulated parts are labelled** (partner replies, monitoring feed, Telegram lookups) with the "Simulated" badge.
- **Network proof:** during the demo the browser's network panel shows only localhost, with zero image bytes sent.
- **Team details:** before Monday, check whether the homepage footer (team member names) and the "Request a pilot" email should be shown on screen, or replaced with a team or organisation address.

---

## 11. Key lines for the pitch

- "In Bangladesh only 12% of women know the 109 helpline [1], and Dhaka's Cyber Tribunal reached verdicts in 213 of 2,141 cases [14]. The help exists; survivors can't reach it, and their evidence doesn't hold."
- "DeepTrace seals proof on the survivor's own phone, as fingerprints, not pictures, because storing the picture would itself break PCA s.4 [4]."
- "We give signals, not verdicts. The best open-source detector scores 0.58 AUC on real-world media [23], and the law treats AI-made and real images the same [3]."
- "Never mediation, and a legal route past a police station that refuses [3][7]."
- "Free for survivors, paid by institutions, the model that has kept Amader Kotha running since 2014 [25]."
- "Our ask: introductions to PCSW, NLASO and UGC for a pilot in January 2027."

---

## References (from the DeepTrace proposal, section 26)

1. Bangladesh Bureau of Statistics and UNFPA (2025). *Highlights: Violence Against Women Survey Bangladesh 2024.*
2. Share-Net Bangladesh (2026). *11th National Share-Net Knowledge Fair 2026: Concept Note and Hackathon on AI and TGBV guidelines.*
3. Government of Bangladesh. *Cyber Suraksha Act 2026* (Act No. 81 of 2026), ss.2, 8, 25, 30, 32, 39, 40, 43-46.
4. Government of Bangladesh. *Pornography Control Act 2012*, ss.4-8, 10, 13.
5. Government of Bangladesh. *Evidence (Amendment) Act 2022*, ss.45A, 65A, 65B, 85B, 88A, 146 proviso.
7. Government of Bangladesh. *Legal Aid Services (Amendment) Ordinance 2025.*
8. Government of Bangladesh. *Personal Data Protection Ordinance 2025.*
9. Government of Bangladesh. *Children Act 2013.*
10. High Court Division (2009). *BNWLA v. Government of Bangladesh* (sexual harassment guidelines); UGC enforcement data; UGC-UN Women MoU, 27 Aug 2026.
11. ILO Convention 190, ratified 20 Nov 2025; Labour (Amendment) Ordinance 2025; Labour Rules r.361Ka.
12. Bangladesh Police, *Police Cyber Support for Women*; NLASO 16699; 999, 109, 1098; Bangladesh Bank 16236.
13. Jahan, N. (24 Nov 2025). "When danger strikes, where can women turn?" *The Daily Star*.
14. Dhaka Cyber Tribunal outcomes 2014-2022, compiled in *Dhaka Tribune* and *The Daily Star*.
15. Zarif, M. (2026). "Bangladesh weighs tougher cyber law as AI-generated abuse targets women." *Global Voices Advox*; Amnesty International (Nov 2026).
16. BTRC subscriber data (Aug 2026); BSS (Oct 2026); NapoleonCat (2026); bKash figures (team research brief).
17. Garment workforce and harassment under-reporting (team research brief).
18. Sultana, S. et al. (2021). "Unmochon: A Tool to Combat Online Sexual Harassment over Facebook Messenger." *Proc. ACM CHI 2021*.
19. StopNCII.org; NCMEC, Take It Down; Center for Democracy and Technology.
21. U.S. TAKE IT DOWN Act; UK Data (Use and Access) Act 2025 s.138; EU AI Act Art.50; Australia eSafety Commissioner.
22. Trinh, L. and Liu, Y. (2021). "An Examination of Fairness of AI Models for Deepfake Detection." arXiv:2105.00558; *BanglaFake* (2025), arXiv:2505.10885.
23. Chandra et al. (2025). *Deepfake-Eval-2024.* arXiv:2503.02857.
24. Sensity, Hive, Reality Defender, Deepware (vendor material, 2026); Loti AI (Series A, Apr 2025).
25. Amader Kotha helpline (Phulki); G²LM|LIC field experiment on harassment reporting.
27. NNEDV DocuSAFE shutdown; Stevens et al. (2024), *Frontiers in Psychology*; Stephenson et al. (2026), "SherLoc," CHI 2026; MoWCA Joy app.
28. Meta Oversight Board decisions (2024, 2026).
29. Grok "undressing" scandal (Jan 2026); C2PA on Pixel 10; SynthID; Harvard (2026) NCII whitepaper.
30. UNFPA (2023). *Safe and Ethical Technology for GBV*; Chayn trauma-informed design principles.
31. Thorn (Safer); Green Delta Insurance, Nibedita; Dark Kak; Sakhi; HELP app.
32. ICT Division Startup Grant; Numun Fund; UN Women/EU ESGBV; UNDP; telco CSR.
33. NCMEC (2026), sextortion data; Thorn and NCMEC, *Trends in Financial Sextortion*.
34. UN CEDAW Committee (2017). General Recommendation No. 35 on gender-based violence against women.
35. Outright International (2026), online GBV against LBQ people in Bangladesh; EngageMedia, "Invisible Yet Targeted".
36. Dhaka Tribune (27 Apr 2026). "Five arrested as Telegram ring targets female students."
37. bdnews24.com (2025-2026); TBS News.
41. Ceartas (2026), service description; TheWrap (2026).
