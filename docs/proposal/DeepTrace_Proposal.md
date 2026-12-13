# DeepTrace: AI-Assisted Detection, Evidence Mapping & Survivor-Controlled Reporting of Non-Consensual Sexual Deepfakes

**Seal it. Prove it. Get help. — helping young people recognise suspected non-consensual sexual deepfakes, discover related copies, preserve evidence and respond safely, with survivor-controlled reporting, referral and follow-up in Bangladesh**

*আপনার প্রমাণ, আপনার সিদ্ধান্ত — Your evidence, your decision*

| | |
|---|---|
| **Event** | Hackathon on AI and Technology-Facilitated Gender-Based Violence (TGBV), 11th National Share-Net Knowledge Fair 2026, "AI: Safe Tech Saves Lives" (Share-Net Bangladesh, hosted by RedOrange) [2] |
| **Challenge theme** | Theme 3: Empowerment and Response |
| **Date and venue** | Monday 14 December 2026, Hotel Sheraton, Banani, Dhaka |
| **Team** | [Member 1, team lead, CSE]; [Member 2, AI and backend, CSE]; [Member 3, frontend and UX, CSE]; [Member 4, gender and SRHR lead]; [Member 5, law and policy lead] (names are placeholders) |
| **University** | University of Dhaka, Department of CSE |
| **Version** | 3.2, 13 December 2026 (final). Adds **exposure intelligence, "Where it was seen"** (Section 6.11): a case-scoped, policy-gated service that records where the picture was observed, whether each copy is still available, whether it came back, and how far reports have got, as the end-state product around Find copies and live tracing. Earlier, 3.1: Adds **live tracing on the internet** (public Facebook, Telegram, X, Instagram, TikTok and website links opened and checked by fingerprint, Telegram "forwarded from" trails followed, optional Google web search with separate consent), a **meaning-based assistant** (multilingual embeddings, Bangla and English, optional LLM re-ranking that can only pick verified answers) and **measured detector results** on public deepfake datasets (Section 15.4). 3.0 fused the **selected application** (the concept the jury shortlisted: AI-assisted detection, discovery of related copies, a source graph, an AI-guided response assistant and survivor-controlled export) with the v2.0 prototype design (safe entry, sealing, legal routing, threat response, referral and outcome tracking). Nothing from v2.0 is removed; Section 6.0 shows how the two fit. |

**How to read this document.** Every claim carries a number that points to the reference list in Section 26. A tag shows what is true today: **[P]** will be in the working prototype on 14 December, **[S]** is simulated in the prototype (for example, a partner's inbox), and **[R]** is roadmap only. Anything not taken from a cited source is labelled **ESTIMATE** or **ASSUMPTION**, and Appendix A lists every fact we will re-confirm before presenting. Limitations are in Section 25.

---

## Contents

1. Executive summary
2. Assumptions and scope
3. Problem statement
4. Literature review and how DeepTrace differs
5. Objectives
6. The solution, seen from the survivor's side
7. Gender justice and inclusivity
8. Survivor safety and support
9. Legal framework and institutional coordination
10. Referral mechanism (proactive)
11. Functional requirements
12. Non-functional requirements
13. Stakeholders
14. System architecture
15. Responsible AI
16. Market demand
17. Business model, go-to-market and marketing strategy
18. Sustainability and budget
19. Impact and outcome analysis
20. Prototype plan, timeline and the 3-hour sprint
21. Team capacity
22. Risk register
23. Feasibility
24. Jury Q&A
25. Limitations
26. References
- Appendix A: Verification checklist
- Appendix B: Pitch outline and demo script
- Appendix C: Sample Bangla microcopy

---

## 1. Executive summary

**In one paragraph.** When intimate images of a person are leaked, or a face is pasted onto a sexual image, or a stranger demands money to keep a photo private, the person in front of the phone needs three things within minutes: to stop the panic, to preserve proof before it disappears, and to reach the right office without being sent in circles. In Bangladesh they get none of this reliably. Only 48.5% of women know where to report violence and 12% know the 109 helpline [1]. Police Cyber Support for Women (PCSW) has been approached by 60,808 women [13], yet Dhaka's Cyber Tribunal delivered verdicts in 213 of 2,141 cases filed between 2014 and 2022 [14]. DeepTrace is a Bangla-first, private web app that lets a survivor **seal** evidence on their own phone as fingerprints (hashes) rather than as intimate images, understand what the law offers them in plain language, and use **AI as an assistant, never a judge**: a pretrained image-manipulation classifier gives an **uncertainty-aware indicator** (never "fake" or "real"); perceptual hashing plus image embeddings **discover related copies, even resized, cropped or edited ones**, inside a limited, authorised collection; a **source graph** shows where each copy appeared, through which public handles and when, labelling the earliest *observed* upload as exactly that, not as the origin; and a **retrieval-based response assistant**, grounded in a curated knowledge base of verified procedures, suggests next steps and opens an **emergency window** (999, 109, PCSW) the moment a message signals immediate danger. Before anything is exported, the survivor **reviews suggested redactions** and decides what is shared. The survivor can then be handed on, with consent, to police, legal aid, counselling and platform takedown routes. It then **tracks what happened** at each step and escalates when a step fails. It also acts **before** an image is ever published: when someone threatens or blackmails, DeepTrace helps the survivor preserve the threats, lock down their accounts and act early, because the Cyber Suraksha Act s.25 already makes *threatening* to publish an offence [3]. Survivors never pay.

**Why this can win.** Five things set DeepTrace apart from the typical hackathon entry.

1. **It is built around the law as it stands in December 2026, not the law as reported.** It reads the Cyber Suraksha Act 2026 [3], the Pornography Control Act 2012 [4] and the Evidence (Amendment) Act 2022 [5] from primary text. Its key design choice follows directly: the Pornography Control Act s.4 prohibits *storing* pornography [4], so a naive "evidence locker" would itself be unlawful. DeepTrace stores fingerprints, not pixels.
2. **It uses AI where AI helps, and is honest about where it fails.** Three AI components do real work: manipulation assessment, similarity discovery of edited copies, and a grounded response assistant. But the best open-source detector scored an AUC of only 0.58 on real-world media in Deepfake-Eval-2024 [23], so every AI output is an **indicator for human review**, shown as a band with its reasons, never a verdict. *Evidence integrity, discovery, correct routing and outcome tracking* are the product; the AI makes them faster.
3. **It learns from dead apps.** MoWCA's Joy app disappeared, as did 19 of 41 GBV reporting and evidence apps reviewed in one study [27]. DeepTrace is a web app (no app-store dependency), is planned for NGO or university hosting, open-sources its code, and is funded by institutions in the model that has kept the Amader Kotha RMG helpline running since 2014 [25].
4. **It closes the loop.** StopNCII has created over 1 million hashes but publishes no removal-outcome data [19]. A Meta Oversight Board case showed an AI nude of an Indian public figure was reported twice and not removed until the Board took it up [28]. DeepTrace logs, per case, who was told, when, and what happened, then escalates: platform, then StopNCII, then PCSW, then the Cyber Suraksha Act s.40 route to the tribunal [3].
5. **It works before publication and after the case seems closed.** A threat-response path (Module B) helps survivors act while the image is still only a threat. A private, case-specific account registry (Module A) keeps every account and link in one place with honest status labels. From a single public link, an evidence-labelled **distribution map** shows where the content was observed, including on Telegram public channels, where Bangladeshi rings trade such images [36] and which StopNCII does not reach [19]. Optional, survivor-controlled monitoring (Module C) means that if the abuse resurfaces months later, the survivor returns to their sealed record instead of starting from zero. Monitoring is **off by default**, and DeepTrace never builds a public blacklist.

**What we will show on 14 December [P].** A complete journey on fictional, non-explicit demo data: safe entry with a one-tap **emergency window**, a pseudonymous case started from a file **or a suspicious URL**, on-device fingerprinting and blurring, an **AI manipulation assessment** (classifier band plus file signals, never a verdict), **"Find copies"**: hash-and-embedding discovery across an authorised collection of simulated public posts that finds resized, cropped and edited copies, a **source graph** (our distribution map) with public handles, timestamps and similarity edges, including fictional Telegram-style public links (forwarded and copied posts, first-seen order, platform-ready reports), an **AI-guided response assistant** with emergency keyword triggers, a **prevention screen** (StopNCII and Take It Down), a **redaction review** before export, a lawful routing engine with a visible rules table, a court-oriented evidence pack, a threat-response flow with an account-security checklist, a private account registry with four status labels, a simulated opt-in monitoring alert, **exposure intelligence** ("Where it was seen": a source-policy registry that denies by default, a scan across approved sources with live progress and stated skip reasons, survivor review of every candidate, an exposure map, a timeline with three kinds of time, still-available and came-back tracking, and report status per copy; on fictional and simulated sources), a mock partner dashboard and a follow-up timeline. Everything else is on the roadmap in Section 20 and labelled **[R]**.

**The full product, beyond the demo.** The end state is one survivor-controlled service that answers four questions about a picture: *where was it seen, is it still up, did it come back, and what has been reported* (Section 6.11). It reaches only sources DeepTrace is allowed to read, each listed in a reviewed source-policy registry: the links the survivor adds, approved public websites that permit it, Meta's Graph API for Pages that authorise it, Meta's Content Library through an approved research or NGO partner, case-anchored public Telegram channels after counsel review, Google web detection with separate consent, and partner hash matching where the platform does the matching. It never claims to search the whole internet, never reads private chats or login-only places, and never searches for faces.

**Where to find the case for DeepTrace.** Motivation and problem analysis: Sections 3.6-3.7. Why we are different and stronger: Section 4.4. Gender impact: Section 7.3. Business, marketing and the investment case: Sections 16-18 (market size 17.5, why buy 17.6, why invest 17.7, 12-month plan 17.9). Survivor benefit and impact: Sections 6.10 and 19.

**What we ask of the jury.** Recognition that this is a fundable, deployable service with a named pilot path (universities under the 2009 High Court guideline [10], the RMG sector under ILO C190 [11], and NGO case-management), and support to begin partner conversations in January 2027.

---

## 2. Assumptions and scope

1. **Reading of the brief.** We treat "survivor" as any person, of any gender, age or background, who is a target of non-consensual intimate imagery (NCII), AI-generated sexual imagery ("deepfake nudification") or sextortion. We do not address general online harassment, misinformation or political deepfakes, which fall outside our legal and design scope.
2. **Law.** Statements about Bangladeshi law come from the primary texts on bdlaws.minlaw.gov.bd read in December 2026 [3][4][5]. DeepTrace provides **legal information, not legal advice**. A lawyer on our team's partner list will review all legal copy before any real user sees it (Appendix A).
3. **Data.** The prototype uses only fictional, non-explicit demo data. No real survivor, real intimate image or real police record is used or needed.
4. **Prices, budgets and targets** in Sections 17-19 are **ESTIMATES or ASSUMPTIONS** unless attached to a source. They are hypotheses to be tested in a pilot, and we say so wherever they appear.
5. **No partnerships are claimed.** We have no signed MoUs, letters of intent or pilot results. Named institutions are *candidate partners* chosen because documents we cite give them a mandate.
6. **Scope of the AI in the prototype.** The classifier, the embeddings and the assistant run on **fictional, non-explicit images and simulated public posts**, within a **limited, authorised collection**. There is **no internet-wide search**, no face search and no live platform scraping. Any live deployment needs legal review, an ethics review and platform or partner agreements (Appendix A).
7. **Status of contested items.** A September 2026 draft amendment to the Cyber Suraksha Act would raise s.25 penalties; it is with a cabinet committee and has been criticised by TIB, CPJ and rights groups [15]. We describe the Act as enacted and do not take a position on the draft.

---

## 3. Problem statement

**The problem in one paragraph.** Non-consensual sexual deepfakes are a form of technology-facilitated gender-based violence: a person's face or body is placed into sexual imagery without consent, and the result is used to humiliate, threaten or control them. Once it is posted, copies spread across platforms and are **cropped, resized, re-encoded and edited**, so the survivor cannot tell where it is, a fingerprint of one copy misses the edited ones, and reporting is **fragmented**: one platform, one form, one message at a time, with repeated exposure to the material every time they look. Survivors need a **privacy-preserving AI solution** that helps them **discover related content, organise evidence and prepare reports without disclosing their legal identity**, and that keeps a clear line between **suspected manipulation** (what software can indicate) and **verified abuse** (what only a competent authority can establish). DeepTrace combines **AI-assisted media analysis, content-similarity matching, public-source mapping and survivor-controlled evidence preparation**, on top of the Bangladeshi legal routing, referral and follow-up described in Sections 9-10.

### 3.1 Four people DeepTrace is built for

These are fictional composites that reflect patterns in the sources we cite.

- **Mitu, 21, university student, Dhaka.** A fake Facebook page posts her face on a sexualised body. Classmates share it. Her family asks whether it is real. She does not know who posted first, how to prove it is fake, or whom to call.
- **Rakib, 17, college student, Rajshahi.** A stranger on Instagram tricks him into sending a photo, then demands bKash money. He is ashamed, believes "this only happens to girls", and is close to paying. He is a minor, so he needs a different path.
- **Shathi, 29, garment worker, Gazipur.** A former partner threatens to leak real private photos. She uses her husband's phone, so any app that announces itself could put her in danger. She cannot easily phone a helpline from a crowded home.
- **Joya, 26, hijra rights activist, Dhaka.** Her photos are edited and posted with her address. She doubts police will take her seriously and fears that going to a police station may expose her further.

All four share one need: **a private, calm, step-by-step way to act**. None needs another dashboard or another lecture.

### 3.2 Evidence of scale

| Indicator | Finding | Ref |
|---|---|---|
| Lifetime TFGBV, women with technology access | 8.3%; 5.2% in the past year | [1] |
| Young women | 16% of women aged 20-24 | [1] |
| City corporations | About 12% lifetime | [1] |
| Perpetrators | Strangers are 46% | [1] |
| Knowing where to report | 48.5% know where to report; 12% know 109 | [1] |
| Legal action | 13% of non-partner-violence survivors take legal action; average legal cost BDT 4,104 | [1] |
| PCSW demand | 60,808 women approached (to Sep 2024) | [13] |
| Justice outcome | Dhaka Cyber Tribunal: 213 verdicts in 2,141 cases (2014-22); 8 tribunals nationwide, 5,818 cases pending (Aug 2024) | [14] |
| Deepfake abuse | 133 of 166 videos targeting activist Farzana Sithi were deepfakes; 72 AI items circulated around the Feb 2026 election; schoolboys made AI sexual images of classmates (2026); a Rajshahi University case | [15] |
| Digital reach | 137.7M internet subscriptions; 75.1% smartphone penetration; ~77M Facebook users; internet use 56.6% of men vs 50.2% of women | [16] |
| Mobile money | bKash has 83M customers; 81,423 payment-fraud cases in 2025 | [16] |
| Garment workforce | ~3.3M workers, ~52% women; harassment under-reported, higher in factories with no anti-harassment cell | [17] |
| Telegram rings in Bangladesh | RAB arrested five members of a Telegram-based ring that obtained, stored and sold private images and videos of female students and blackmailed them (April 2026); a Dhaka magistrate ordered a probe after press reports of nude videos of thousands of young women sold through Telegram channels | [36][37] |
| Telegram abuse at scale (international) | AI Forensics (2026): 2.8 million messages in 16 groups over six weeks, nearly 25,000 users in Italy and Spain trading and monetising intimate images; Wired (2024): at least 50 "nudify" bots on Telegram with millions of monthly users (estimate) | [38][39] |
| Takedown alone does not end spread | Telegram says deepfake pornography is banned and reports removing large volumes of violating posts, yet new channels and bots reappear after removal | [39][40] |

**How we read these numbers.**
- The 8.3% figure covers women with technology access and counts only some forms of TFGBV, and the survey itself notes the true figure may be higher [1]. Advocacy studies report 45-89% under broader definitions; we use the official survey because it is the most defensible and treat it as a floor.
- From the 60,808 figure over the roughly 3.8 years from PCSW's launch (Nov 2020) to Sep 2024, we derive about 16,000 women per year approaching PCSW (**our arithmetic, approximate**). It shows that demand for help already reaches a single police unit at scale.
- The Dhaka verdict ratio (213/2,141, about 10%) counts verdicts, not convictions. We never quote it as a conviction rate.

### 3.3 The gaps

| # | Gap | What happens today | Evidence |
|---|---|---|---|
| G1 | **No one tells survivors where to go.** | Services exist (999, 109, PCSW, legal aid, NGOs) but half of women do not know where to report | [1][12] |
| G2 | **Evidence is weak or disputed.** | Screenshots are challenged as fake; posts vanish before anyone records them; no record of when and where | [18] |
| G3 | **"Is it real?" becomes the survivor's burden.** | Families and officials focus on authenticity; harm is the same either way, and the law covers AI-generated content (CSA s.2, s.25) [3] | [3][18] |
| G4 | **Platform reporting fails South Asian victims.** | An AI nude of an Indian public figure was reported twice and not removed until the Oversight Board acted; the 2026 decision asks for stronger protection of people who are not public figures | [28] |
| G5 | **Hash-blocking is not tracked or localised.** | StopNCII has 1M+ hashes and 13+ platform partners but no published removal outcomes and no Bangla or Bangladesh legal routing | [19] |
| G6 | **Fear of reputational harm and retaliation suppresses reporting.** | A field experiment found this; survivors need a way to preserve proof *without* committing to a report | [25] |
| G7 | **Lawful storage is unsolved.** | PCA s.4 prohibits storing pornography; many "evidence lockers" ignore that | [4] |
| G8 | **Wrong legal route risks harm.** | The Legal Aid (Amendment) Ordinance 2025 makes pre-case mediation mandatory for nine laws; cyber and pornography offences are not among them | [7] |
| G9 | **Shared and monitored phones.** | An app that announces itself can endanger the user | ASSUMPTION from practice; to validate in co-design |
| G10 | **Men, boys and gender-diverse people are invisible.** | Sextortion mainly targets boys and young men internationally; gender-diverse people face targeted abuse; most tools assume a female user | [33][35] |
| G11 | **Evidence apps die.** | Joy (2018) vanished; DocuSAFE stopped on 1 Oct 2023; 19 of 41 GBV apps are inaccessible | [27] |
| G12 | **Detectors are unreliable and biased.** | Best open-source AUC 0.58 on real-world media; bias against Asian women in common training data | [22][23] |
| G13 | **Edited copies escape exact matching.** | A copy that is cropped, resized, re-encoded or retouched no longer matches the original's exact hash, and hash-blocking only recognises content already fingerprinted on participating platforms; survivors have no way to find *related* posts | [19][39] |
| G14 | **Exposure of gender identity is itself a threat.** | Gender-diverse and third-gender people face targeted online abuse [35], and a threat to reveal someone's gender identity or sexuality can itself be the lever of control (raised in our selected concept; to validate with partners); most tools ask for, or assume, a gender | [35][43] |

### 3.4 Who DeepTrace serves

| Group | Who | What they need from DeepTrace |
|---|---|---|
| **Primary** | Young women and gender-diverse people; students, content creators and public-facing people who are frequent deepfake targets; any survivor who needs to keep control of their identity | Recognise suspected manipulation, find copies, keep proof and act, without giving a legal name, ID or gender |
| **Secondary** | Support organisations, digital-safety advocates, university safeguarding teams (sexual-harassment complaint committees [10]) and legal-support providers | A structured, redacted, survivor-approved evidence report they can act on without asking the survivor to retell or re-share the material |

DeepTrace is **accessible regardless of gender identity**: it never asks for gender, never infers it, and treats a threat to expose someone's gender identity as an incident type of its own (Sections 7.1 and 6.5).

### 3.5 Why now

Generative AI makes sexual deepfakes from a single public photo. The Grok "undressing" scandal in January 2026 (about 3 million images in days; EU DSA probe; Ofcom and ICO investigations; blocked in Indonesia, Malaysia and the Philippines) turned this into a mainstream regulatory issue [29]. Bangladesh's Cyber Suraksha Act 2026 now names deepfake nudification in its definition of sexual harassment [3]. Global rules are converging on fast removal: the US TAKE IT DOWN Act (48-hour removal, since May 2026), UK DUAA s.138 (creation offence, Feb 2026), EU AI Act Art.50 (from 2 Aug 2026) and Australia's 24-hour eSafety removal [21]. Bangladesh has the law on paper and no survivor-facing workflow to use it.

### 3.6 Our motivation

We are students. Classmates, friends and younger relatives live their social lives on Facebook, Messenger, Instagram and Telegram, and many of us have heard of cases where a photo was edited, shared or held over someone as a threat. The pattern we kept hearing was not "nobody cares", but **"I did not know what to do first, and by the time I knew, it had spread"**. The survey numbers say the same thing at national scale: fewer than half of women know where to report, and one in eight knows the 109 helpline [1].

Three things convinced us to build rather than only write about it:

1. **The law changed and the tools did not.** The Cyber Suraksha Act 2026 now names technology-made sexual imagery and threats to publish as offences [3], but a survivor has no step-by-step way to use those protections.
2. **The technology to help, not just to harm, is now available.** The same generation of AI that makes sexual deepfakes cheap also makes it possible to find edited copies, organise evidence and guide a frightened person, if it is designed around the survivor's safety and control rather than around a verdict.
3. **The harm is gendered, and it is close to home.** Young women carry most of it (16% of women aged 20-24 report TFGBV in their lifetime [1]), boys are targeted for sextortion [33], and gender-diverse people face targeted abuse [35]. A tool built by and for young people in Bangla can reach where formal services do not.

Our motivation is therefore practical: **turn the worst ten minutes of someone's life into a sequence of safe, informed steps, and make the system around them answer back.**

### 3.7 Problem analysis: causes, effects and who carries the cost

**Problem tree.**

```
EFFECTS   Harm persists and spreads · survivors withdraw from study, work or online life · families blame ·
          cases fail for weak evidence · offenders face little consequence · no data to fix the system
             ▲
CORE      A survivor of a sexual deepfake or image-based abuse cannot quickly recognise it, find where it is,
PROBLEM   keep proof, and reach the right help safely and without exposing their identity
             ▲
CAUSES    C1 Low awareness of routes (48.5% / 12%) [1]          C5 Edited copies escape exact matching [19][39]
          C2 Evidence lost or disputed as "fake" [18]           C6 Detectors unreliable and biased [22][23]
          C3 Fragmented, one-by-one platform reporting [28][40] C7 Fear of reputation and retaliation [25]
          C4 Wrong legal routes (e.g. mediation) [7]            C8 Shared phones and identity exposure [35]
```

**Who carries the cost today.**

| Party | Cost of the problem today | What DeepTrace changes |
|---|---|---|
| Survivor | Repeated exposure to the material while searching; repeated retelling; legal costs (BDT 4,104 average when taking legal action [1]); fear of identity exposure | Finds copies for them, keeps proof once, tells the story once, free, pseudonymous |
| Family | Argues about "is it real?" instead of protecting | Family card grounded in the law [3] |
| PCSW and police | Incomplete complaints, missing links and times | Structured, redacted evidence report with source graph |
| Universities and employers | A legal duty without a digital-evidence procedure [10][11] | A ready procedure and an inbox for handed-over cases |
| Platforms | Fragmented, low-quality reports | Complete, platform-specific reports |
| Policymakers | No outcome data on removal or referral [19] | Anonymised outcome dataset |

**Why existing responses do not solve it.** Each existing tool addresses one cause: hashing addresses C5 for known images on partner platforms [19]; helplines address C1 by voice [12]; detectors address C6 badly [23]; platform reporting addresses C3 one item at a time [40]. No single service addresses the causes **together, in Bangla, for a survivor who must stay anonymous**. That combined gap is the problem DeepTrace is designed for (Section 4.3).

---

## 4. Literature review and how DeepTrace differs

### 4.1 What exists

| Tool, service or study | What it does | What it does well | What it does not do for a Bangladeshi survivor |
|---|---|---|---|
| **Police Cyber Support for Women (PCSW)**, Bangladesh Police [12][13] | Women-officer unit: legal and technical help, counselling, referral. 01320000888; cybersupport.women@police.gov.bd | Official, confidential, national | Survivors arrive without structured evidence; no outcome feedback to the survivor |
| **Helplines 999, 109, 1098; legal aid 16699 (NLASO); Bangladesh Bank 16236** [12] | Emergency, women and children, child, legal aid, financial fraud | Free, 24 hours | Low awareness (12% know 109) [1]; voice-based, so women under-use it (see Amader Kotha callers below) |
| **StopNCII.org** [19] | Hashes intimate images on the user's device; 13+ platforms block matches; 70+ NGO partners; 1M+ hashes | Image never leaves the device; strong privacy model | Hashing only; not Bangla; no Bangladesh legal routing; no evidence pack; **no published removal outcomes** (CDT has called for them) |
| **Take It Down (NCMEC)** [19] | Same approach for images taken under 18 | Covers minors | Unknown locally; no local routing |
| **Unmochon** (Sultana et al., CHI 2021) [18] | Collects evidence of harassment from Facebook Messenger; built from a survey of 91 women and interviews with 43 victims | Proved authenticity of evidence is a core need in Bangladesh | Research prototype; Messenger text only; no deepfake or referral features |
| **Enterprise detectors** (Sensity, Hive, Reality Defender) [24] | Score media for manipulation | Advanced models | Enterprise APIs; not survivor-facing; open-source detectors lose 45% (image) to 50% (video) AUC on real-world media, with best open-source AUC 0.58; commercial models still below human forensic analysts [23] |
| **Loti AI** [24] | Likeness-protection and takedown; $16.2M Series A (Apr 2025); free consumer tier | Shows global investor demand | Not Bangladesh-specific; no legal routing |
| **Pakistan DRF helpline** [20] | 3,012 cases in 2025 | Proven regional referral model | Phone and manual; shows demand DeepTrace can digitise |
| **eSafety (Australia)** [21] | 24-hour removal scheme | Strong statutory power | Not available in Bangladesh |
| **Bangladeshi safety tech** (Dark Kak, Sakhi, Joy, HELP app, Green Delta Nibedita) [27][31] | Physical-safety alerts, SRHR information, insurer-bundled safety | Local, Bangla, low barrier | None handles image-based abuse, evidence or referral; Joy is gone |
| **Amader Kotha** (RMG helpline, Phulki, since 2014) [25] | 233k+ calls from 1,000+ factories; brand-subscription funded | Working local "institutions pay, workers use free" precedent | About 60% of callers are men although 53-60% of the workforce are women, so a voice channel under-serves women |
| **Thorn / Safer** [31] | Child-safety tools funded by earned revenue plus philanthropy | Dual-funding precedent | Child-exploitation focus |
| **Paid takedown services** (Loti AI; Ceartas) [24][41] | Find copies and file removals for clients; Ceartas says Telegram removals are in its higher tiers only (self-reported) | Detection is joined to action | Paid, built for public figures and creators; no Bangla, no Bangladeshi legal routing, no court-oriented evidence |
| **Telegram's own reporting** [40] | In-app reporting of messages, channels and bots, extended to private chats in 2024; Telegram's terms forbid non-consensual intimate images | Free, built in | Report by report; the survivor gets no record, no map of where the content spread and no follow-up; Telegram is not among the StopNCII partners we found [19] |

### 4.2 What the research says, and what we did with it

| Finding | Design consequence |
|---|---|
| Open-source detectors reach 45-50% lower AUC on real-world media than on benchmarks; best 0.58; below human analysts [23] | Detection is a signal. Court use goes through expert review (PCA s.7, CSA s.44, Evidence s.45A) [3][4][5] |
| FaceForensics++ is mostly Caucasian; detectors are biased against Asian women; adding under 1% Bangladeshi images halved the false-positive rate [22] | Never say "real" or "fake". Calibrate locally with consented or synthetic data [R] |
| Documentation tools are not trauma-informed (CHI 2026 SherLoc) [27] | Co-design with survivors and Chayn-style principles [30] |
| 19 of 41 GBV apps are gone; many had weak security [27] | Sustainability-first design; independent security audit before any pilot |
| Reporting platforms are "opaque, inconsistent, burdensome" (Harvard 2026 NCII whitepaper) [29] | Step-by-step reporting copy and tracked outcomes |
| Fear of reputational harm and retaliation suppresses reporting [25] | "Seal now, decide later" (Section 6.3) |
| UNFPA 2023 guidance on safe and ethical technology for GBV; Chayn's trauma-informed principles (safety, agency, equity, privacy, accountability, plurality, power-sharing, hope) [30] | These eight principles are our acceptance criteria (Section 8.1) |
| Meta has begun sharing NCII hashes; Google Search uses StopNCII hashes; C2PA Content Credentials are native on Pixel 10; SynthID verification is in Gemini, Search and Chrome [29] | Integrate with, rather than rebuild, hashing and provenance ecosystems |
| Deepfake bots and channels reappear after takedown, and copies are re-uploaded rather than forwarded [39] | Pair perceptual hashing (robust to resizing and re-encoding) with **image embeddings** (more robust to crops and edits), so related copies are found, not just identical ones |
| Detectors are near chance on real-world media [23] | The classifier is one layer among several, shown with its uncertainty band and reasons; a "cannot assess" result is a normal outcome, never an error |

### 4.3 What DeepTrace adds

No tool we found combines all of the following for a Bangladeshi survivor:

1. **Image-free evidence** designed around PCA s.4 [4].
2. **Hashes plus context** (URL, account, timestamp, caption) designed to support an Evidence Act s.65B(4) certificate signed by a responsible official, not by the app [5].
3. **Correct routing** across Bangladeshi institutions, including a rule that sexual-image abuse never goes into mediation [7].
4. **Escalation with outcome tracking**, ending in the s.40 tribunal complaint [3].
5. **An uncertainty-aware AI manipulation assessment that never says "real" or "fake"**, fused with file signals and shown with its reasons.
6. **Bangla, gender-neutral, shared-phone-safe design**.
7. **Institution-side workbench and anonymised outcome data** that become policy evidence.
8. **A distribution map, not just a match**: from one public link, DeepTrace builds an evidence-labelled map of where the same content was observed, including on Telegram public channels, the platform where Bangladeshi rings operate [36] and which StopNCII does not cover [19] (Section 6.8).
9. **Help before publication and after the case seems closed**: a threat-response path with account security (Module B), a private per-case account registry with honest status labels (Module A), and survivor-controlled, off-by-default monitoring (Module C).
10. **AI-assisted discovery inside an authorised collection**: perceptual hashes plus image embeddings find resized, cropped and edited copies, and a **source graph** shows potential matches, public URLs, handles, timestamps and similarity relationships, with the earliest observed upload labelled as such and never as the creator.
11. **An AI-guided response assistant grounded in verified procedures**: it retrieves vetted steps (preserve evidence, find the platform's reporting route, choose the reporting category, reach confidential digital-safety or legal support) and opens the emergency window on danger keywords; it never invents legal advice or promises a takedown.

### 4.4 Why DeepTrace is different, and why it is a stronger answer than the usual approaches

Hackathon answers to image-based abuse tend to fall into a few familiar types. We respect all of them; each solves part of the problem. The table shows why we chose a combined design, judged on the four criteria the organisers use: **problem relevance, innovation, feasibility and team capacity** [2].

| Usual approach | What it does well | Where it stops | What DeepTrace does instead |
|---|---|---|---|
| **"Deepfake detector" app** | Answers "is it fake?" | Detectors are near chance on real-world media [23]; a verdict can harm (false reassurance) and does not help the survivor act | An uncertainty-aware indicator **plus** discovery, evidence, routing and follow-up; the product works even when the AI says "cannot assess" |
| **Reporting form or chatbot** | Collects a complaint | No evidence integrity, no discovery of copies; generative chatbots can invent legal advice | Sealed, hashed evidence; Find copies and source graph; retrieval-only assistant with sources and an emergency window |
| **Evidence locker that stores images** | Keeps proof | Storing pornography is itself prohibited (PCA s.4) [4]; a breach would be catastrophic | Image-free sealing; AI analysis in memory with consent; zero-image-bytes test |
| **Awareness campaign or helpline directory** | Raises awareness | Passive; no follow-up; the survivor still acts alone [1] | Proactive referral: warm hand-over, check-ins, escalation ladder (Section 10) |
| **Crawler that searches the web for a face** | Finds content | Face search and scraping create surveillance and legal risk [42]; can be turned against survivors | Image-to-image matching only in an authorised collection; no face search; no person identification |

**What makes DeepTrace different, in seven points.**

1. **Detection, discovery and response in one survivor-controlled flow**: the six selected steps, from a suspicious file or URL to a redacted, survivor-approved report (Section 6.0).
2. **It finds edited copies**, not only identical ones, and shows how they spread, without claiming who made them.
3. **It is designed around Bangladeshi law from primary text**: PCA s.4 shapes the storage design, CSA s.25 and s.40 shape the routing, Evidence Act s.65B(4) shapes the pack [3][4][5].
4. **It is honest AI**: indicators, bands and reasons; never "fake", "real" or "abusive"; every limit stated (Sections 15 and 25).
5. **It acts before publication** (threat path) and **after the case seems closed** (monitoring), not only at the moment of upload.
6. **It is safe on a shared phone and for gender-diverse survivors**: neutral "Notes" disguise, quick exit, no gender question, identity-exposure threats handled.
7. **It has a sustainability model** that has worked locally (institutions pay, survivors never do) [25].

**Why it is a stronger entry, against the judging criteria.**

| Criterion | Our evidence |
|---|---|
| **Problem relevance** | Built on the official national survey [1], PCSW and tribunal data [13][14], and Bangladeshi cases including Telegram rings [36][37]; Theme 3 asks for empowerment and response, and every feature ends in an action the survivor controls |
| **Innovation** | The combination: discovery of edited copies plus source graph plus law-aware routing plus image-free evidence plus a retrieval assistant with an emergency window; we found no tool that combines these for a Bangladeshi survivor (Section 4.3) |
| **Feasibility** | A working prototype on fictional data, with automated tests for safety rules (zero image bytes, mediation guard, no cross-case matching, wording); standard, openly licensed components; a clear drop order (Section 20) |
| **Team capacity** | Computer science, gender and SRHR, and law and policy leads, with named gaps and a plan to fill them (Section 21) |
| **No unsupported claims** | Every figure is cited or labelled ESTIMATE or ASSUMPTION; Appendix A lists what we will re-verify; Section 25 lists 22 limitations |

**Positioning in one line:** StopNCII asks "can this image be blocked?", detectors ask "is it fake?" and a helpline asks "how can we help?". DeepTrace asks "does this look manipulated, where else is it, what is the next safe step for *you*, and did it work?". We integrate with StopNCII and refer to PCSW; we do not compete with them.

---

## 5. Objectives

| ID | Objective | Measure | Target | Timeframe | Type |
|---|---|---|---|---|---|
| O1 | A working end-to-end prototype | Journey completed on demo data (safe entry to pack and referral) | 100% of the 6 scripted scenarios complete | 14 Dec 2026 | Delivery |
| O2 | No intimate pixels on any server | Automated test: server stores zero image bytes | 0 image bytes in all test runs | 14 Dec 2026 | Safety, legal |
| O3 | Survivors reach a right-route plan fast | Median time from first screen to action plan on usability test with 5 reviewers | 10 minutes or less (design target) | Dec 2026 prototype test; Q2 2027 pilot | Usability |
| O4 | Legal routing is correct | Routing engine reviewed by a lawyer against the rules table | 100% of rule rows confirmed; 0 mediation routes for image abuse | Q1 2027 | Correctness |
| O5 | Packs are acceptable to receiving bodies | Share of pilot packs accepted without being asked for re-work by PCSW, an NGO or a lawyer | 80% or more (design target, **not a forecast**) | Pilot 2027 | Outcome |
| O6 | Referral works | Share of consented cases with a confirmed first contact from a partner within 72 hours | 70% or more (design target) | Pilot 2027 | Outcome |
| O7 | Survivors feel more in control | Self-rated control (1-5) before vs after, optional | Average rise of 1 point or more (design target) | Pilot 2027 | Outcome |
| O8 | Create public outcome evidence | Anonymised quarterly report of removal times by platform and referral completion rates, with a minimum group size of 10 | First report within 6 months of pilot start | 2027 | Policy |
| O9 | Be financially alive | Share of operating cost covered by institutional licences or contracts | At least 40% by end of year 2 (**ESTIMATE** target) | 2028 | Sustainability |
| O10 | Do no harm | Serious safety incidents attributable to the app | 0; any incident triggers a post-incident review within 7 days | Ongoing | Safety |
| O11 | Help before publication | Threat-path scenarios that end with a sealed threat record, a completed account-security checklist and a preventive plan | 100% of scripted threat scenarios | 14 Dec 2026 | Delivery |
| O12 | No surveillance by default | Automated tests: monitoring and notifications off for a new case; no cross-case account match; turning monitoring off deletes no evidence | All tests pass | 14 Dec 2026 | Safety, privacy |
| O13 | AI that indicates, never decides | Every classifier result shown as one of three states with an uncertainty band and its reasons; zero screens or exports that say "fake", "real" or "abusive" | 100% of AI outputs; automated wording test | 14 Dec 2026 | Responsible AI |
| O14 | Find edited copies, not only identical ones | Share of the planted variants (resized, cropped, re-encoded, retouched) of each fictional source image that "Find copies" returns from the authorised demo collection | All planted variants in the demo set (design target on fictional data; **not an accuracy claim**) | 14 Dec 2026 | Delivery |
| O15 | Danger is never missed by the assistant | Emergency keyword set (Bangla and English) opens the emergency window in tests | 100% of the keyword test list | 14 Dec 2026 | Safety |
| O16 | Nothing leaves without review | Exports that passed through the redaction review and an explicit share step | 100% of exports | 14 Dec 2026 | Privacy |

All targets in the "design target" rows are **goals we will be accountable for**, not predictions or claims of past results.

---

## 6. The solution, seen from the survivor's side

### 6.0 The selected DeepTrace workflow (six steps) and how it fits the full service

This is the workflow the jury shortlisted [43]. Each step is built into the prototype and joins the safety, legal and referral layers designed in v2.0.

| Step | What happens | Where it lives in the app | Tag |
|---|---|---|---|
| **1. Pseudonymous case** | The survivor opens a case with a case code and PIN, and submits a **suspicious URL** or a **file they already possess**. No legal name, ID, gender identity or precise location is asked for, ever | Safe entry and intake (M1-M2); evidence sealing (M3) for files; link intake (M5) for URLs | [P] |
| **2. AI manipulation assessment** | A **pretrained image-manipulation classifier** (PyTorch ViT, with OpenCV preprocessing), tested on public deepfake face datasets (HiDF [44], 140k Real and Fake Faces [45]) and recalibrated on them (Section 15.4), returns an **uncertainty-aware** result: one of three states (*indicators found* / *no indicators found, which does not mean authentic* / *cannot assess*), a confidence **band**, and the reasons, alongside file signals (metadata, recompression, provenance markers). It never labels content definitively fake or abusive | Manipulation assessment (M4) | [P] on fictional images |
| **3. Find related copies** | **Perceptual hashing plus image embeddings** compare the item against a **limited, authorised collection** of public or synthetic test material, finding copies even when they are **resized, cropped, re-encoded or edited**. **Live tracing** then opens the public links the survivor gives (Facebook, Telegram, X, Instagram, TikTok, websites), once each, and checks by fingerprint whether the same picture is there; with a separate consent, a **Google web search** (Cloud Vision web detection [47]) suggests further public pages that show the picture | Find copies and "Trace it on the internet" (M5, FR-5.8, Section 6.8) | [P] collection simulated; live tracing on the real internet |
| **4. Source graph** | A graph shows potential matches, public URLs, public handles, timestamps (read from each page's own metadata) and similarity relationships (exact, near and edited), with evidence-labelled edges; on Telegram, the **"forwarded from" trail is followed back** post by post. The **earliest observed upload is labelled "earliest observed"**, never "original" or "creator" | Distribution map / source graph (M5) | [P] |
| **5. AI-guided response assistant** | A **retrieval-based** assistant, which understands a question by its **meaning** in Bangla or English (multilingual-e5-small embeddings [46]) and, only if the survivor ticks a separate consent, asks an LLM to choose among the verified answers (it can never write one), uses the incident category, the evidence so far and a **curated knowledge base of verified reporting procedures** to suggest next steps: preserve evidence, find a platform's reporting mechanism, choose the right reporting category, seek confidential digital-safety or legal support. **Emergency keywords** open the emergency window at once. It shows its source for every answer, **invents no legal advice and guarantees no takedown** | Response assistant (M16), joined to the routing engine R1-R17 (M6) | [P] |
| **6. Survivor-controlled export** | The survivor selects evidence, **reviews suggested redactions**, previews and exports a structured report (selected URLs, timestamps, file hashes, incident notes and the source graph). The survivor alone decides whether to submit or share it, and with whom | Evidence pack with redaction review (M7); consented hand-over (M8) | [P] |

**The idea list behind it (A-F), all present.**

| | Capability | In DeepTrace |
|---|---|---|
| **A** | **Detect with AI** | Step 2: classifier band plus file signals, uncertainty-aware (M4, Section 15) |
| **B** | **Find where it is spreading** | Steps 3-4, extended by **exposure intelligence** (Section 6.11): approved-source scans, still-available and came-back tracking, report status per copy; discovery of matching and modified copies in the authorised collection; **live tracing** of the public links the survivor gives on Facebook, Telegram, X, Instagram, TikTok and websites, with Telegram forwards followed back; optional Google web search with its own consent; and a source graph showing where it appeared and in what order (M5, Section 6.8); opt-in monitoring for re-appearance (Module C) |
| **C** | **Help report** | Step 6 report and evidence pack (M7), platform-report text per platform (FR-5.7), legal routing (M6), escalation ladder (M9) |
| **D** | **Prevent distribution** | A prevention screen: StopNCII hashing on the survivor's own device for adults, Take It Down for images taken under 18, and platform-side blocking explained (M17) [19] |
| **E** | **Connect to support** | Emergency window, helplines, warm hand-over to PCSW, legal aid, counselling and NGOs (M8, Section 10) |
| **F** | **Protect identities** | Pseudonymous case, no gender question, identity-exposure threats handled as their own incident type, redaction before export, quick exit and shared-phone safety (Sections 7-8) |

**Architecture of the selected concept, as built.** A React case dashboard with evidence review and the source graph; a FastAPI backend; an AI and media-processing layer (pretrained PyTorch manipulation classifier recalibrated on public deepfake datasets, OpenCV preprocessing, perceptual hashing, image embeddings); a live tracing service that opens one public link at a time and compares fingerprints in memory; a retrieval-based assistant over a curated knowledge base with multilingual meaning-based ranking and an optional, consented LLM re-ranker; encrypted local storage with restricted access and a configurable deletion policy; and a structured, redacted export released only with the survivor's approval. Section 14 gives the detail, including how analysis runs **in memory, with consent, and never stores pixels**.

### 6.1 Design promises (what the survivor can rely on)

1. **You do not need to tell your story.** You can tap options. Free text is optional.
2. **Your intimate images are never stored by us.** They stay on your phone. We keep fingerprints and details such as the link, account name, date and caption. If you choose an AI check, the picture is analysed in memory, with your consent, and discarded at once (Section 14, AD-1).
3. **You decide each step.** Nothing is sent to anyone without your tap on a clear screen that says who receives what.
4. **You can leave in one tap.** A quick-exit button is on every screen and takes you to a neutral page.
5. **You can say "not yet".** You can seal evidence now and decide about reporting later (Section 6.3).
6. **We never say "this is your fault", and we never say "this is real".**
7. **You can delete everything, any time**, with one confirmation.
8. **AI gives you indicators, not judgements.** A score never decides whether you consented, who made the image, who is responsible or whether it would stand in court. You and the people you choose review every AI output.
9. **If you are in danger, help is one tap away.** The emergency window shows only the numbers that matter right now.

### 6.2 The first ten minutes (screen flow) [P]

```
S0 Neutral landing (tab title "Notes", no logo flash)
 └─ S1 "You are safe here." Language: বাংলা | English. Quick-exit. Emergency window: "In danger now? Call 999." → 999 · 109 · PCSW
     └─ S2 Age gentle-check: "Are you under 18?" → YES: Child path (Section 8.4), nothing stored
         └─ S3 "What is happening?" (tap one or more, no typing needed)
              · my photo/video is online · someone made a fake picture of me
              · someone is threatening to share · someone wants money
              · someone threatens to expose my gender identity or sexuality
              · I am helping someone else
              └─ S4 Choose what you want first: remove it · keep proof · talk to someone · report to police · not sure
                   └─ S5 Seal evidence: a file you already have (blurred on device → SHA-256 + pHash) or a suspicious URL
                        + add link, account, time seen, caption (optional)
                        └─ S6 AI assessment, with consent ("An indicator, not a verdict": three states + band + reasons)
                             └─ S6b Find copies → source graph (exact / near / edited copies; earliest observed)
                                  └─ S7 Your plan + response assistant: 3-5 steps, ordered, each with "do it for me" or "I'll do it"
                                       └─ S8 Select evidence → review suggested redactions → preview → export pack and, if you choose, a warm hand-over
                                            └─ S9 Check-in schedule (24h, 72h, 7d, 14d), through the channel you picked, or none
```

**Why this order.** We ask about danger first because immediate safety outranks evidence. We ask for the survivor's *wish* (S4) before showing options because the Amader Kotha and G²LM|LIC findings [25] show that survivors decide on risk, reputation and retaliation, and many want removal before court. We never ask for a legal name, ID, gender identity or precise location. The only personal detail we ever ask for is an optional contact method for a hand-over, at S8.

### 6.3 "Seal now, decide later" [P for the sealing; R for escrow with a partner]

Fear of reputational harm and retaliation suppresses reporting [25]. A survivor who is not ready to report would otherwise do nothing, and the proof disappears. DeepTrace lets them:

1. Capture a screenshot or file; the app computes SHA-256 and a perceptual hash (pHash) on the phone, with the date and time from the device.
2. Optionally send **only the hash and a timestamped receipt request** to DeepTrace's server. The server returns a receipt with its own clock time. This gives an independent time record for the hash without the image ever leaving the phone. (A device clock can be wrong or altered; the receipt is the second witness.)
3. Leave. The sealed record stays under the survivor's PIN. They can return in a week, a month or a year, and generate a pack then.

The record also protects against the "it was never there" defence: if the post is deleted, the sealed fingerprints, URL, account and time remain.

**Honest limit.** A hash proves a file matched a fingerprint at a time. It does not prove who made or posted the image. Court weight is decided by the process in Section 9.5, not by the hash alone.

### 6.4 Unique features (what makes this a real-life product, not a demo)

| # | Feature | Why it is meaningful | Tag |
|---|---|---|---|
| U1 | **Image-free evidence** (hash plus context; on-device blur; originals stay on the survivor's phone or go direct to police/PCSW) | PCA s.4 makes storing pornography an offence [4]; it also removes the biggest breach risk | [P] |
| U2 | **Seal now, decide later** (device-side sealing; hash receipt) | Reporting is suppressed by fear of retaliation and reputation [25] | [P] |
| U3 | **Lawful routing engine with a visible rules table** | Prevents wrong routes, including mediation (Section 10.3) [7] | [P] |
| U4 | **Escalation ladder with outcome tracking** (platform, StopNCII, PCSW, s.40(2) tribunal complaint) | Platform reporting fails South Asian victims [28]; StopNCII publishes no outcomes [19] | [P] timeline, [S] partner replies |
| U5 | **Evidence pack designed for an Evidence Act s.65B(4) certificate** (hash, time, chain-of-custody log, s.85B-supporting record, blank certificate page for a responsible official) | The pack supports, not replaces, the certificate [5] | [P] |
| U6 | **"Family card"**: a one-page, Bangla, printable or shareable explanation for parents and relatives: "Whether the picture is real or fake, the person who made or shared it committed an offence. The harm is not the survivor's fault." | Addresses the "is it real?" burden in a family-centred society [3][18] | [P] |
| U7 | **Sextortion first-ten-minutes mode** (do not pay or send more; save the threats; block but do not delete; report within the platform; Bangladesh Bank 16236 if money has moved) | Boys and young men are the main sextortion targets internationally [33]; bKash fraud is already large [16] | [P] content; wording to be reviewed with PCSW |
| U8 | **Shared-phone safety** (neutral landing, quick exit, no push notifications by default, no contact via SMS content, "delete all" PIN) | Many women may use a relative's phone (ASSUMPTION; to validate in co-design) | [P] partial; [R] disguised install |
| U9 | **Helper mode** (a caseworker, NGO officer or trusted adult works with the survivor on one screen) | Digital divide, low literacy, union-level referral | [R] |
| U10 | **Institution workbench** (university committee or factory cell sees only cases the survivor hands over, plus anonymised statistics) | The 2009 High Court guideline and ILO C190 create the buyer [10][11] | [S] mock dashboard |
| U11 | **Provenance awareness** (read C2PA Content Credentials and note SynthID where present) | Provenance is moving into phones and platforms [29] | [R] |
| U12 | **Anonymised outcome data for policy** | Fills the gap StopNCII leaves [19] | [R] |
| U13 | **Threat response before publication** (Module B): threat intake, threat sealing, account-security checklist, personal preventive plan | CSA s.25 covers *threatening* to publish; most help today starts only after the image is out [3] | [P] |
| U14 | **Private account evidence registry** (Module A) with four honest status labels and no cross-case database | Survivors lose track of accounts and links; a public blacklist would invite false accusation | [P] |
| U15 | **Survivor-controlled monitoring** (Module C): off by default, duration chosen by the survivor, every match reviewed by the survivor | Image abuse often resurfaces; the survivor should not have to start from zero | [S] simulated feed; [R] real sources |
| U16 | **Evidence-labelled distribution map for public messaging communities** (Telegram first): link intake, forward-chain and copy edges, first-seen time, platform-ready reports | Hash matching recognises known content on partner platforms; nobody reconstructs the spread for the survivor, and Telegram is outside StopNCII [19][36][38] | [P] on fictional data; [R] real lookups |
| U17 | **AI manipulation assessment** (pretrained PyTorch classifier with OpenCV preprocessing, fused with file signals), uncertainty-aware: three states, a band, reasons, never "fake" | Families and officials ask "is it real?" [18]; detectors are unreliable, so the output must carry its uncertainty [23] | [P] on fictional images |
| U18 | **Find copies across an authorised collection** (perceptual hash plus image embeddings) that catches resized, cropped and edited copies | Exact hashes miss edited copies; copies are re-uploaded after takedown [39] | [P] simulated collection; [R] partner or platform sources |
| U19 | **Source graph** with public URLs, handles, timestamps and similarity relationships, "earliest observed" never "origin" | The survivor sees how it spread, and the report carries the map | [P] |
| U20 | **AI-guided response assistant** (retrieval over a curated, verified knowledge base), with **emergency keyword triggers** | Half of women do not know where to report [1]; platform reporting categories are hard to choose (ASSUMPTION, to test); generated legal advice would be unsafe | [P] |
| U21 | **Emergency window**: one screen with only the police and the right helplines, in about six words | Mentor feedback: in an immediate threat, a survivor needs the number, not a menu | [P] |
| U22 | **Redaction review before export**: the app suggests redactions (phone numbers, addresses, names in free-text notes, the survivor's own profile links, image previews) and the survivor approves each | Selective sharing with preview and redaction is a safeguard the selected concept promised | [P] |
| U23 | **Prevention screen (StopNCII / Take It Down)** | Platform-side blocking before upload, without the image leaving the phone [19] | [P] guidance and links |

**Positioning line.** *DeepTrace: from AI-assisted detection and discovery, early threat response and evidence preservation, to survivor-controlled reporting and follow-up.*

### 6.5 Module B: Threat response and prevention [P]

Many survivors come to us *before* anything is published: an ex-partner threatens to leak photos, or a stranger demands money or more images. The law already treats this as an offence: CSA s.25 covers sending, publishing **or threatening to publish** such data for blackmail or sextortion, and s.2 defines sextortion; PCA s.8(2) covers extorting money or benefits through pornography [3][4]. DeepTrace's threat path turns that into steps a frightened person can take in minutes.

| Step | What the survivor sees | Tag |
|---|---|---|
| B1 Threat intake | Tap-only: "someone threatens to share", "someone wants money", "someone wants more pictures", "someone threatens to reveal my gender identity or sexuality", "I already paid or sent" | [P] |
| B2 Safety check | Immediate danger first (999, 109); if the person threatening lives with the survivor, the plan avoids any step that alerts them | [P] |
| B3 Seal the threat | Screenshot of the threatening messages, the account link, time and platform: hashed on the device into the same chain-of-custody log as image evidence (Module M3). Threat screenshots are text, not intimate images, but the same on-device blur check runs on them in case an image is attached | [P] |
| B4 Account-security checklist | Step-by-step for Facebook, Messenger, WhatsApp, Instagram, Gmail, Telegram and imo: change password, turn on two-factor authentication, sign out unknown sessions, check recovery email and phone, check who can see the friend list | [P] (content to be checked against each platform's current settings before 14 Dec) |
| B5 Personal preventive plan | Rule-based, not AI-generated: do not pay and do not send more; keep the chat but stop replying; report the account inside the platform; if the survivor has the original images and is an adult, **StopNCII can hash them before anything is shared**, so partner platforms can block uploads [19]; under-18s are shown Take It Down and 1098 | [P] |
| B6 Legal and support routes | CSA s.25 and PCA s.8(2) in plain Bangla; PCSW (01320000888); Bangladesh Bank 16236 if money moved through MFS; NLASO 16699; counselling | [P] |
| B7 Reports and follow-up | Prepared platform-report text and a PCSW pack; reporting status is tracked on the same escalation ladder (Section 10.4) | [P] templates; [S] statuses |

**What we do not promise.** DeepTrace cannot guarantee that a threat stops or that an image is never published. It helps the survivor act early, keep proof and secure their accounts, and it says so on screen.

### 6.6 Module A: Account evidence registry [P]

A private record, **inside one survivor's case only**, of the accounts and links involved: public username, profile link, post or message link, platform, time observed, incident type (threat, sharing a manipulated image, distributing intimate content, demanding money), linked sealed evidence, and reporting status with any platform or authority response.

Every entry carries exactly one of four labels, and the label is printed wherever the entry appears, including in the evidence pack:

| Label | Meaning | Who sets it |
|---|---|---|
| **Observed** | An account publicly seen in connection with a post, message or incident | Survivor, from what they saw |
| **Survivor-reported** | An account the survivor identifies as involved | Survivor |
| **Reported** | A report has been submitted to a platform or authority (with date and reference) | Survivor, or caseworker with consent |
| **Officially verified** | A finding confirmed by a competent authority, where such confirmation exists | Only from an authority's written response |

**Design rules.** No public blacklist; no "dangerous" or "perpetrator" labels; no identity investigation, face search or account unmasking; **no cross-case account database** (an account named in one case is never matched against other survivors' cases, by design and by test). The survivor decides which entries go into any pack or hand-over. Only publicly visible information is recorded. This protects survivors from the misuse risks in Section 22 and protects the people named from false accusation; the false-case provision in PCA s.13 applies to anyone who files a false case [4].

### 6.7 Module C: Survivor-controlled monitoring [S in prototype; R for real sources]

Image abuse does not always end when the first post comes down. Module C lets a survivor ask DeepTrace to watch for the same material again, **only if they choose to**.

| Mode | What happens | Default |
|---|---|---|
| **Manual** | The survivor opens DeepTrace when they want and adds any new URL, account or screenshot to the existing case | **Default** |
| **Opt-in monitoring** | For a survivor-chosen period (for example 30 days, renewable), DeepTrace checks *authorised* sources and notifies the survivor of a **potential** match | Off |
| **Evidence-only** | Evidence is kept sealed; no monitoring, no notifications | Available at any time |

**What "authorised sources" means, honestly.** Monitoring is not just storing a hash. DeepTrace needs a lawful, technical way to see new content, and it cannot see private groups, closed chats or every Telegram channel or website. The sources, in order of maturity:

1. **Link watch** [P]: re-checking the URLs already in the survivor's case to record whether each post is still live or has been removed (status only; no content is downloaded). This also measures time-to-removal for outcome tracking.
2. **Partner hash matching** [R]: services where the *platform* does the matching against a hash the survivor created, as StopNCII already does with its partner platforms [19]. DeepTrace never receives the content.
3. **Public-channel checks** [R]: public sources such as public Telegram channels, case-anchored (only this case's fingerprints, only channels linked to the case), only after counsel review and within the platform's terms, which prohibit scraping and bulk indexing [42]; preferably under an arrangement with the platform or a partner with legal authority. Any content fetched would be fingerprinted in memory and discarded immediately, never stored (PCA s.4) [4].

In the full product these sources are entries in the **source-policy registry** of exposure intelligence (Section 6.11), and a monitoring check is a scan of the case's approved sources. In the prototype, opt-in monitoring is **simulated**: a fictional feed of public posts (non-explicit placeholders) is matched by pHash against the sealed record to show the flow.

**When a potential match is found.** (1) A content-free notification, if notifications are on ("You have an update in Notes"), with nothing on the lock screen. (2) The survivor reviews it: URL, account or channel, time observed, similarity band. A potential match is never treated as proof that the content is identical or that an account is responsible. (3) Only with the survivor's approval: the new item is sealed, added to the distribution timeline and the account registry (labelled "Observed"), and the evidence pack is regenerated. (4) Response options: platform-report text, updated pack, legal information, referral, tracking. DeepTrace never accuses an account, publishes a warning or files a complaint on its own.

**Survivor controls.** On or off; which sources; how long; notification channel or none; pause, resume or stop at any time. **Turning monitoring off never deletes sealed evidence**: monitoring and evidence retention are separate settings.

| Capability | Default |
|---|---|
| Evidence preservation | Survivor-initiated |
| Local encrypted evidence store | Only when the survivor seals |
| Background monitoring | **Off** |
| Notifications | **Off** |
| Adding a match to the case | Requires survivor review and approval |
| Platform and legal reporting | Survivor-controlled |
| Monitoring duration | Survivor-selected |
| Deleting sealed evidence | Survivor-controlled |

**Our promise.** *DeepTrace is survivor-controlled, not a surveillance system. Even if the abuse resurfaces months later, the survivor returns to their sealed evidence and acts without starting from zero.*

### 6.8 Tracing the spread: Telegram, Facebook and the open web [P: live public links; fictional collection]

**Why Telegram.** The Bangladeshi rings in recent reporting sell and trade images through Telegram channels [36][37]. Internationally, researchers describe Telegram groups as infrastructure for intimate-image abuse [38] and nudify bots there have millions of users [39]. Telegram forbids this content and removes posts, but channels reappear [39][40], and Telegram is not among the StopNCII partners we found [19]. A survivor or caseworker today can report one message at a time and keeps no record of the spread.

**What existing tools do and do not do.** Hash matching (StopNCII) recognises *known* content when it is uploaded to *participating* platforms [19]. Paid takedown services join discovery to removal for clients who can pay [41]. What nobody gives a Bangladeshi survivor is the **observed spread**: where the content appeared, in what order, who forwarded it from where, and which of those places have already been reported.

**The workflow.**

1. **Link intake.** The survivor, or a caseworker they authorise in writing (CSA s.40 [3]), submits the **public** links where they saw the picture: a Telegram post (`t.me/<channel>/<post>`), a Facebook post or page, an X, Instagram or TikTok post, or any website. Private groups are never a requirement and never a target.
2. **Live check, without storing pixels.** For each link, DeepTrace's server opens the **public page once** (https only, public internet addresses only, no cookies, no login, size and time limits), reads the page's own metadata (its pictures, title and publication time; for Telegram, the public post preview with its time and **"forwarded from"** attribution), fingerprints each picture **in memory**, compares it with the case's fingerprint and discards it. The answer is words, never proof: *likely the same image*, *possibly an edited copy*, *not found on this page*, *no picture could be read (login or private)*, or *could not open*. No pixels are written anywhere and none are sent back to the phone (PCA s.4 [4]). Anything that may involve a child stops automatically and goes to the child path (R2): tracing is switched off and DeepTrace never processes suspected child sexual abuse material.
3. **Follow the trail, within limits.** DeepTrace looks **only for this case's fingerprints**, and only in (a) links the survivor or caseworker adds and links already on the case's graph, (b) the posts named in **"forwarded from"** attributions on posts where the picture was found (followed back up to five steps, at most 30 links a run), (c) the **limited, authorised collection** used by "Find copies" (fictional in the prototype), (d) **only with a separate, unticked consent**, the public pages that Google Cloud Vision web detection reports for the picture [47] (the picture is sent to Google for that one search; visually *similar* people are never requested, only copies of the picture), and (e) later, sources under an agreement or legal authority (Section 6.7). It builds **no index** of any platform and never crawls.
   - **Facebook and Instagram.** Public posts and pages usually expose their picture through page metadata, which is what DeepTrace reads. Anything behind a login, in a private group or in Messenger is invisible to it, and DeepTrace says so instead of guessing. Reporting stays with the platform's own forms, prepared by DeepTrace (FR-5.7).
   - **The open web.** Google web detection finds public pages that show the picture, including copies on websites and forums; each suggested page is then opened and checked by fingerprint like any other link before it can join the graph.
4. **Distribution map.** Nodes are posts and channels; every edge carries an evidence label:
   - **Observed forward**: the platform itself shows "forwarded from" (strongest).
   - **Matching copy**: the same fingerprint (SHA-256) or a near match (pHash within the calibrated threshold), shown as "likely the same image", never as proof.
   - **Edited copy**: an embedding-similarity match inside the authorised collection (for example a crop or a retouch), shown as "possibly an edited copy", never as proof.
   - **Survivor-reported link**: added by the survivor or caseworker, not yet matched.
   The map shows first-seen time, so the earliest *observed* post stands out. It never claims to identify who created the image.
5. **Reports, platform by platform.** One click prepares the Telegram report text (message, channel or bot), plus the platform-report variant of the evidence pack and the PCSW pack, with every link and its status in the account registry (Module A). Statuses move along the escalation ladder (Section 10.4).

**Honest limits, stated on screen.** Telegram's API and content-licensing terms prohibit scraping, indexing and aggregating its data except as needed to run a legitimate client or bot, and its API terms restrict using Telegram data in machine-learning models [42]. DeepTrace therefore does **no crawling and no bulk collection**: it opens only the single public post preview of a link the survivor gave (or a post that link names as its source), uses only fingerprint arithmetic (no embeddings or other ML) on anything read from Telegram (enforced in code and tested), and keeps embeddings to the survivor's own files, the authorised collection and non-Telegram pages. A deployment beyond the pilot needs counsel review and, ideally, an arrangement with Telegram or a partner with legal authority such as PCSW. "Forwarded from" can be hidden by senders, and copies re-uploaded rather than forwarded show up only through fingerprint matches. In the demo, the fictional collection and fictional channels show the full flow with non-explicit placeholder images; live tracing works on real public links (demonstrated on non-sensitive public pages only).

### 6.9 The updated overall workflow

1. **Incident**: a threat or blackmail, sextortion, creation of a manipulated intimate image, or sharing of an intimate image.
2. **Safety check and intake** (M2): the type of incident decides the pathway.
3. **Threat response** (Module B): seal threats, secure accounts, preventive plan, legal and support routes.
4. **Image-abuse response** (M3-M5): seal a file or submit a URL, run the **AI manipulation assessment** (with consent), **find copies** with hashing and embeddings in the authorised collection, and build the **source graph** from matches and public links, including Telegram (Section 6.8).
4a. **Response assistant** (M16): grounded next steps from the verified knowledge base; the emergency window on danger keywords; prevention through StopNCII or Take It Down (M17).
4b. **Exposure intelligence** (M18, Section 6.11): scan the approved sources for this case's fingerprints, review each candidate, see the exposure map and timeline, re-check whether copies are still available, and track report status per copy.
5. **Account evidence registry** (Module A): accounts and links in the private case, with status labels.
6. **Legal and platform guidance** (M6-M7): select evidence, **review suggested redactions**, export the evidence pack with the source graph, platform-report text, referral.
7. **Survivor-controlled reporting and escalation tracking** (M8-M9), with **optional monitoring** (Module C) afterwards.

### 6.10 How a survivor actually uses DeepTrace, and what they gain

**Getting there.** A survivor does not need to find us by searching. They get a link or QR code from someone they already trust: a counsellor, a teacher, a campus complaint committee, a factory welfare officer, an NGO caseworker, PCSW or a friend (Section 17.2). It opens in any phone browser. There is **nothing to install, no name to give and nothing to pay**. They can stop at any screen and come back later with their case code and PIN.

**Four people, four journeys** (the fictional composites from Section 3.1):

| Survivor | What they do in DeepTrace (about 10 minutes) | What they leave with | What is different from today |
|---|---|---|---|
| **Mitu, 21**, a fake sexual image on a Facebook page, shared by classmates | Taps "someone made a fake picture of me" → seals the page link and screenshots (blurred on her phone) → the AI assessment says "indicators of editing found, moderate band: an indicator, not a verdict" → **Find copies** surfaces two cropped copies in group posts → the source graph marks the page as earliest observed → chooses "remove it" and "tell my family" | Sealed proof with a time record; a family card that says "real or fake, it is an offence and not your fault"; prepared Facebook reports; a PCSW pack; a check-in after 24 hours | Today she would screenshot randomly, argue with her family about whether it is real, and not know whom to call. Now proof is preserved before the page is deleted, and the family conversation starts from the law, not from blame |
| **Rakib, 17**, a stranger demands bKash money after tricking him into sending a photo | Answers "under 18" → the child path: nothing stored → "do not pay, do not send more, keep the chat" → Take It Down for the photo → 1098, PCSW, and Bangladesh Bank 16236 if money has moved | A clear script for the next hour, the right helplines, and reassurance that boys are targeted too | Today he might pay and keep paying, alone. Now he has a safe next step within minutes and nothing about him is stored |
| **Shathi, 29**, a former partner threatens to leak real photos; she uses her husband's phone | Neutral "Notes" screen → threat path → seals the threats → account-security checklist (new password, two-factor authentication, sign out unknown sessions) → StopNCII hash on her own phone so partner platforms can block the photos before they are posted → quick exit | Her accounts locked down, proof of the threats, the photos pre-emptively blocked on partner platforms, and a plan that does not alert her household | Today she would wait in fear until the photos appear. Now she acts **before** publication, and the CSA s.25 threat offence is documented [3] |
| **Joya, 26**, a hijra rights activist whose edited photos are posted on Telegram with her address | Pastes the public Telegram link → the source graph shows four channels that forwarded or copied it → the registry lists them as "Observed" → the assistant gives Telegram's reporting route and category → the redaction review removes her address from the report → Telegram reports and a lawyer-ready summary → s.40 route if the thana refuses. She is never asked her gender | A map of where the posts are, prepared reports for every channel, a safety plan for the exposed address, and a legal route that does not depend on one officer | Today she would report one message at a time, with no record, and might avoid the police entirely. Now she has a complete, organised case that a lawyer or NGO can act on |

**What the survivor gains at each step.**

| Step | What they get | Why it matters |
|---|---|---|
| Safe entry | Privacy on a shared phone; quick exit | Fear of being seen is a reason people do not seek help [25] |
| Seal now | Proof that survives deletion of the post, with a time record | Evidence disappears quickly; the pack supports a s.65B(4) certificate [5] |
| Plain-Bangla legal card | Knows the offence, the route and the time limits | Only 48.5% of women know where to report [1] |
| AI assessment | An indicator with its reasons, not a verdict to argue about | Families and officials ask "is it real?" [18]; detectors are unreliable [23] |
| Find copies and source graph | Sees where it spread, including edited copies, and what has been reported | No more one-message-at-a-time reporting with no record |
| Response assistant and emergency window | The right reporting route and category; the numbers at once if in danger | Half of women do not know where to report [1] |
| Redaction review and export | Shares only what they chose, with personal details removed | Selective sharing protects identity |
| Plan and warm hand-over | The right office, the first time, with the pack attached | Tells the story **once**; no repeated retelling |
| Check-ins and escalation | Someone follows up; a next step if a platform or the thana does not act | Platform reports often fail [28]; the s.40 route exists if police refuse [3] |
| Monitoring (only if chosen) | Does not start from zero if it resurfaces | Image abuse often reappears |

**What the survivor never has to do:** pay (survivors in Bangladesh spend BDT 4,104 on average when they take legal action [1]; DeepTrace itself is free); give their real name, ID or gender; let anyone store an intimate image; install an app; understand the law alone; or go to every office in turn.

**How we will know they actually benefited.** Objectives O3 (time to a plan), O5 (packs accepted without rework), O6 (partner contact within 72 hours) and O7 (self-rated control before and after) measure this directly (Section 5), and Section 19.2 sets the baselines. We report these as pilot results, never as claims, until they are measured.

### 6.11 Exposure intelligence: where it was seen, whether it is still up, whether it came back [P on fictional and simulated sources; R for live platform sources]

Find copies (Section 6.0) and live tracing (Section 6.8) answer *"is this picture somewhere else?"* at one moment. A survivor and a caseworker also need to know **where it was seen over time, whether each copy is still available, whether it came back after a takedown, and how far each report has got**. Exposure intelligence ("Where it was seen" in the app) is the end-state service that holds those answers for one case, and nothing else.

**1. Who can open it.** There are no accounts. Opening exposure intelligence creates a **256-bit case key** that stays in the phone's encrypted vault; the server keeps only its SHA-256. Every request carries the key; a wrong key gets "not found", so one case can never be reached from another. The survivor can delete the case at any time, which removes every row.

**2. What leaves the phone.** Only the case's fingerprints (SHA-256, pHash and, outside Telegram, an image embedding) and the URLs found or added. **Never image bytes.** This is a deliberate trade-off against local-only storage (Section 25): re-checking whether a copy is still up needs the URL and fingerprint on the server.

**3. The source-policy registry (default deny).** DeepTrace reads a source only if the registry allows it. Each entry records the source, its kind, the authorisation basis (terms, API agreement, partner agreement, survivor-submitted), who approved it and when it is next reviewed, what it may do (search, re-check, provider lookup), rate limits and whether external providers need separate consent. Every scan decision, allowed or denied, is logged with its reason. A source that starts blocking us or changes its terms is suspended until reviewed. Counsel reviews each entry before it goes live (Appendix A item 38).

| Source | What it can do | Status |
|---|---|---|
| Links the survivor or an authorised caseworker adds | Open the public page once, match by fingerprint, re-check availability | **[P]** |
| Approved public websites (allowlist) | Crawl within the site's robots.txt and terms, match by fingerprint | **[P]** on fixture `.test` sites; **[R]** on live sites after counsel review |
| Meta Graph API, for Pages that authorise DeepTrace | Read post metadata and picture links; no private data | Built, **pending review**; **[R]** activation after Meta app review |
| Meta Content Library, through an approved research or NGO partner | Search public Facebook and Instagram content within the library's rules | **[R]**, only if access is granted (ASSUMPTION) |
| Public Telegram channels, case-anchored | Fingerprint-only checks of channels already linked to the case; **no embeddings or AI on Telegram content** [42] | **[P]** through live tracing; **[R]** in scans after counsel review |
| Google web detection [47] | Suggest public pages that show the picture; each is then opened and checked | **[P]** when a key is configured, with **separate consent** |
| Partner hash matching (StopNCII-style) [19] | The platform matches; DeepTrace never receives content | **[R]** |
| Simulated platforms and a fixture collection | Demonstrate the flow on fictional posts | **[S]**, always badged Simulated |
| Never | Private groups, closed chats, WhatsApp, imo, Viber, login-only pages, face search, identifying account operators | **Rejected by design** |

**4. Scans.** A scan runs the case's fingerprints against the approved sources the survivor picks. It moves through queued, policy check, running and then completed, partially completed, failed or cancelled; the survivor can cancel at any time. Progress is shown **per source** (scanning, matching, saving candidates, done), and every skipped or denied source says **why** ("not approved", "needs separate consent", "pending review"). One failing source never hides the others' results.

**5. Candidates, reviewed by the survivor.** Matches are **candidates**, never findings: pHash within the calibrated distance ("likely the same image") or embedding similarity above the calibrated threshold ("possibly an edited copy"), with the basis shown. The survivor accepts, rejects or marks "not sure". Only accepted copies join the case, the evidence pack and the distribution map (Section 6.8). Exact and near duplicates are grouped into **copy families**.

**6. The exposure map.** The reference picture at the top, one column per container (page, channel, site), copies below, and edges that say how each link is known: same fingerprint, near match, possible edit, observed forward, survivor-reported. Each edge opens its basis. "Earliest observed" marks the first copy we saw, **never who made it**.

**7. Three kinds of time.** For every copy the timeline keeps *when the platform says it was posted* (from page metadata, if any), *when DeepTrace first observed it* and *when it was last checked*. They are never merged, because a court or platform may need each separately.

**8. Still up, removed, came back.** A re-check records **available**, **not found** (a 404 or 410: "removal not independently confirmed"), **access restricted**, or **removal confirmed** (only when the platform itself says so). If a copy reappears after being unavailable, or a new member of the same copy family appears after another was taken down, it is marked **came back** and counted. This gives the survivor and partners a real measure: time from first observed to not found, and how often material returns.

**9. Report status per copy.** Each accepted copy carries its report steps (not reported, reported, acknowledged, action taken, refused), feeding the escalation ladder (M9) and the platform-report text (FR-5.7).

**10. Analytics with denominators.** Overview figures are always "n of d": copies available out of copies checked, sources checked out of sources approved. There is **no "percentage of the internet covered"**, because no one can measure it.

**11. Monitoring.** In the full product the survivor can turn on **scheduled re-checks** of their approved sources for a chosen period, with content-free notifications (Section 6.7) [R]. In the prototype monitoring runs **on demand** only, and the screen says so instead of pretending a schedule exists.

**12. Guards.** Connectors fetch only https, only public addresses, with redirects re-checked and size and time limits (no SSRF). A case marked as involving someone under 18 gets **no image discovery** from any source (the policy denies it with the reason "minor case"); the child pathway and Take It Down handle it, and the child path itself still writes nothing.


---

## 7. Gender justice and inclusivity

DeepTrace is for **any** survivor. This is a legal and an ethical choice: CSA s.25 covers any person, and the penalty rises to up to 5 years or Tk 20 lakh when the victim is a woman or a child under 18 [3]. We therefore build gender-neutral flows and let the legal tier follow the facts.

### 7.1 Inclusion by design

| Dimension | Risk if ignored | What DeepTrace does | Tag |
|---|---|---|---|
| **Gender** (women, men, boys, hijra and other gender-diverse people) | Tools designed for "women only" exclude boys targeted by sextortion and gender-diverse people targeted for who they are [33][35] | Gender not asked by default; neutral language; the lawyer-facing summary lists both the CSA s.25 tier and the PCA s.8(2) offence, which, as we read it, is not framed by the victim's gender (to confirm with our lawyer) [4]; the sextortion mode is tested with male scenarios | [P] |
| **Age** | Children need different protection (Section 8.4) | Under-18 pathway stores nothing and routes to 1098, 109, 999 and PCSW | [P] |
| **Religion and community norms** | Shame and "family honour" pressure can silence survivors, and images may be used to exploit religious or community sensitivity | No religion question; the family card (U6) is worded without religious argument, with a variant a local imam, teacher or counsellor can use if the survivor wishes (to be co-designed) | [P] card; [R] variants |
| **Marital status** | A married woman may be at risk from a partner or in-laws; an unmarried girl may fear family honour; a divorced person may be stigmatised | No marital-status question. Partner-perpetrator risk is covered by the safety plan. Evidence Act s.146 proviso (no cross-examination on a rape victim's character or past sexual behaviour without leave) is explained where relevant, with the exact scope stated [5] | [P] |
| **Family background and class** | Wealth, connections and mobile ownership change who can act | No cost to the survivor; works on a low-end phone; legal-aid route 16699 and union-level referral shown, not only private lawyers | [P] |
| **Education and literacy** | Text-heavy tools exclude people with low literacy | Plain Bangla at a short-sentence level; icons; audio read-aloud of each screen; helper mode | [P] icons; [R] audio and helper mode |
| **Disability** | Visual, hearing, motor and cognitive barriers | Screen-reader labels, high contrast, large targets, no time-limited steps, captions on any video. Tested on WCAG 2.2 AA checks for the prototype's core screens | [P] basics |
| **Geography** | Rural survivors have weaker bandwidth and fewer services | Low-bandwidth PWA (Section 12, NFR-4); 109 and union-level referral; helper mode | [P] bandwidth; [R] helper |
| **Language** | Bangla is mother tongue; dialect and register vary | Standard Bangla with plain vocabulary; English toggle; a glossary of legal terms in everyday words | [P] |
| **Survivors whose abuse is of real, not faked, images** | "It is a deepfake" defences exclude them; "it is real" stigmatises them | Same flows, same protections. The law treats stored, created or AI-edited content alike under CSA s.25 [3] | [P] |
| **Gender identity exposure** (gender-diverse and third-gender people, including hijra) | A threat to reveal someone's gender identity or sexuality can be used alongside, or instead of, sexual imagery; asking for gender in an intake would itself create risk [35] | Gender is never asked or inferred, and AI never infers gender; "threatens to reveal my gender identity or sexuality" is its own incident type in the threat path; redaction review removes identity details from any export; the "support first, no police" path is always available | [P] |
| **Survivors who may themselves be exposed to legal risk** (for example, LGBTQ+ people) | Reporting could expose them to harm; some provisions of the Penal Code may be applied against them (**to verify with our partner lawyer**, Appendix A) | Every referral step is a choice; the "support first, no police" path is always available; the sealing feature works without any report | [P] |

### 7.2 Participation, not just inclusion

- The **gender and SRHR lead** (Member 4) co-owns every screen with the UX lead, and signs off the Bangla wording.
- Before any pilot, we will recruit a **survivor and practitioner advisory group** (ESTIMATE: 8-10 people, with honoraria in the budget) and let them veto features. Sessions follow UNFPA guidance and Chayn's principle of power-sharing [30]. We do not recruit survivors for the hackathon; the prototype is built from published findings [18] and mentor feedback.
- Our own data will be **disaggregated** (age band, gender where volunteered, district band, device type) only at group sizes of 10 or more, so we can see who we fail.

### 7.3 Why DeepTrace's gender impact is significant

Image-based abuse is not gender-neutral in its effects. It is used to **shame women and girls through "honour"**, to **extort boys and young men**, and to **out or humiliate gender-diverse people**. DeepTrace is designed to shift power back to the person targeted, in each of these patterns.

| Group | How the harm is gendered | What DeepTrace changes | Evidence |
|---|---|---|---|
| **Young women and girls** | Most exposed: 16% of women aged 20-24 report lifetime TFGBV; the Bangladeshi deepfake and Telegram cases we cite target women and girls; family "honour" turns the harm into blame | Proof kept without storing images; family card ("real or fake, it is an offence and not your fault"); private routes that do not depend on family permission; women-officer unit PCSW | [1][3][15][12] |
| **Women workers and women on shared phones** | Less phone privacy and lower internet use (50.2% vs 56.6% for men); voice helplines under-used by women | Text-first, disguised "Notes" app, quick exit, no notifications; institutions (factories) pay so workers use it free | [16][25] |
| **Boys and young men** | Main targets of financial sextortion internationally; shame ("this only happens to girls") stops them asking | Gender-neutral flows; sextortion mode tested with male scenarios; same protections | [33] |
| **Hijra, transgender and gender-diverse people** | Targeted abuse; threats to reveal gender identity or sexuality; fear that police contact exposes them further | Never asks or infers gender; identity-exposure threat as its own incident type; redaction before export; "support first, no police" path | [35] |
| **Women in public life** (activists, creators, students) | Deepfakes used to silence them (133 of 166 videos targeting one activist were deepfakes) | Find copies and source graph across many posts; reports ready for each platform | [15] |

**Gender-transformative, not only gender-aware.** DeepTrace does more than avoid harm:
- It **moves the burden of proof off the survivor** ("is it real?" becomes legally secondary [3]).
- It **gives survivors control over evidence and disclosure**, the thing perpetrators of image abuse try to take away.
- It **makes institutions answer**: universities and employers get a procedure, and outcome data shows where the system fails women and gender-diverse people (Section 10.5).
- It **produces disaggregated evidence** (age band, gender where volunteered, at group sizes of 10 or more, Section 7.2) that policymakers do not have today.

**Gender-impact indicators for the pilot** (no targets claimed yet): share of users who are women, men and gender-diverse (volunteered only); self-rated control before and after by group; share of hand-overs accepted by group; identity-exposure cases handled without police involvement where the survivor chose that path.

### 7.4 Language that does no harm

We do not use "victim" in the interface (it is used in this document for legal and market context). The interface says "you", "the person affected" or "survivor". We avoid "revenge porn" (CSA names the offence in law, but we say "sharing private images to hurt someone"), and avoid "leaked nude" in headings.

---

## 8. Survivor safety and support

### 8.1 Safety principles (acceptance tests)

We adopt the eight principles of Chayn and the UNFPA 2023 guidance [30] as a checklist that every release must pass:

| Principle | How DeepTrace meets it | Test |
|---|---|---|
| Safety | Quick exit; neutral landing; no notifications; no real-name account | Tester can leave from any screen in under 2 seconds |
| Agency | Every step optional; plain consent screens; delete-all | No pre-ticked consent boxes |
| Equity | Free for survivors; low-end phone; Bangla first | Runs on an entry-level Android browser |
| Privacy | Hash-first; on-device blur; minimal sensitive data; AI analysis in memory only, with consent; redaction review before export | Zero image bytes stored on any server; every export passed the redaction review |
| Accountability | Outcome log; incident review; public annual transparency note | Every referral has a status |
| Plurality | Any gender, age, religion, family background | Scenario set includes male, minor, gender-diverse and shared-phone cases |
| Power-sharing | Survivor advisory group with veto | Advisory sign-off recorded |
| Hope | Language of recovery; next-step focus; no blame | Reviewed by the gender and SRHR lead |

### 8.2 Technology safety (protecting the survivor from the tool and the tool's environment)

| Threat | Control | Tag |
|---|---|---|
| Abuser has the phone | Neutral tab title and landing; quick-exit button; sealed record locked by a PIN; auto-lock after 2 minutes; "delete all" confirmation; no push notifications | [P] |
| Abuser monitors browsing history | Quick exit navigates to a neutral page and clears in-app state; a visible tip explains private browsing | [P] |
| Abuser sees SMS or calls | Check-in channel is chosen by the survivor, including "none"; messages never contain case details, only "Your appointment is ready" style prompts (wording to be co-designed) | [R] |
| Device loss or seizure | Local database encrypted with a key derived from the PIN; no plaintext intimate content stored in the first place | [P] |
| Server breach | Server holds hashes, embeddings, metadata and the survivor's chosen contact only; no image is ever stored, including after AI analysis; encryption at rest; breach-notification plan; independent security audit before pilot (PDPO, Section 9.6) [8] | [P] design; [R] audit |
| Misuse of the survivor's pack by others | Packs are watermarked with the case code and "for [recipient] only" and generated only for a recipient the survivor names | [P] |
| Survivor's own re-traumatisation by the app | Blurred previews by default; "skip" on any question; content warnings; no auto-play | [P] |
| Perpetrator misuse | See Section 24, Q-A7 | [P] |
| Image exposed during AI analysis | Analysis only after consent, in memory, on the survivor's side or a partner under agreement; nothing written to disk or logs (Section 14, AD-1) | [P] |
| Immediate physical danger | Emergency window one tap away from every screen and opened by danger keywords (Section 8.7) | [P] |

### 8.3 Psychological support

DeepTrace is not a counselling service, and it does not diagnose or screen for mental illness. It does three things.

1. **Offers immediate grounding**: a short, skippable "take a breath" screen (30 seconds), and a sentence that says what happened is not the survivor's fault.
2. **Gives a warm route to a human**: 109 (women and children), the psychosocial services of NGOs and PCSW's counselling [12]; with consent, a caseworker contacts the survivor, so the survivor does not retell the story. **The emergency window is always one tap away** (Section 8.7). If a survivor selects or types words about self-harm, the app opens it (999 and 109 on a full screen) and asks if they want a caseworker call.
3. **Supports the supporter**: a short guide for friends and family on what to say and not to say (linked to the family card).

All clinical or counselling content is written or reviewed by a qualified partner psychosocial professional before it is shown to any real user (Appendix A, item 19). In the prototype, wording is marked "draft for expert review".

### 8.4 Children and adolescents

A child is a person under 18.

| Stage | Behaviour |
|---|---|
| Gentle age check at S2 | "Are you under 18?" Answer is not stored |
| If yes | The app shows a **child path**: a calm explanation; 1098 (child helpline), 109, 999 and PCSW; Take It Down for images made when under 18 [19]; a guardian or trusted-adult prompt. **Nothing is stored** by default (PDPO requires guardian consent for children and bans profiling children [8]; the Children Act 2013 protects child privacy [9]) |
| Caseworker-led | Where a caseworker or guardian is involved, they may open a case on the child's behalf with consent |
| Legal | CSA s.25 gives the higher penalty for child victims [3]; PCA s.8(6) sets up to 10 years and Tk 5 lakh for child pornography [4]. The child's own pictures may count as child sexual abuse material, so the app **never asks a child to upload or describe them** |
| Never | No mediation route; no profiling; no behavioural analytics |

### 8.5 Legal support

- **Plain-language legal information** (Section 9), with an "ask a lawyer" button for NLASO legal aid 16699 and NGO legal partners [12].
- **A lawyer-ready summary**: the facts, the sections, and the evidence list in the order a lawyer or a thana officer expects.
- **Complaint-refusal log**: if a police station refuses to register the complaint, the survivor records date, station and reason, and the app prepares the facts for the **CSA s.40 direct-to-tribunal complaint with an affidavit** [3]. DeepTrace does not file; a lawyer or the survivor does.
- **No pressure to compromise.** Offences under CSA s.25 are compoundable *with the court's consent* (s.46) [3]. DeepTrace never nudges survivors to settle and never mentions settlement unless the survivor asks.

### 8.6 Technological support

- **Takedown help**: step-by-step Bangla guides for reporting on the main platforms; StopNCII hashing for adults who have the original image; Take It Down for images taken when under 18 [19].
- **Account safety checklist**: change passwords, enable two-step login, review linked devices, limit "tag" and "share" settings (content to be reviewed).
- **Proof preservation**: capture profile pages and URLs before reporting, so a takedown does not remove the only copy of the evidence (the survivor's sealed record stays).
- **AI-assisted tools**: the manipulation assessment (an indicator, not a verdict), Find copies with the source graph, and the response assistant for the right platform route and reporting category (Sections 6.0 and 15).

### 8.7 Emergency window and emergency keywords [P]

Mentor feedback was direct [43]: when a survivor faces an **immediate threat or needs help now**, the app should show **only the police and the relevant helplines, in about five or six words**, not a menu.

- **The emergency window.** One screen, reachable from every screen with one tap and opened automatically by the triggers below: **"এখন বিপদে? ৯৯৯ নম্বরে ফোন করুন।" / "In danger now? Call 999."**, then three large call buttons: **999** (police, fire, ambulance), **109** (women and children), **PCSW 01320000888**, plus **1098** when the child path is active [12]. No questions, no text input, nothing stored, and Quick exit stays visible.
- **Emergency keywords in the assistant.** The response assistant checks every message, on the device, against a reviewed list of danger words and phrases in Bangla and English (for example, threats to come to the survivor's home, threats of physical harm, or words about self-harm). On a match it **opens the emergency window before answering anything else**, and then offers the usual next steps. The list is versioned, reviewed by the gender and SRHR lead and our psychosocial reviewer, and tested (Objective O15). A keyword match is a prompt to offer help, never a diagnosis.
- **Fail-safe.** If the assistant cannot answer, or a rule cannot run, it shows the helplines (the same fail-closed principle as Section 12, NFR-10).

---

## 9. Legal framework and institutional coordination

> **Scope note.** DeepTrace gives legal *information*. Sections below are summarised from primary texts on bdlaws.minlaw.gov.bd and from our research brief [3][4][5][6][7]. A partner lawyer reviews all in-app wording (Appendix A).

### 9.1 The legal map for image-based abuse

| Law | Provision | What it says | How DeepTrace uses it |
|---|---|---|---|
| **Cyber Suraksha Act 2026** (Act 81 of 2026, 10 Apr 2026; repealed the Cyber Security Ordinance 2025; deemed in force from 21 May 2025) [3] | **s.2** "sexual harassment" in cyberspace | Includes repeatedly demanding nude images; abuse of power to propose sex; unsolicited sexual images; **turning a person's image into pornographic or sexualised material with technology without permission**; threats after a refused proposal. s.2 also defines "sextortion" | Names deepfake nudification as an offence; supports the family card |
| | **s.25** | Sending, publishing or threatening to publish created, obtained, stored or **AI-generated or AI-edited** data for blackmail, sexual harassment, revenge porn, CSAM or sextortion. Up to 2 years or Tk 10 lakh; **up to 5 years or Tk 20 lakh if the victim is a woman or a child under 18** | Core offence for the routing engine; applies whether the image is real or fake |
| | **s.46** | s.25 is cognisable, bailable and compoundable with the court's consent | Pack explains the practical effect; no settlement nudging |
| | **s.30** | The tribunal can order compensation to the victim | Shown as an option when a case reaches a lawyer |
| | **s.40** | Only the aggrieved person, a person authorised in writing, or law enforcement may file. **If the thana refuses, a complaint with an affidavit can go directly to the Cyber Tribunal** | Complaint-refusal log; authorisation-in-writing template for a helper |
| | **s.32, s.45** | Investigation 90 days (+15, +30); trial disposal within 180 working days (+90) | Timeline shown to the survivor so expectations are realistic; tracked as "deadline watch" |
| | **s.43, s.44, s.39** | Forensic evidence admissible; expert opinion allowed; investigation information confidential | Basis for expert review and for a confidentiality note in the pack |
| | **s.18** | Unauthorised access to a computer, device, system or network: up to 1 year or Tk 10 lakh; to commit an offence, up to 2 years or Tk 20 lakh; with theft, destruction or alteration of data, up to 5 years or Tk 50 lakh. s.46: the first two bailable and compoundable with the court's consent; the third cognisable and non-bailable | Hacked-account situation in Know the law and Law-Mate |
| | **s.19** | Unauthorised copying of data, malware, damage to computers or data, unsolicited phishing or ransomware emails: up to 5 years or Tk 50 lakh; cognisable, non-bailable | Phishing and spyware questions |
| | **s.21, s.22** | Digital forgery (false data or documents made without right): up to 2 years or Tk 20 lakh. Cyber fraud (deceit or ruse to gain a benefit or cause loss): up to 5 years or Tk 50 lakh, non-bailable. The Act has **no standalone impersonation offence** | Impersonation situation, honestly framed |
| | **s.8** | Removal and blocking by the NCSA DG or law enforcement via BTRC; **tribunal approval needed within 3 days or content is restored**. Grounds are cyber security and public order | We keep the **platform route primary** for NCII. State removal is not a survivor tool and carries restoration risk |
| | Tribunals | 8 cyber tribunals, one per division; 5,818 pending (Aug 2024) [14] | Honest expectations on timeline |
| **Pornography Control Act 2012** [4] | **s.4** | Prohibits producing, **storing** (সংরক্ষণ), carrying, supplying or displaying pornography | **Central design constraint**: image-free by default |
| | **s.8(1)** | Producing, or recording someone with or without their knowledge: up to 7 years RI plus Tk 2 lakh | Real-image abuse |
| | **s.8(2)** | Damaging social or personal dignity, extorting money or benefits, or causing mental torture via pornography: **up to 5 years RI plus Tk 2 lakh** | The core NCII and sextortion offence |
| | **s.8(3)** | Supply via internet, website or mobile: up to 5 years plus Tk 2 lakh | Re-posters and sharers |
| | **s.8(6), s.8(7)** | Child pornography: up to 10 years plus Tk 5 lakh; abettors get the same punishment | Child path |
| | **s.10** | All offences cognisable and **non-bailable** | Explained to survivor, with safety planning if the accused is out |
| | **s.5, s.6(3), s.7, s.13** | 30 working days' investigation (+15 SP approval, +30 court approval); BTRC, operator and ISP data admissible; **certified technical expert opinion admissible**; false cases punishable by 2 years | Expert-review route; honesty about false-case provision |
| **Evidence (Amendment) Act 2022** [5] | "document" includes digital records; **s.65A/65B** | Computer output admissible without the original if conditions are met; **certificate by a person in a responsible official position (s.65B(4))** serves as evidence | Pack template and a blank certificate page |
| | **s.85B** | Presumes a secure digital record is unaltered | Chain-of-custody and tamper-evident log in the pack |
| | **s.88A** | Presumption about digital messages, **not** about who sent them | Pack states this limit |
| | **s.45A** | Rules on expert reports | Expert-review step |
| | **s.146 proviso** | No cross-examination on a rape victim's character or past sexual behaviour without leave | Reassurance text in the legal-information page, with its exact scope (rape cases) |
| **Women and Children Repression Prevention Act 2000** [6] | s.10: sexual oppression (2-10 years); indecent gestures (2-7 years). Amended by Ordinance in March 2025, now the **WCRP (Amendment) Act 2026 (Act 85 of 2026)**, which adds s.9B (sex on a false promise of marriage, up to 7 years) | Online coverage is still interpretive | Offered as background to a lawyer only; not the primary route |
| **Penal Code** [6] | s.354 (outraging modesty, 2 years); s.509 (insulting modesty or intruding on privacy, 1 year) | Apply online only through broad interpretation | Fallback citation for lawyers |
| **Penal Code 1860** (official text) [53] | ss.383-384 extortion (up to 3 years, or fine, or both); ss.499-500 defamation (up to 2 years simple imprisonment, or fine, or both); ss.503, 506 criminal intimidation, including threats to reputation (up to 2 years, or fine, or both); s.507 intimidation by an anonymous communication (up to 2 more years) | Threats, extortion and reputation harm by message | Threat, harassment and impersonation situations; Law-Mate |
| **Constitution of Bangladesh** [54] | Art. 43: privacy of home, correspondence and other means of communication, subject to reasonable restrictions by law | A right, not an offence | Private-details situation; Law-Mate |
| **Legal Aid Services (Amendment) Ordinance 2025** [7] | Mandatory pre-case mediation at the Legal Aid Office for **9 laws** (for example WCRPA s.11(গ), dowry-related) | **Does not cover cyber or pornography offences** (2026 status to be verified) | Routing rule R10: sexual-image abuse is never sent to mediation |
| **Personal Data Protection Ordinance 2025** [8] | (whole instrument) | Explicit, withdrawable consent; sensitive data includes health, sexual orientation, religion and geo-location; guardian consent for children and no profiling; regulator is the National Data Governance Authority; cross-border transfer only with equivalent protection; prompt breach notification; penalties up to 7 years or Tk 20 lakh; some sections apply 18 months after gazette | Data-protection design (Section 9.6) |
| **Children Act 2013** [9] | (whole instrument) | Child privacy | Child path |
| **2009 High Court guideline (BNWLA v. Government)** [10] | (whole instrument) | Universities and workplaces must have complaint committees. UGC enforces it: 45 of ~55 public and 97 of ~114 private universities have committees. **UGC-UN Women MoU (27 Aug 2026; EU-funded ESGBV with ASK)** covers BRUR, SUST, KU, DIU and AIUB | Candidate pilot buyers and partners |
| **ILO C190** and Labour law [11] | (whole instrument) | Ratified 20 Nov 2025, the first in South Asia. Labour (Amendment) Ordinance 2025 defines sexual harassment (s.2(52A)); s.332 employer's duty; s.307A fine Tk 20-50k; Labour Rules r.361Ka requires a committee chaired by a woman. A standalone sexual-harassment law exists as a finalised draft, not enacted | RMG pilot rationale |

**Not yet read from primary text (12 December 2026).** The Domestic Violence (Prevention and Protection) Act 2010 (protection orders), the Children Act 2013 provision on publishing a child's identity, the Bangladesh Telecommunication Act 2001 and the Prevention and Suppression of Human Trafficking Act 2012 are relevant but are not in the app until their official text is read.

**What the law does not do.** CSA s.25 is a criminal offence provision. We did not find a statutory notice-and-takedown duty on platforms in the provisions summarised in our brief (to confirm with counsel). This is why DeepTrace's escalation ladder includes platform escalation and StopNCII before law enforcement actions, and why s.8 remains a secondary route [3].

### 9.2 What "AI-generated" means for the survivor

CSA s.2 and s.25 expressly cover AI-generated and AI-edited material and name "turning a person's image into pornographic or sexualised material with technology without permission" as sexual harassment [3]. For the survivor this means: **the question "is it real?" is legally secondary**. DeepTrace's first message to a deepfake survivor and their family is the family card (U6).

### 9.3 Routing by situation (summary of the rules table in Section 10.3)

| Situation | Primary route | Support routes |
|---|---|---|
| Adult, image or fake posted | Platform report and StopNCII; PCSW complaint (CSA s.25; PCA s.8(2)/(3)) | Legal aid 16699; psychosocial |
| Adult, threats and money demand (sextortion) | PCSW / police; Bangladesh Bank 16236 if money has moved; platform report | Legal aid; psychosocial |
| Under 18 | 1098, 109, 999, PCSW; Take It Down | Guardian or caseworker |
| Police refuse to register | s.40 complaint with affidavit to Cyber Tribunal (lawyer) | NLASO 16699 |
| In a university | Committee (2009 guideline) *in addition to*, not instead of, police and platform | Counsellor |
| In a factory | Anti-harassment committee (Labour Rules r.361Ka); *in addition to* police | Amader Kotha |
| Immediate danger | 999 (emergency window, Section 8.7) | 109; PCSW |

### 9.4 Institutional coordination (who does what)

| Institution | Role in a DeepTrace case | How we coordinate | Status |
|---|---|---|---|
| **Police Cyber Support for Women (PCSW)** [12][13] | Receives complaints; counselling; technical support | Pack in the format a PCSW officer expects; warm referral with survivor's consent; request for a named contact | Candidate, no agreement |
| **Police stations / OCC** | Register complaints under CSA/PCA | Complaint-refusal log, then s.40 route | None |
| **Cyber Tribunals** (8) [14] | Try CSA offences; order compensation (s.30) | Information only; lawyer files | None |
| **NLASO legal aid (16699)** [12] | Free legal services | Referral; mediation guard | Candidate |
| **BLAST (Bangladesh Legal Aid and Services Trust)** [55] | Free legal advice helpline 01715-220220 (9 am to 5 pm); legal aid and cases | Information and referral | Candidate |
| **NGOs** (BLAST, Cybercrime Awareness Foundation, Naripokkho, ASK) [12] | Legal, psychosocial and case-management | Case-hand-over channel; licence | Candidate |
| **Platforms** (Meta, TikTok, Google and others) | Remove content | Step-by-step reporting; logged timings | No privileged access; ordinary reporting channels |
| **One-Stop Crisis Centres (OCC)** in government medical college hospitals (Multi-Sectoral Programme on Violence Against Women, MoWCA) [49] | Medical care, police help, legal and psychosocial support in one place; the first opened at Dhaka Medical College Hospital in 2001 and the government plans one in every public medical college | Information and referral only; sites to be confirmed with MoWCA | None |
| **DMP Victim Support Centre** (Women Support and Investigation Division, Tejgaon Thana compound, Dhaka) [50] | Police officers with partner NGOs support women and children; serves people from any district | Information and referral only; phone numbers differ between official pages, so none is shown until checked | None |
| **Government shelters** (MoWCA and Department of Social Services) [51] | Temporary safe stay, up to six months with up to two children under 12; food, medicine and skills training; access is reported to be difficult, so a caseworker or legal aid should arrange it | Information only; locations to be confirmed | None |
| **StopNCII / Take It Down** [19] | Hash-block on partner platforms | Guide the survivor to create hashes on their own device; record the case ID they get | Public service, no agreement needed |
| **Universities and UGC** [10] | Committees under the 2009 guideline; UGC-UN Women MoU | Committee workbench | Candidate pilot |
| **RMG employers, brands, and Amader Kotha / Phulki** [11][25] | Anti-harassment cells; helpline | Factory workbench; referral to the helpline | Candidate pilot |
| **BTRC / NCSA** | Blocking under CSA s.8 | Information only | Not a survivor route |
| **NDGA (National Data Governance Authority)** [8] | Data-protection regulator | DPIA, breach plan | Compliance |

### 9.5 How the evidence pack is meant to be used in court (honest version)

1. **The survivor keeps the original** on their phone, or hands it directly to police or PCSW. DeepTrace holds none.
2. **DeepTrace's pack contains**: hash values (SHA-256, pHash); capture time (device time and server receipt time, if sealed); URL, account, caption; a plain-language chain-of-custody log (who did what, when); the source graph (with "earliest observed", never "origin"); and the AI assessment and manipulation signals, only if the survivor includes them, clearly labelled as indicators. Everything in it has passed the survivor's redaction review.
3. **A responsible official signs the s.65B(4) certificate** about the computer output; this is the partner organisation's official, or PCSW, or a forensic examiner, *not DeepTrace and not an algorithm* [5]. The pack includes a blank certificate page to be completed by that official. (Whether a particular form is required is an Appendix A item.)
4. **Expert opinion** is obtained under PCA s.7 or CSA s.44 and Evidence Act s.45A when authenticity is disputed [3][4][5].
5. **s.85B** presumes a secure digital record is unaltered, and **s.88A** does not presume who sent a message. The pack states both so that nobody over-claims.

### 9.6 Data protection (PDPO 2025) [8]

| Requirement | DeepTrace design |
|---|---|
| Informed, explicit, withdrawable consent | Layered consent screens; each hand-over has its own consent; withdraw button deletes server copies and notifies the recipient (we cannot recall what a recipient already holds, and we say so) |
| Sensitive data (sexual life, health, religion, geo-location) | Not collected by default; no location; optional free text with "do not write names or addresses" prompt |
| Children | Guardian consent; no profiling; child path stores nothing |
| Regulator and cross-border transfer | National Data Governance Authority; hosting in Bangladesh or a jurisdiction with equivalent protection (to be confirmed) |
| Breach notification | Written plan: detect, contain, notify regulator and affected survivors promptly; tabletop exercise before pilot |
| Penalties up to 7 years or Tk 20 lakh | Counsel review; **DPIA** before pilot; some sections apply 18 months after gazette; we comply as if all are in force |
| Retention | Sealed records kept until the survivor deletes them, or for a default of 12 months of inactivity (ESTIMATE; to be set with counsel) with a reminder; the survivor can choose a shorter **deletion policy** at any time |
| AI analysis | Separate, explicit consent per analysis; pixels processed in memory and never stored; only results, hashes and embeddings kept inside the case; no training on survivor material without separate explicit consent |
| Third-party data in the account registry | Only publicly visible usernames and links; used only inside the survivor's case; never pooled across cases; never published; the lawful basis for processing these third-party details under PDPO is on the counsel-review list (Appendix A) |
| Monitoring | Separate, explicit opt-in with a set duration; withdrawable at any time; hashes and URLs only; turning it off stops processing but does not delete evidence unless the survivor asks |

---

## 10. Referral mechanism (proactive)

### 10.1 What "proactive" means here

Most referral lists are *passive*: a page of numbers. DeepTrace's referral is **active at four points**:

1. **Before the survivor asks** (the plan is built from three taps).
2. **At hand-over** (a warm, consented transfer so the story is not retold).
3. **After hand-over** (check-ins at 24 hours, 72 hours, 7 days and 14 days, through the survivor's chosen channel).
4. **When something fails** (the escalation ladder triggers the next step and offers it).

### 10.2 Warm hand-over protocol [S in prototype, R in pilot]

1. The survivor selects a partner and sees a plain summary: **who receives what** (for example, "The pack with fingerprints and links; no images; your name only if you choose").
2. The survivor consents; a one-time, expiring link goes to the partner's secured inbox.
3. The partner acknowledges within a service level agreed in the MoU (ASSUMPTION: 24 hours for first contact in business days; to be negotiated).
4. The survivor sees the acknowledgement in the app, with the caseworker's first name or role only.
5. If there is no acknowledgement within the agreed time, the app offers the next best route and informs the survivor that the first partner has not replied. The survivor decides.

### 10.3 Routing rules (the rules table) [P]

The engine is a plain table so a lawyer can read and sign it. It is **not** machine-learned.

| Rule | If | Then | Why |
|---|---|---|---|
| R1 | Immediate danger or self-harm risk (tapped, or detected by the assistant's emergency keywords) | Open the emergency window: 999, 109, PCSW (1098 for a child); offer a caseworker call | Safety first; mentor feedback (Section 8.7) |
| R2 | Under 18 or unsure | Child path; 1098, 109, 999, PCSW; Take It Down; store nothing | PDPO; Children Act; CSA s.25 [3][8][9] |
| R3 | Adult wants content removed | Platform report guide; StopNCII hash (if the survivor has the original image); log timings | [19][28] |
| R4 | Fake or AI-edited sexual image of the survivor | Family card; platform report; PCSW; CSA s.2/s.25 summary | AI content covered [3] |
| R5 | Money or further images demanded | Sextortion mode; do not pay; save threats; PCSW; Bangladesh Bank 16236 if payment has been made | CSA s.2 "sextortion"; PCA s.8(2) [3][4] |
| R6 | Wants a police complaint | PCSW pack; lawyer-ready summary | [12][13] |
| R7 | Police refuse to register | s.40 route: complaint with affidavit to the Cyber Tribunal; refusal log; NLASO 16699 | [3] |
| R8 | Situation is in a university (and survivor consents) | Offer the committee route *in addition* to police and platform | 2009 guideline [10] |
| R9 | Situation is in a factory | Offer the anti-harassment committee and Amader Kotha | Labour Rules; ILO C190 [11][25] |
| R10 | **Any sexual-image abuse (cyber or pornography offence)** | **Never route to pre-case mediation** | Legal Aid Ordinance covers 9 laws, not these [7] |
| R11 | Survivor says "not ready" | Seal evidence; schedule a gentle check-in or none; show the helpline | Fear of retaliation [25] |
| R12 | Helper acting for the survivor | Written authorisation template for s.40 filing | CSA s.40 [3] |
| R13 | Every adult case (gender is never asked) | Same routes; the lawyer summary lists both CSA s.25 tiers and PCA s.8(2) | Inclusion |
| R14 | Counselling requested | Partner psychosocial service; 109 | [12] |
| R15 | Threat to publish, image not yet shared | Threat path (Module B): seal threats; account-security checklist; StopNCII pre-emptive hash for adults with the original, Take It Down for under-18s; PCSW | CSA s.25 covers threatening to publish [3][19] |
| R16 | Potential monitoring match | Show to survivor for review; never auto-accuse, auto-report or auto-file; on approval, seal and update the timeline and registry | Survivor control |
| R17 | Threat to expose gender identity or sexuality | Threat path (Module B); "support first, no police" offered first; redaction review removes identity details from any export; PCSW and NGO legal partners as options | Inclusion; exposure risk [35] |

### 10.4 The escalation ladder (our "proactive" signature) [P timeline; S partner replies]

```
Step 1  Platform report (with guide)           Check at 24h  -> removed?  YES: close, keep sealed record
   |                                                           NO: offer step 2
Step 2  StopNCII hash (adult, has original)     Check at 48-72h -> partner platforms blocking?
   |                                                           NO: offer step 3
Step 3  PCSW / police complaint (pack)           Check at 7 days -> complaint registered?
   |                                                           NO/REFUSED: offer step 4
Step 4  s.40 complaint with affidavit to Cyber Tribunal (via lawyer / NLASO 16699)
```

**Why these time checks.** They are our design choices, not legal deadlines. They are informed by benchmarks elsewhere (US TAKE IT DOWN Act 48-hour removal, eSafety 24-hour removal) [21] and are configurable by partner. They are **not** Bangladeshi legal obligations, and the app never says they are.

**Checking that a removal happened [P].** "Removed?" at step 1 is not left to memory. On the accounts screen, "Was it taken down?" re-opens every reported post link through the live tracing service and looks for the case's fingerprint. A page that is gone (HTTP 404 or 410, or Telegram's "Post not found") is marked *Removed* with that day's date, which becomes the removal date in the outcome record (10.5). A page that is still up without the picture waits for the survivor to confirm; a login wall or an outage is reported as "could not check", never guessed.

**Search results and websites [P information].** For pages outside the platforms' report buttons, the assistant explains two separate routes. Google accepts requests from the person shown, or someone acting for them, to remove sexual images of them from Google Search, including AI-made or fake ones shared without consent [48]. This hides the page from search only: the picture stays on the site until the website or its host removes it, so the survivor also reports to the site, or asks PCSW or a lawyer for help. Both are then checked with "Was it taken down?".

### 10.5 Closing the loop: outcome tracking

For each case the app records (with consent, in the survivor's local record and, if the survivor opts in, as anonymised counts):
- date reported to each platform and date of removal (or no action);
- whether StopNCII partner platforms blocked matches (the survivor's report);
- whether PCSW or police acknowledged, and when;
- whether the case reached a lawyer or the tribunal route.

These become the **anonymised outcome dataset** that StopNCII does not publish [19], released quarterly only at group sizes of 10 or more, never at case level.

### 10.6 Referral quality control

- **Directory governance**: every service entry has an owner, a last-verified date and a "phone-verified" tick; entries older than 90 days (design parameter) are flagged. Numbers such as 16699 and 16430-to-16699 show why [12].
- **Partner feedback**: partners can mark "pack not usable" with a reason; we iterate the pack format.
- **Failure reporting**: if a partner is unreachable, the survivor is told, and DeepTrace's team logs it for escalation to the partner's focal person.

---

## 11. Functional requirements

### 11.1 User roles

| Role | Who | Access |
|---|---|---|
| **Survivor** | Anyone affected, any age band (under-18 gets the child path) | Own sealed record, plan, pack, hand-overs. Pseudonymous: case code plus PIN, no real name required |
| **Trusted helper** | Friend, relative, community worker | Acts only with the survivor present or with written authorisation (R12) |
| **Caseworker** | Partner NGO or PCSW liaison | Sees only what the survivor handed over; records acknowledgement and outcome |
| **Institution focal point** | University committee or factory cell member | Sees handed-over cases and anonymised statistics only |
| **Expert reviewer** | Certified forensic or technical expert | Receives a case (on survivor request) for a signed opinion [4][5] |
| **Content and directory curator** | Our legal and SRHR leads | Edits rule table, legal cards, directory, the assistant's knowledge base and the emergency keyword list, with version history |
| **Platform admin** | Technical lead | No access to case content (design: not technically possible beyond metadata) |
| **Researcher / policy reader** | Funders, regulators | Read-only anonymised aggregates at group size of 10 or more |

### 11.2 Requirements by module

Tags: **[P]** prototype on 14 Dec, **[S]** simulated, **[R]** roadmap. Priority: M = must, S = should, C = could.

| ID | Requirement | Pri | Tag |
|---|---|---|---|
| **M1 Safe entry** | | | |
| FR-1.1 | Neutral landing page and tab title; no logo flash | M | P |
| FR-1.2 | Quick-exit button on every screen, navigating to a neutral site and clearing in-app state | M | P |
| FR-1.3 | Bangla and English; Bangla default; instant toggle | M | P |
| FR-1.4 | No real-name account: case code plus PIN; optional contact method, may be none | M | P |
| FR-1.5 | Auto-lock after 2 minutes idle; "delete all" with confirmation | M | P |
| FR-1.6 | Disguised install (neutral name and icon option) | S | R |
| FR-1.7 | **Emergency window** reachable in one tap from every screen: about six words plus 999, 109 and PCSW (1098 on the child path); no input, nothing stored (Section 8.7) | M | P |
| **M2 Intake and triage** | | | |
| FR-2.1 | Danger-first screen (999, 109) | M | P |
| FR-2.2 | Under-18 gentle check; child path stores nothing | M | P |
| FR-2.3 | Tap-only situation selection; free text optional with "no names or addresses" prompt | M | P |
| FR-2.4 | "What do you want first?" selection | M | P |
| FR-2.5 | Helper-mode intake | S | R |
| FR-2.6 | Start a case from a **file the survivor already has or a suspicious URL**; never ask for legal name, ID, gender identity or precise location | M | P |
| FR-2.7 | Incident type "threat to reveal my gender identity or sexuality" in the threat path | M | P |
| **M3 Evidence sealing** | | | |
| FR-3.1 | Pick screenshot or file; compute SHA-256 and pHash on the device; **no pixels uploaded for sealing** (AI analysis is a separate, consented step, FR-4.7) | M | P |
| FR-3.2 | On-device nudity classification (NSFWJS-class, self-hosted model); explicit or unsure content is blurred; fail-closed | M | P |
| FR-3.3 | Capture context: URL, account name, platform, time first seen, caption; time-stamped | M | P |
| FR-3.4 | Local encrypted store (PIN-derived key) | M | P |
| FR-3.5 | Optional hash-only receipt from server with server time | S | P |
| FR-3.6 | Append-only chain-of-custody log (each action hashed into the next entry) | M | P |
| FR-3.7 | Export or import of sealed record (data portability) | S | R |
| **M4 AI manipulation assessment** | | | |
| FR-4.1 | Three-state output: "indicators found / no indicators found (does not mean real) / cannot assess" | M | P |
| FR-4.2 | Show the reasons: classifier band, metadata present or stripped, recompression traces, provenance marker found or not; confidence displayed as a band, never a percentage | M | P |
| FR-4.3 | Mandatory disclaimer linking to Section 15 | M | P |
| FR-4.4 | The survivor chooses whether the AI indicator and signals appear in any pack | M | P |
| FR-4.5 | C2PA Content Credentials read; SynthID note where available | S | R |
| FR-4.6 | Expert-review request | S | S |
| FR-4.7 | **Pretrained image-manipulation classifier** (PyTorch) with OpenCV preprocessing; runs only after explicit consent, in memory, on the survivor's own device or a local or partner-hosted analysis service; no pixels stored; result fused with FR-4.2 signals | M | P (fictional images) |
| FR-4.8 | Uncertainty handling: low-confidence or out-of-distribution input returns "cannot assess"; the classifier never outputs "fake", "real" or "abusive" | M | P |
| **M5 Discovery, re-post mapping and source graph** | | | |
| FR-5.1 | Group the survivor's own sealed items by pHash Hamming distance into "likely same image" clusters (threshold calibrated on the fictional set) | M | P |
| FR-5.2 | Timeline of first seen, last seen and platform | M | P |
| FR-5.3 | **No internet-wide crawling and no face search** (a stated non-feature; discovery uses only the authorised collection and links the survivor adds; monitoring in Module C uses only authorised sources) | M | P |
| FR-5.4 | **Image-embedding similarity** (a pretrained vision backbone, cosine similarity) alongside pHash, computed in memory with consent; only embeddings (vectors, not images) are kept, inside the case; FAISS-style indexing at pilot scale | M | P (collection); R (scale) |
| FR-5.5 | Public-link intake (Telegram first): record link, channel, post number, time, views and "forwarded from" attribution; no pixels stored | M | P (fictional data) |
| FR-5.6 | Distribution map with labelled edges (Observed forward / Matching copy / Edited copy / Survivor-reported link) and first-seen ordering | M | P |
| FR-5.7 | Platform-specific report preparation (Telegram message, channel, bot; Facebook; others) linked to registry status | M | P (templates) |
| FR-5.8 | **Find copies**: search the limited, authorised collection (prototype: fictional simulated public posts, including resized, cropped, re-encoded and edited variants) by pHash and embeddings; return potential matches with similarity band and match type (exact / near / edited); no general index of the open web | M | P (simulated collection); R (partner sources) |
| FR-5.9 | Child-content stop: any sign of a minor halts processing and routes to R2 | M | P |
| FR-5.10 | **Source graph**: potential matches, public URLs, handles, timestamps and similarity relationships; "earliest observed" label, never "original" or "creator"; the survivor confirms which matches join the case | M | P |
| **M6 Legal information and routing** | | | |
| FR-6.1 | Plain-Bangla legal cards from the rule table (Section 9) with citation and "last verified" date | M | P |
| FR-6.2 | Routing engine implementing R1-R17, with a "why you are seeing this" link | M | P |
| FR-6.3 | Mediation guard (R10) enforced in code and by a test | M | P |
| FR-6.4 | Family card (U6) in Bangla, printable | M | P |
| FR-6.5 | Retrieval-only "ask about the law" that shows vetted passages and never generates advice | M | P (inside the M16 assistant) |
| **M7 Evidence pack** | | | |
| FR-7.1 | PDF: case code, hashes, times, context, chain-of-custody log, source graph, optional AI indicators and signals, legal summary, recipient name, watermark | M | P |
| FR-7.2 | Blank s.65B(4) certificate page for a responsible official | M | P |
| FR-7.3 | Pack contains **no intimate pixels**; optional redacted preview only if survivor opts in and classifier says non-explicit | M | P |
| FR-7.4 | Pack variants: PCSW/police, lawyer, platform report, committee | S | P (two of four) |
| FR-7.5 | **Redaction review**: before export the app suggests redactions (phone numbers, email addresses, street addresses and names in free text; the survivor's own profile links; any image preview) and the survivor approves or rejects each; preview of the final report | M | P |
| FR-7.6 | Structured report contents: selected URLs, timestamps, file hashes, incident notes, the source graph, AI indicators only if the survivor includes them | M | P |
| FR-7.7 | Explicit share step: nothing is submitted or shared automatically; the survivor chooses recipient and channel | M | P |
| **M8 Referral and hand-over** | | | |
| FR-8.1 | Directory of services with owner, last-verified date, hours | M | P |
| FR-8.2 | Consent screen listing who receives what | M | P |
| FR-8.3 | One-time expiring hand-over link to partner inbox | M | S |
| FR-8.4 | Partner acknowledgement shown to the survivor | M | S |
| FR-8.5 | Written authorisation template (CSA s.40) | S | P |
| **M9 Outcome tracking and check-ins** | | | |
| FR-9.1 | Escalation ladder timeline with status per step | M | P |
| FR-9.2 | Check-ins at 24h, 72h, 7d, 14d via the chosen channel, content-free | S | S |
| FR-9.3 | Log removal time per platform; optional anonymised contribution | S | R |
| FR-9.4 | Self-rated control (1-5) before and after, optional | S | P |
| **M10 Institution workbench** | | | |
| FR-10.1 | Inbox of handed-over cases; status update | M | S |
| FR-10.2 | Anonymised dashboard (counts by type and outcome; group size of at least 10) | S | S |
| **M11 Administration** | | | |
| FR-11.1 | Version-controlled rule table and legal cards; lawyer sign-off recorded | M | P (repo) |
| FR-11.2 | Audit log without case content | M | P |
| **M12 Privacy controls** | | | |
| FR-12.1 | Layered consent; withdraw; deletion; configurable deletion policy; session expiry | M | P |
| FR-12.2 | Data-subject information page | S | R |
| **M13 Threat response (Module B)** | | | |
| FR-13.1 | Threat and sextortion intake (tap-only), including "I already paid or sent" and the identity-exposure threat (FR-2.7) | M | P |
| FR-13.2 | Safety check that adapts the plan if the person threatening lives with the survivor | M | P |
| FR-13.3 | Seal threatening messages, links and screenshots into the chain-of-custody log | M | P |
| FR-13.4 | Account-security checklist for major platforms (password, 2FA, sessions, recovery) | M | P |
| FR-13.5 | Rule-based personal preventive plan (no generative AI) | M | P |
| FR-13.6 | Prepared platform-report text and simulated reporting status | S | S |
| FR-13.7 | Automated platform reporting | C | R |
| **M14 Account evidence registry (Module A)** | | | |
| FR-14.1 | Record username, profile link, post or message link, platform, time, incident type | M | P |
| FR-14.2 | Exactly one status label per entry: Observed / Survivor-reported / Reported / Officially verified | M | P |
| FR-14.3 | Link entries to sealed evidence and to reporting status and responses | M | P |
| FR-14.4 | Survivor chooses which entries go into each pack or hand-over | M | P |
| FR-14.5 | **No cross-case account matching and no public list** (stated non-feature, enforced by test) | M | P |
| **M15 Survivor-controlled monitoring (Module C)** | | | |
| FR-15.1 | Monitoring off by default; explicit opt-in with chosen sources and duration | M | P |
| FR-15.2 | Pause, resume, stop at any time; stopping never deletes sealed evidence | M | P |
| FR-15.3 | Link watch: record whether case URLs are live or removed (status only) | S | P |
| FR-15.4 | Potential-match review screen; match added only on survivor approval | M | S (simulated feed) |
| FR-15.5 | Content-free notifications, off by default, nothing on the lock screen | M | S |
| FR-15.6 | Partner hash-matching and case-anchored public-channel sources, after counsel review and within platform terms [42] | C | R |
| **M16 AI-guided response assistant** | | | |
| FR-16.1 | Retrieval over a **curated knowledge base** of verified procedures (platform reporting routes and categories, evidence preservation, legal cards, support services), each entry with source and "last verified" date | M | P |
| FR-16.2 | Uses incident category and case evidence (types, platforms) to rank suggestions; shows the source of every answer | M | P |
| FR-16.3 | **Emergency keyword triggers** (Bangla and English) open the emergency window before any answer | M | P |
| FR-16.4 | Never generates legal advice, never promises a takedown, never contacts anyone; unmatched questions get "I don't have a verified answer" plus helplines | M | P |
| FR-16.5 | Questions stay on the device; nothing is logged on the server | M | P |
| **M17 Prevention** | | | |
| FR-17.1 | Prevention screen: StopNCII (adults, hashing on the survivor's own device) and Take It Down (images taken under 18), with what each does and does not do; external links only | M | P |
| **M18 Exposure intelligence** | | | |
| FR-18.1 | Case-scoped access with a 256-bit case key held in the phone's vault; server stores only its hash; wrong key returns "not found"; case deletion removes all rows | M | P |
| FR-18.2 | Source-policy registry: default deny; basis, approver, review date, allowed actions, rate limits, separate-consent flag; every decision logged; suspension after blocks | M | P |
| FR-18.3 | Scans across chosen approved sources with a state machine, per-source live progress, stated skip and deny reasons, partial completion and cancel | M | P |
| FR-18.4 | Candidates by pHash or embedding with the basis shown; survivor accepts, rejects or marks unsure; accepted copies mirrored into the case and the distribution map | M | P |
| FR-18.5 | Exposure map (reference, containers, copies, labelled edges with their basis) and a timeline with platform time, first observed and last checked kept separate | M | P |
| FR-18.6 | Availability re-checks: available, not found (removal not independently confirmed), restricted, removal confirmed only from a platform signal; came-back detection (reappeared, or new family member after removal) | M | P |
| FR-18.7 | Report status per copy, feeding the escalation ladder | S | P |
| FR-18.8 | Overview analytics always shown as "n of d"; no internet-coverage figure | M | P |
| FR-18.9 | Allowlisted crawler that obeys robots.txt and terms | S | P (fixture sites) / R (live sites) |
| FR-18.10 | Meta Graph API connector (metadata only, authorised Pages); Meta Content Library through an approved partner | C | R |
| FR-18.11 | Scheduled opt-in monitoring of approved sources with content-free notifications | S | R (prototype: on demand) |

### 11.3 User stories (selected)

| ID | Story | Acceptance test |
|---|---|---|
| US-1 | As a survivor on a shared phone, I want to leave instantly, so my husband does not see this. | Quick exit works from every screen and leaves no trace in the app's own state |
| US-2 | As a survivor, I want to preserve proof without reporting yet, so I can decide when I am ready. | I seal two items, close the app, return, and generate a pack |
| US-3 | As a survivor, I want the app to never store my intimate image, so I am not committing an offence by using it. | Test shows 0 image bytes on server; pack contains no pixels |
| US-4 | As a boy being blackmailed, I want advice that applies to me, so I do not pay or panic. | Sextortion mode uses neutral language and a male scenario passes review |
| US-5 | As a survivor, I want to know what the law says about a fake picture, so my family stops asking "is it real?". | Family card prints on one page in Bangla |
| US-6 | As a survivor refused at a thana, I want to know my next option, so I am not stuck. | R7 shows the s.40 route and generates the refusal log |
| US-7 | As a caseworker, I want a pack I can use without calling the survivor back, so they do not have to retell the story. | Partner marks "usable" in the mock inbox |
| US-8 | As a committee member, I want to see only what the survivor chose to share. | Dashboard shows no case content beyond the hand-over |
| US-9 | As a survivor who is a minor, I want to reach 1098 or 109 without leaving a record. | Child path stores nothing |
| US-10 | As a funder, I want evidence that referrals worked. | Anonymised outcome report with group size at least 10 |
| US-11 | As a student targeted by a sexual deepfake, I want to know whether it shows signs of manipulation without being told a verdict. | Assessment shows a state, a band and reasons; no "fake" or "real" anywhere |
| US-12 | As a survivor, I want to find cropped and edited copies, not only exact ones. | Find copies returns the planted edited variants from the demo collection with their match type |
| US-13 | As a survivor, I want to see how it spread without being told who made it. | Source graph labels the earliest post "earliest observed" |
| US-14 | As a survivor in danger right now, I want just the numbers. | Typing a danger phrase opens the emergency window with 999, 109 and PCSW |
| US-15 | As a survivor, I want to remove my phone number and address from my notes before sharing. | Redaction review suggests both; the exported report omits them |
| US-16 | As a gender-diverse person threatened with exposure, I want help that never asks my gender. | No gender field anywhere; the identity-exposure incident type gives a plan |

---

## 12. Non-functional requirements

| ID | Category | Requirement | How verified |
|---|---|---|---|
| NFR-1 | Privacy | No image bytes are **stored** outside the device; AI analysis processes pixels only in memory, after consent, on the device or a local or partner-hosted analysis service, and discards them; the server stores hashes, embeddings, metadata and consented contact only | Automated zero-image-bytes test on storage; code review |
| NFR-2 | Security | TLS 1.2+; encryption at rest; PIN-derived local key (PBKDF2 or Argon2 via Web Crypto or WASM); secrets outside the repo; dependency scanning | Checklist; independent audit before pilot [R] |
| NFR-3 | Legal | PDPO consent, minimisation, children rules; DPIA; breach plan [8] | Counsel review [R] |
| NFR-4 | Performance | Core journey usable on a low-end Android phone and a 3G-class connection; large model files loaded lazily and cached by the service worker | Lighthouse with throttling (targets set after first measurement) |
| NFR-5 | Availability | Offline-capable for sealing and viewing the plan (service worker); hosted service target 99% monthly in pilot (ESTIMATE) | Uptime monitor |
| NFR-6 | Usability | A first-time user completes S0-S7 unaided in 10 minutes or less; reading level suitable for lower-secondary education (ASSUMPTION; to be tested) | Usability session with 5 reviewers |
| NFR-7 | Accessibility | Screen-reader labels, contrast, large touch targets, no timeouts on steps; WCAG 2.2 AA checks for core screens | Axe and manual test |
| NFR-8 | Localisation | Bangla (default), English; Bangla fonts embedded for PDF | Review by the gender and SRHR lead |
| NFR-9 | Reliability of facts | Every legal card carries a citation and "last verified" date; stale (over 90 days) cards are flagged | CI check |
| NFR-10 | Safety fail-closed | If the nudity classifier or hash step fails, the image stays blurred and nothing is sent; if the manipulation classifier fails or the model cannot load, the result is "cannot assess"; if the assistant cannot answer, it shows the helplines; the user is told | Fault-injection test |
| NFR-11 | Maintainability | Open-source licence; documented runbook; infrastructure-as-code; data export; a hand-over kit so an NGO or university can host it | Review in the exit plan (Section 18.5) |
| NFR-12 | Observability without surveillance | Metrics are aggregate and content-free; no third-party trackers | Review |
| NFR-13 | Ethics | Survivor advisory group sign-off before any pilot | Recorded sign-off |
| NFR-14 | AI wording | No AI output, screen or export says "fake", "real", "abusive" or names a creator | Automated wording test |
| NFR-15 | Model governance | Models are pretrained and openly licensed; model card, version and licence recorded; **no training on survivor material** without separate explicit consent | Review; Appendix A |

---

## 13. Stakeholders

| Stakeholder | Interest | Influence | Engagement |
|---|---|---|---|
| Survivors (all genders and ages) | Safety, privacy, results | Highest | Co-design, advisory group |
| Families and helpers | Understand, support | Medium | Family card, helper guide |
| PCSW and police | Better prepared cases | High | Pack format with their input; request a liaison |
| NLASO and legal partners | Correct routing | High | Rule table review |
| NGOs and psychosocial providers | Case-management, referral | High | Case-hand-over licence |
| Digital-safety advocates and legal-support providers | A structured, redacted, survivor-approved report they can act on | Medium | Report format review; knowledge-base verification |
| Universities, UGC, committees | Compliance with the 2009 guideline; UGC-UN Women MoU | High (buyer) | Pilot proposal [10] |
| RMG factories, brands, Phulki / Amader Kotha | ILO C190, Labour law duties | High (buyer) | Pilot proposal [11][25] |
| Platforms | Reports with complete information | Medium | Standard reporting; escalation evidence |
| StopNCII / NCMEC | Hash services | Medium | Integrate; never impersonate |
| Regulators (NDGA, BTRC) | Data and content rules | High | DPIA; no state blocking functions |
| Funders (ICT Division, Numun Fund, UN Women/EU, UNDP, telco CSR) [32] | Impact, accountability | High | Grant applications |
| Rights groups (TIB, CPJ, Amnesty) [15] | Speech and privacy | Medium | Transparent scope: no content-takedown or speech complaints |
| Perpetrators or false accusers | Misuse | Negative | Design away (Q-A7) |
| Share-Net Bangladesh and the jury | Judging and mentoring | High | This proposal |

### 13.1 What each stakeholder gains (value map)

DeepTrace works only if every party in the chain gets something it needs. This table is the core of our sales conversations and of our partnership offers.

| Stakeholder | What they gain | What they give or pay | Why they would say yes |
|---|---|---|---|
| **Survivors** | Privacy, preserved proof, an honest AI indicator, the copies found and mapped, the right route the first time, the emergency window, follow-up, a family card | Nothing (free, always) | Section 6.10 |
| **Families and helpers** | A way to understand and help without blame; a helper guide | Time | "Is it real?" is the first family question [3][18] |
| **PCSW and police** | Complete, consistent packs: links, hashes, times, accounts, the source graph; fewer incomplete complaints to chase | Feedback on the pack format; a liaison | 60,808 women have approached PCSW [13]; better-prepared cases save investigator time |
| **NLASO and legal-aid lawyers** | Lawyer-ready summaries with the right sections (CSA, PCA, Evidence Act); fewer wrongly routed cases | Rule-table review; referrals | Correct routing, including no mediation for image abuse [7] |
| **NGOs and psychosocial providers** | A case-management inbox, warm referrals with consent, outcome data for donor reports | Institutional licence (Tk 1.0 lakh/year, hypothesis) | Donor reporting needs outcome evidence that nobody else collects [19] |
| **Universities and complaint committees** | A ready way to handle online cases under the 2009 guideline; anonymised statistics for the UGC; staff training | Licence (Tk 1.5 lakh/year, hypothesis) after a free 90-day pilot | 142 universities already have committees [10]; the UGC-UN Women MoU is a pilot path |
| **RMG factories and brands** | A private, text-first channel that reaches women; anonymised C190-ready reporting | Sponsor programme (Tk 10 lakh/year, hypothesis) | ILO C190 and the Labour Ordinance duties [11]; Amader Kotha shows brands pay for worker channels [25] |
| **Platforms (Telegram, Meta and others)** | Complete, actionable reports with links and evidence, instead of fragmented ones | Nothing; standard reporting channels | Lowers review effort; supports their own policies against NCII [40] |
| **StopNCII and Take It Down** | More correct, well-guided submissions from Bangladesh | Nothing | Extends their reach into a Bangla-speaking population [19] |
| **Government** (MoWCA, ICT Division, NDGA) | A working model for the Cyber Suraksha Act's protections; anonymised national outcome data; a PDPO-compliant design | Grants; policy dialogue | Supports national commitments on violence against women and safe AI |
| **Funders** (ICT Division, Numun, UN Women/EU, UNDP, telco and MFS CSR) [32] | Measurable outcomes per taka; an open-source public good that outlives the grant | Grants and sponsorships | Outcome data and an exit plan (Section 18.5) |
| **Researchers and policymakers, at home and abroad** | Anonymised removal-time and referral data, quarterly | Nothing | Fills the outcome-data gap StopNCII leaves [19] |
| **Our team** | Paid jobs (3 staff by 2028), a sustainable social enterprise, an open-source track record | Time, skills, accountability | Section 18.7 |

---

## 14. System architecture

### 14.1 Principle: local-first, hash-first, AI in memory, server-light

```
 SURVIVOR'S PHONE (browser PWA: React + TypeScript + Tailwind, service worker)
 ┌──────────────────────────────────────────────────────────────────────────┐
 │ UI (Bangla/English) · quick exit · PIN lock                                │
 │ Capture ─► on-device nudity check (NSFWJS-class, self-hosted) ─► blur      │
 │        ─► SHA-256 (Web Crypto) + pHash (JS)  ─► ENCRYPTED IndexedDB       │
 │ Signals module (metadata, recompression, provenance) ─► 3-state output   │
 │ Re-post clustering (pHash distance) · Pack builder with REDACTION REVIEW  │
 │ Response assistant (retrieval over verified KB) · EMERGENCY WINDOW        │
 │ Case dashboard · source graph (React)                                     │
 │ ORIGINAL IMAGES ARE NEVER STORED OUTSIDE THIS BOX                          │
 └──────┬────────────────▲───────────────────────────────┬──────────────────┘
        │ consented      │hash-only receipt              │ consented hand-over: JSON metadata
        │ analysis       │                               ▼ (no pixels)
        ▼ (in memory)
 ┌──────────────────────────────────────────────────────────────────────────┐
 │ AI ANALYSIS SERVICE (FastAPI worker: on the survivor's device/laptop in    │
 │ the prototype; partner-hosted under agreement in a pilot)                  │
 │ OpenCV preprocessing ─► pretrained PyTorch manipulation classifier         │
 │                     ─► image embedding + pHash                            │
 │ Returns: state, band, reasons, embedding vector. Pixels discarded at once. │
 │ Find copies: pHash + embedding search over the AUTHORISED COLLECTION       │
 │ (prototype: fictional simulated public posts; no internet-wide search)     │
 └──────────────────────────────────────────────────────────────────────────┘
 ┌───────────────┴────────────────────────────────────────────────────────────┐
 │ API (FastAPI, Python) — hosted in Bangladesh or equivalent jurisdiction     │
 │ · Receipt service (hash + server time)    · Rules service (R1-R17 table)    │
 │ · Pack service (ReportLab, Bangla font; metadata only)                      │
 │ · Hand-over service (expiring links)      · Outcome & check-in service      │
 │ · Directory service (verified numbers)    · Audit log (no case content)     │
 │ · Collection & source-graph service (public URLs, handles, times, hashes)  │
 │ PostgreSQL: metadata, encrypted fields; NO image store                      │
 └───────────────┬────────────────────────────────────────────────────────────┘
                 ▼
 PARTNER WORKBENCH (web): caseworker inbox · committee dashboard · anonymised stats
 EXTERNAL (links only, no integration needed): StopNCII, Take It Down, platform report forms
 (Receipt and hand-over arrows go to the API; the analysis arrow goes to the AI analysis service.)
```

> **Architecture decision AD-1 (revised in v3.0): AI runs in memory, with consent, and never stores pixels.** v2.0 kept all AI off the server because generating embeddings on a shared server would mean uploading intimate pixels, against our privacy promise and PCA s.4 [4]. The selected concept needs a real classifier and image embeddings, so v3.0 keeps the *principle* and changes *where* the AI runs:
> 1. **Consent first.** Analysis starts only when the survivor taps "Analyse this image", on a screen that says what happens to it.
> 2. **On the survivor's side.** In the prototype, the PyTorch/OpenCV analysis service runs on the same machine as the browser (localhost), so pixels never cross a network. In a pilot it runs either on the device (an exported, smaller model) or on **partner-hosted** infrastructure under a written agreement and counsel review; never on a shared public server.
> 3. **In memory only.** The image is decoded, analysed and discarded within the request; it is never written to disk, a database, a log or a cache. Only the result (state, band, reasons), the hashes and the **embedding vector** (a list of numbers from which the image cannot be viewed) are kept, and only inside the survivor's case.
> 4. **Tested.** The zero-image-bytes test asserts that no image bytes are stored anywhere on the server, before and after an analysis.
> 5. **Limited discovery.** "Find copies" searches only the **authorised collection**. "Trace it on the internet" opens only public links the survivor gives or chooses, one page each, and compares fingerprints in memory; the optional Google web search sends the picture to Google only after its own consent (a separate consent header the server checks). There is no crawling, no index of any platform and no face search.
> Monitoring (Module C) still stores only hashes and URLs; a roadmap source that would require fetching content is allowed only after counsel review (Appendix A, item 27), with content hashed in memory and never stored.

### 14.2 Technology choices and justification

| Layer | Choice | Why | Change from the original concept |
|---|---|---|---|
| Client | React, TypeScript, Tailwind PWA | No app-store dependency; low-end devices; the team knows it | None |
| Hashing | Web Crypto SHA-256 and a JS pHash (DCT-based) | Works offline; no server needed | pHash on the client |
| Nudity check | NSFWJS/TensorFlow.js, self-hosted model files; reported accuracy of about 90% is self-reported and needs local validation [26] | Blur before anything else; fail-closed | New |
| Manipulation assessment | **Pretrained PyTorch image-manipulation classifier** with **OpenCV** preprocessing (decode, resize, normalise, and crop to the face region where the model needs it; locating a face is not recognising it, and no face is ever identified or searched), fused with in-browser metadata, recompression and provenance checks | A real model gives the survivor an indicator; fusing it with file signals and showing a band keeps it honest [23] | Restored from the original concept, under AD-1 (consent, in memory, no storage); model choice by open licence and documented model card (Appendix A) |
| Similarity | **pHash + image embeddings** (pretrained vision backbone, cosine similarity) over the authorised collection [P]; FAISS-style index at pilot scale [R] | pHash is robust to resizing and re-encoding; embeddings are more robust to crops and edits | Restored from the original concept, under AD-1 |
| Response assistant | Retrieval over a curated, versioned knowledge base: keyword ranking on the phone plus **meaning-based ranking with multilingual-e5-small** [46] (MIT licence, 118M parameters, Bangla and English, runs on the server CPU), each entry indexed with its text in both languages and example questions; emergency keyword triggers run first, on the phone, before anything is sent. Optional **LLM re-ranker** (any OpenAI-compatible API, off by default, per-question consent) may only return ids of verified entries; anything else is dropped. **No generative model writes advice** | Grounded answers with sources; nothing invented; works offline without the LLM | Semantic ranking and optional LLM in v3.1 |
| Source graph | React graph view (@xyflow/react) of matches, URLs, handles, timestamps and similarity edges | Shows spread at a glance; exports into the report | Extends the v2.0 distribution map |
| Live tracing | FastAPI `trace` service: safe fetch (https and public addresses only, no redirects to private networks, 3 MB page and 5 MB picture limits, 10 s timeouts), page metadata (Open Graph, `<time>`, Telegram's public post preview), pHash in memory, AI embedding for edited copies except on Telegram; optional Google Cloud Vision web detection [47] behind its own consent | Real evidence of where the picture is, with times and forward trails, without storing pixels | New in v3.1 |
| Exposure intelligence | FastAPI `exposure` service: source-policy registry with a decision log, connector adapters (submitted links, allowlisted crawler that obeys robots.txt, Meta Graph metadata reader, fixture and simulated sources), scan state machine, pHash and embedding matching, availability checks, recurrence detection; @xyflow/react exposure map | One place for where-seen, still-up, came-back and report status, with every source decision auditable | New in v3.2; case-scoped server data (Section 14.3) |
| Backend | FastAPI | Fast to build and test | None |
| PDF | ReportLab | Reliable PDF with Bangla fonts | Metadata-only input |
| Database | PostgreSQL | Mature; row-level encryption options | No image store |
| Legal text | Curated cards and retrieval-only search over vetted texts, inside the response assistant [P] | A generative model could invent legal advice | Retrieval only; no generation |
| Hosting | Bangladesh-hosted or equivalent-protection jurisdiction; open-source; portable to NGO/university hosting | PDPO; Joy/DocuSAFE lessons [8][27] | Added |

### 14.3 Data inventory (what exists where)

| Data | On phone | On server | Notes |
|---|---|---|---|
| Intimate image or screenshot pixels | Yes, only in the survivor's own gallery or capture | **Never stored** | PCA s.4; roadmap monitoring sources may hash public content in memory only (Section 6.7) |
| SHA-256, pHash | Yes | Yes, if the survivor seals or hands over | Hashes are not images |
| URL, account, time, caption | Yes | If handed over | Caption may be sensitive; free-text warning |
| Case code | Yes | Yes | Pseudonymous |
| Contact method | Optional | Optional, encrypted | May be none |
| Signal results | Yes | If handed over | Only if survivor includes |
| Pixels sent for AI analysis | Yes (the survivor's own file) | **Processed in memory, never stored** | Consent per analysis; AD-1 |
| Image embeddings | Yes, in the case | Only inside the case while analysis or discovery runs | Vectors, not images; deleted with the case |
| Authorised collection | No | Fictional simulated public posts (prototype): URLs, handles, times, hashes, embeddings | No survivor data; no real people |
| Assistant questions | Yes, transient | **Never stored**: ranked in memory on DeepTrace's server; sent to an outside LLM only with per-question consent | Emergency keyword check runs on the device first |
| Pages and pictures opened by live tracing | No | **Never stored**: fingerprinted in memory and discarded; only the verdict words, page time and forward link return | Telegram pictures: fingerprint arithmetic only, no ML [42] |
| Picture sent to the optional web search | Yes (the survivor's own file) | Passed to Google Cloud Vision for one search, not kept by DeepTrace | Separate consent per search [47] |
| Child data | Not stored | Not stored | Child path |
| Outcome events | Yes | Aggregated and anonymised | Group size at least 10 |
| Threat screenshots | Yes, encrypted | Hashes only, if sealed or handed over | Same pipeline as image evidence |
| Account registry entries | Yes | If handed over, or if monitoring is on | Public details only; never pooled across cases |
| Monitoring watchlist | No | Only while opt-in monitoring is on: pHashes and URLs | Deleted when monitoring stops, unless kept as evidence by the survivor |
| Exposure case data (M18) | No | Case-key hash (never the key), the case's pHash and SHA-256 and optional embedding, candidate and accepted URLs with their times, availability checks, report status, policy decisions; **never image bytes** | Survivor deletes the case at any time (all rows removed); demo cases reset |

### 14.4 Threat model (summary)

| Threat | Mitigation |
|---|---|
| Abuser with phone access | PIN, auto-lock, neutral landing, quick exit, delete-all |
| Server compromise | No pixels; minimal metadata; encryption; audit |
| Tampering with evidence | Hash chain; server receipts; s.85B-supporting record |
| Fake partner or phishing hand-over link | Partner verification; expiring one-time links; survivor sees the recipient's name |
| Fake or false cases | Packs are survivor-controlled; no public naming; PCA s.13 [4] |
| Model failure (nudity classifier miss) | Fail-closed blur; no image storage |
| Model failure (manipulation classifier error or out of distribution) | "Cannot assess"; every other feature still works |
| Abuse of the signal | No "real" verdict; no authenticity certificate |
| Analysis service retains pixels | In-memory processing; no disk, log or cache writes; zero-image-bytes test after analysis; local or partner-hosted only (AD-1) |
| Discovery used to find or track people | No face search; collection limited and authorised; matches are images to images, never people; no account operator identification |
| Assistant gives wrong or invented advice | Retrieval-only from verified entries with source and date; "no verified answer" fallback with helplines |
| Registry used to harass or defame someone | Private to one case; status labels; no public list; no cross-case matching; PCA s.13 [4] |
| Monitoring turned into surveillance | Off by default; set duration; hashes and URLs only; no face search; no private sources |
| Notification exposes the survivor | Off by default; content-free text; nothing on the lock screen |
| Exposure scan used against someone else's case (IDOR) | No accounts: a 256-bit case key kept in the phone's encrypted vault; only its SHA-256 on the server; a wrong key returns "not found", never "forbidden" |
| Connector used to reach internal systems (SSRF) | https only, public addresses only, redirects re-checked, size and time limits; allowlisted hosts only |
| A source used outside its permission | Source-policy registry denies by default; every scan decision logged with its reason; a source is suspended after repeated blocks or a terms change |
| Removal over-claimed | A 404 or 410 is "not found, removal not independently confirmed"; "removal confirmed" only from a platform signal |

---

## 15. Responsible AI

### 15.1 Where AI is, and is not, used

| Use | Role | Risk | Control |
|---|---|---|---|
| Nudity classification (on device) | Protects the survivor's eyes and the pack | Misses an explicit image | Fail-closed on "unsure"; no image upload; report accuracy only after local test |
| Manipulation assessment: pretrained PyTorch classifier + OpenCV preprocessing, fused with file signals | Uncertainty-aware indicator, "an indicator, not a verdict" | False reassurance or false alarm; bias against South Asian faces [22] | Three states with a band and reasons; "cannot assess" on low confidence; never "fake", "real" or "abusive"; consent per analysis; in memory only (AD-1); survivor chooses inclusion; expert review for court |
| Similarity matching: pHash + image embeddings over the authorised collection | Find related copies, including resized, cropped and edited ones | False match, or a missed copy | "Potential match" with similarity band and match type; survivor confirms each match; collection limited and authorised; image-to-image only, never person search |
| pHash clustering | Group reposts | False grouping | "Likely same image" wording; user can ungroup |
| Source graph | Show where copies appeared and in what order | Read as proof of origin or authorship | "Earliest observed", never "original" or "creator"; edge labels; lawyer-reviewed pack wording |
| AI-guided response assistant: meaning-based retrieval (multilingual-e5-small) over a curated knowledge base, optional consented LLM re-ranker | Suggest next steps; open the emergency window on danger keywords | Invented legal advice; a missed emergency; a wrong match | Retrieval only, every answer with its source and "last verified" date; the LLM may only pick verified entry ids; no generated advice; no takedown promises; emergency keywords checked on the phone before anything is sent; a minimum lead over the average answer, calibrated on 50 test questions, otherwise the helplines (Section 15.4) |
| Live tracing: page fetch + pHash (+ embedding outside Telegram) | Show where the picture is on public pages, when, and forwarded from where | False match; reading a page the survivor did not intend | Only links the survivor gives or chooses; "likely the same" / "possibly edited" words; nothing joins the case until the survivor taps Add; never on the child path |
| pHash matching in monitoring (Module C) [S] | Flag a **potential** re-appearance | False match | Shown as "potential match" with a similarity band; added to the case only on survivor approval; never used to accuse an account |
| Threat plan and account-security checklist (Module B) | **Not AI**: rule-based steps | Out-of-date advice | Versioned content with a "last verified" date |
| Retrieval over legal texts [P, inside the assistant] | Find the vetted passage | Invented law | Retrieval-only; no generated advice |
| Not used | Biometric identification, face recognition or face search (the web search asks only for copies of the picture, never similar-looking people), identifying account operators, inferring gender, automatic accusation, crawling or unauthorised scraping (any future source uses official access only, after counsel review), profiling, behavioural scoring, training on survivor data | | Stated non-features |

**What an AI output means, and does not mean.** Every AI output is an **indicator that needs human review**. A manipulation score does **not** establish consent, authorship, criminal responsibility or legal authenticity. A similarity match does not prove two files are identical or that an account is responsible. "Earliest observed" upload does **not** mean the creator or the original source.

### 15.2 Evidence about detector reliability

- Deepfake-Eval-2024 found open-source detectors score **45% (image) to 50% (video) lower AUC** on real-world media than academic benchmarks; **best open-source AUC 0.58**, many near chance (0.5); commercial and fine-tuned models do better but remain **below human forensic analysts** [23].
- Detectors are biased against Asian women because of training data; adding fewer than 1% Bangladeshi images halved the false-positive rate in one study [22].
- Our response: **the AI assists, it does not decide**, and **the product does not depend on detection**. The classifier is one layer, fused with file signals, shown with its band and reasons; if it says "cannot assess", every other feature, including discovery, the source graph, the assistant and the report, still works.

### 15.3 What the manipulation panel says

```
AI assessment (an indicator, not a verdict)
 · Classifier: indicators of manipulation found · band: moderate · needs human review
 · No signs of AI editing were found by this check. This does NOT mean the picture is real.   (alternative state)
 · File information: stripped / present        · Recompression traces: yes / no
 · Content credentials (C2PA): not found / found
 Whether real or fake, sharing or threatening to share it can be an offence. [law link]
 [Include in pack: yes / no]   [Ask an expert to review]
```

### 15.4 Evaluation plan

- **Prototype, measured (12 December 2026).** We tested the pretrained classifier on two public deepfake face datasets, on images it had never seen, after re-encoding every image the same way (HiDF's real images mix PNG and JPEG while its fakes are JPEG, so a model could otherwise learn the file format):
  - **HiDF** (face swaps judged indistinguishable by people, KDD 2025, CC BY-NC 4.0) [44]: **AUC 0.556** on a balanced held-out set.
  - **140k Real and Fake Faces** (StyleGAN faces vs FFHQ photographs) [45]: **AUC 0.550** on 300 test images; it flagged 37% of the real photographs.
  - This matches Deepfake-Eval-2024 [23]: an off-the-shelf detector is close to chance outside its training data.
  - **Recalibrated** (what the prototype runs): the network is kept frozen and a small classifier head is trained on its features, using 192 HiDF and 640 140k training images (public research data only; no survivor material, Section 15.6). On images held out from training it reaches **AUC 0.785 on HiDF** (n = 48) and **AUC 0.921 on 140k** (n = 300, a test split never used in training), and the share of real photographs flagged falls from 37% to **7%**. A picture unlike anything in these datasets (for example a screenshot) is answered "cannot assess" rather than guessed. These are small, face-only test sets; the result is an indicator, never a verdict, and the interface never shows a percentage.
  - **Assistant**: on 50 test questions written to avoid the entries' own words (42 on-topic, 8 off-topic, Bangla and English), the right verified answer is first for 38 and in the top three for 41; 1 of 8 off-topic questions receives an answer instead of the helplines.
  - **Tracing**: automated tests cover matching, Telegram "forwarded from", refused private addresses (localhost, LAN, cloud metadata) and the rule that no ML runs on Telegram pictures; a live check on public pages found the same picture at fingerprint distance 0 and correctly reported no match elsewhere.
- **2027**: build a consented and synthetic evaluation set of South Asian faces with an ethics review; report false-positive and false-negative rates by skin-tone band and gender; do not ship a detector whose results on this set are near chance, and say so in the interface [22][23].
- **Governance**: a model card, version log and a monthly review of complaints about any AI output (classifier, matcher, assistant).

### 15.5 Human oversight

Every legal claim is lawyer-reviewed; every counselling sentence is psychosocial-reviewed; every court-oriented analysis is by a human expert (PCA s.7, CSA s.44, Evidence s.45A) [3][4][5]. Every knowledge-base entry the assistant can show carries a source, an owner and a "last verified" date.

### 15.6 Safeguards (the commitments of the selected concept)

| Safeguard | How DeepTrace implements it | Tag |
|---|---|---|
| Pseudonymous identifiers; **no mandatory** legal name, ID, gender marker or precise location | Case code plus PIN; no such fields exist | [P] |
| Encryption, restricted access, session expiry and **user-controlled deletion** | PIN-derived key; auto-lock after 2 minutes; configurable deletion policy; delete-all | [P] |
| No use of private-account data or IP addresses for deanonymisation | Only public details the survivor provides; no IP logging in the app; server access logs off for a pilot | [P] design; [R] pilot config |
| **No unauthorised scraping** | Discovery limited to the authorised collection, survivor-given links and the posts they name as sources; no crawling or index; optional web search only with its own consent [42][47] | [P] |
| **Selective sharing with preview and a redaction step** before export | Select evidence, redaction review (FR-7.5), preview | [P] |
| **Explicit consent** before sharing | Consent screen naming recipient and contents (FR-8.2, FR-7.7) | [P] |
| No automatic reporting, accusations, retaliatory contact or notification of alleged perpetrators | Stated non-features; the survivor sends everything themselves | [P] |
| **No training on survivor material** without separate explicit consent | Models are pretrained or recalibrated only on public research datasets [44][45]; the recalibration tool cannot read case data; any future consent is separate and revocable | [P] |
| AI guidance grounded in verified resources; **no fabricated legal or emergency advice** | Retrieval-only assistant with sources; helplines from the verified directory only | [P] |
| Fictional data only; legal review before deployment | Demo uses fictional non-explicit images and simulated posts; Appendix A | [P] |

---

## 16. Market demand

### 16.1 Who needs it, who pays, and how we know

DeepTrace has a **dual market**: the people who *use* it (survivors, never charged) and the institutions that *pay* because the law or their mission obliges them to help. This is the same split that keeps Amader Kotha running: brand subscriptions pay, workers call free [25].

| Segment | Need | Why they would pay or fund | Hard evidence | Size (our arithmetic, labelled) |
|---|---|---|---|---|
| **S1 Survivors and families** (free) | Safe, private first steps | Not a payer | 8.3% lifetime and 5.2% past-year TFGBV; 16% at ages 20-24; 48.5% know where to report [1]; PCSW approached by 60,808 women [13] | About 16,000 women a year approach PCSW alone (Section 3.2) |
| **S2 Universities** | A structured, private intake and reporting route for online cases, as the 2009 High Court guideline requires committees [10] | Compliance and reputation; UGC enforcement; UGC-UN Women MoU covers BRUR, SUST, KU, DIU, AIUB (EU-funded ESGBV with ASK) [10] | 45 public and 97 private universities have committees out of ~55 public and ~114 private [10] | ~169 universities; **142 have committees (about 84%)**: the serviceable base. A first-wave target is the 5 MoU universities |
| **S3 RMG factories and brands** | A silent, text-first channel; documentation under the Labour Ordinance and C190 [11] | ILO C190 ratified 20 Nov 2025; employer duty s.332; fine Tk 20-50k under s.307A; committee under r.361Ka [11] | Harassment is under-reported and higher in factories with no cell; Amader Kotha has 233k+ calls from 1,000+ factories, brand-funded; ~60% of callers are men while 53-60% of the workforce are women [17][25] | ~3.3M workers, ~52% women, which is about **1.7M women** (our arithmetic) |
| **S4 NGOs, legal aid and case-management organisations** | Digital intake, structured packs, outcome data | Donor-funded line items; save caseworker time | Intake at the Cyber Support for Women and Children coalition and similar services is, as far as we know, manual (ASSUMPTION; to confirm with partners) | Number of organisations not established; to be mapped in Q1 2027 |
| **S5 Mobile financial services and telcos (CSR or fraud prevention)** | Sextortion often ends in payments | Fraud loss and trust; telco CSR is a named funding source [32] | bKash 83M customers; 81,423 payment-fraud cases in 2025 [16] | ASSUMPTION: some sextortion payments flow through MFS; not quantified |
| **S6 Insurers and employers' benefit programmes** | Bundled safety | Precedent: Green Delta's Nibedita insurer-bundled safety [31] | One precedent | Exploratory only |
| **S7 Funders and policymakers** | Evidence on what works | Mission | ICT Division Startup Grant (up to Tk 50 lakh); Numun Fund ($10-100k); UN Women/EU ESGBV calls; UNDP [32] | Grants, not market |

### 16.2 What we do not yet know

We state this plainly because the organisers penalise unsubstantiated claims.

- **Willingness to pay has not been tested.** We have no signed letters of intent. Prices in Section 17.3 are hypotheses. The pilot's first deliverable is *a signed paid-licence or sponsor commitment from at least 3 institutions* (see KPIs).
- **Survivor demand is inferred** from prevalence and from the help-seeking volumes above, not from a user study of DeepTrace. We will test it with a landing page and co-design interviews through partners, never by advertising to survivors.
- **The share of sextortion that flows through mobile money** is unknown and must not be quoted.

### 16.3 Why institutional demand is plausible

1. **A legal duty exists and enforcement is rising**: the 2009 guideline, the UGC's drive that has put committees in 142 of ~169 universities, and the UGC-UN Women MoU of 27 Aug 2026 [10].
2. **A new duty is arriving in workplaces**: ILO C190 ratification and Labour Ordinance provisions [11].
3. **A new class of harm has no process**: deepfake nudification appears in CSA s.2 [3], but committees have no tool for digital evidence.
4. **A working precedent exists**: Amader Kotha's brand-funded model, running since 2014 [25].
5. **Investors back adjacent products**: Loti AI raised a $16.2M Series A in April 2025 and offers a free consumer tier [24]. We cite this as evidence of global demand for likeness protection, **not** as a Bangladeshi revenue forecast.

### 16.4 Competitive position

| Threat | Response |
|---|---|
| Platforms (Meta, Google) improve their own tools | They are adding hash sharing and provenance [29], which we integrate. They will not build Bangladesh legal routing, PCSW/NLASO referral or outcome tracking for a market this size |
| StopNCII adds Bangla | We would integrate; our value is routing, evidence and outcomes, which hashing alone does not provide [19] |
| A government app | MoWCA's Joy vanished and 600+ government apps have disappeared since 2013 [27]. We offer to be the open-source, partner-hosted layer government can adopt |
| NGOs build their own | Our licence is cheaper than building; we offer the open code |
| Enterprise detectors enter | Not survivor-facing; detection is one of our layers, not the whole product, and is joined to discovery, routing and follow-up [23][24] |

**Moats** (real, not marketing): (1) a lawyer-signed, versioned rule table; (2) a verified directory; (3) trusted partner relationships; (4) the only outcome dataset on takedown and referral in Bangladesh; (5) survivor trust, earned by design and audit; (6) a curated, verified knowledge base of Bangladeshi reporting procedures behind the assistant.

---

## 17. Business model, go-to-market and marketing strategy

### 17.1 Model: "free for survivors, paid by institutions, funded to scale"

| Revenue line | Who pays | What they get | Status |
|---|---|---|---|
| **Institutional licence** | University, factory or brand, NGO | Workbench, hand-over inbox, anonymised dashboard, training, local-language support, yearly legal-content updates | Hypothesis |
| **Sponsor programme** | RMG brands, telco or MFS CSR | Funds free access for a named population (for example, a factory cluster or a campus group), with anonymised reporting | Hypothesis |
| **Grants** | ICT Division, Numun, UN Women/EU, UNDP [32] | Build and expand | Applications planned |
| **Training and compliance services** | Same institutions | Workshops for committees on handling digital evidence | Hypothesis |
| **Never** | Survivors; advertisers; sale of data | | Principle |

The model combines earned revenue with philanthropy, as Thorn's Safer does [31].

**Model type.** DeepTrace is a **social intermediary** (a hybrid social enterprise) with a mostly **B2B2C** shape: the people who benefit (survivors) are not the people who pay (institutions, sponsors and funders), so essential help stays free [52]. Social activities (survivor support, referral partnerships, safeguarding) and commercial activities (software, institutional sales, support) are run and costed separately, which raises costs and is why recurring licences matter.

**Value unit.** One **completed survivor-support interaction**: a sealed record, a legal route, or a consented referral that the survivor confirms helped (the outcome tracking of Section 10.5 counts it). This is what licences, sponsors and grants pay for, and what we report.

**Filter and rules for partners.** Partners join only after a check of competence, credibility, safeguarding practice, confidentiality and capacity (Section 10.6). Rules for everyone: survivor consent, data minimisation, role-based access, informed referrals, and no identifiable data shared without a lawful basis (Section 9.6).

**More sponsor and partner groups (team research note, policy bases to verify)** [52]

| Group | They get | We get | Why they may join |
|---|---|---|---|
| **Banks and financial institutions** | Staff digital-safety support; a measurable gender and CSR programme | CSR sponsorship, funded awareness | Bangladesh Bank's sustainable-finance and gender-inclusion priorities; sextortion often ends in a payment (16236) |
| **Insurers** (for example Green Delta, MetLife, Guardian Life) | Employee safety and digital-risk awareness; referral routes in their women's programmes | Sponsorship, pilot funding | ESG and customer trust; Green Delta's Nibedita already serves women [31] |
| **Telecom operators** (Grameenphone, Robi, Banglalink) | Online-safety campaigns and user education | Sponsorship, **distribution** (reaching users), campaign funding | Their online-safety and women's digital-inclusion commitments |
| **Government programmes** (MoWCA, ICT Division, Ministry of Labour, NLASO) | A working referral service and outcome data | Innovation grants, pilots, later procurement | National Action Plan to Prevent Violence Against Women and Children (2018-2030); ICT innovation funds |
| **Development partners** (UN Women, UNDP, UNFPA, UNICEF, ILO, EU, World Bank, ADB, Global Affairs Canada, SDC) | A local implementation partner with outcome data | Grants, technical help, implementation contracts | SDG 5, ending violence against women, child online protection, decent work |
| **White-label and API** (later, after the pilot and a privacy review) | Secure intake, referral management or evidence guidance inside their own service | Licence, maintenance and API fees | Faster and cheaper than building; never a sale of data |

Two cautions. **ILO C190 and the 2009 guideline give institutions a reason to act; neither obliges anyone to buy a platform.** And **no partner or sponsor has signed** (Section 17.3 prices are hypotheses).

**Running cost of the optional AI answer (Law-Mate and the in-app assistant).** With Claude Haiku 5.5 at USD 0.10 per million input tokens, USD 0.01 for cached input and USD 0.50 per million output tokens, a typical answer costs about USD 0.0005 to 0.002 (measured about USD 0.0008 in the demo); 10,000 answers cost roughly USD 8. A public site must not let a shared key run up a bill, so the cost is capped by design:
- **The key never reaches the browser.** It lives only on the server; the browser calls our API, which decides whether to call the model.
- **AI is off by default.** The free local search (multilingual-e5 on our server, no per-question cost) always answers with the law sections and checked steps; the AI writes a summary only when the person switches it on, for that one question.
- **Cheapest fit-for-purpose model, short answers:** Haiku, thinking off, low effort, a 1,500-token answer limit, a 500-character question, earlier turns trimmed.
- **Caching:** the law text is a cached prefix (1-hour cache, cutting input cost by about 90 percent), and an identical question is answered from an exact-match cache keyed by a hash (the question is not kept). A cache by similar meaning was tested and rejected: "a man shares my photo" and "a woman shares my photo" score 0.98 alike, yet the CSA s.25 penalty differs by who was harmed [3].
- **Hard limits:** 8 AI answers per visitor per 10 minutes (a salted hash of the address, held in memory only), 20 a minute for the whole server, and a daily budget (default USD 2, about 2,500 answers) after which the AI switch disappears and search continues.
- **At deployment:** a bot challenge and rate rules at the network edge, and institution-funded keys (the B2B2C model above) so partner traffic is billed to the partner. ESTIMATE, to measure in the pilot.

### 17.2 Marketing strategy: how we "sell" a tool that survivors must trust

**Principle.** We do not market *to* survivors in public channels in a way that could expose them or exploit distress. We build **trust through trusted messengers** and sell *to institutions*.

**Positioning statement.** *For survivors of image-based abuse in Bangladesh, DeepTrace is the private, Bangla step-by-step service that keeps proof safe, finds where it has spread, shows the right legal route and follows up, unlike a hash tool or a detector that stops after one step.*

**Brand.** Calm, non-clinical, non-militant. Neutral icon and name option. Tagline in Bangla: "আপনার প্রমাণ, আপনার সিদ্ধান্ত" ("Your evidence, your decision"). Draft for native-speaker review.

| Audience | Message | Channel | Proof we will bring | KPI |
|---|---|---|---|---|
| **University committees and registrars** | "Meet your 2009 guideline duty for online cases, privately and with low effort" | Direct meetings via UGC and the MoU universities; one-page compliance mapping; demo | Sample pack, DPIA summary, audit summary | Pilot agreements; paid licences |
| **RMG compliance leads and brands** | "A silent, text-first channel that reaches women, with C190-ready reporting" | Phulki / Amader Kotha contacts; sustainability and compliance forums | Pilot design with an anonymised dashboard | Sponsor commitments |
| **NGOs, legal-aid and PCSW** | "Better prepared cases; no repeated stories" | Working sessions; shared pack format | A pack they sign off | Partner "usable" rate |
| **Trusted messengers to survivors** (counsellors, teachers, student welfare officers, caseworkers, union-level workers) | "Give them this link when someone tells you" | Workshops, posters with QR codes, **a one-page how-to for helpers** | Helper guide; family card | Referrals via helpers |
| **General public (awareness, not acquisition)** | "Whether the picture is real or fake, it is not your fault, and there are routes" | Social posts by partners; campus events; short videos in Bangla; 16 Days of Activism timing | Content reviewed by the SRHR lead | Reach (not downloads) |
| **Funders and policymakers** | "Outcome data that nobody else publishes" | Briefings; open data note | Outcome dashboard | Grant awards |
| **Media** | A responsible story, no survivor identification | Press kit with reporting guidelines | | Coverage with safe messaging |

**What we will not do.** No ad targeting of people searching for help; no testimonials without informed consent and ethical review; no survivor stories as promotional content; no "scare" marketing about deepfakes.

**Funnel for institutions.** Awareness (event or referral) → demo → co-design workshop → **free 90-day pilot (one campus or one factory cluster)** → review with agreed KPIs → paid licence or sponsor agreement.

### 17.3 Pricing hypotheses (all ASSUMPTIONS to test)

| Offer | Price (hypothesis) | Basis |
|---|---|---|
| University pilot | Free for 90 days | Build trust and evidence |
| University licence | Tk 1.5 lakh per year (ASSUMPTION) | Below the cost of one trained staff month, including training |
| NGO / legal-aid licence | Tk 1.0 lakh per year (ASSUMPTION) | Donor-fundable line item |
| RMG sponsor programme | Tk 10 lakh per year per programme (ASSUMPTION) | Modelled on brand subscription for a worker channel [25] |
| Survivor | Free, always | Principle |

### 17.4 Go-to-market stages

| Stage | When | Goal | Exit criterion |
|---|---|---|---|
| **0 Prototype and credibility** | to 14 Dec 2026 | Win the room; make the prototype and the legal map credible | Mentors and jury feedback captured; at least 3 partner conversations booked |
| **1 Co-design and compliance** | Jan-Mar 2027 | Partner lawyer and psychosocial reviews; survivor advisory group; DPIA; security audit; PCSW and NLASO format sessions | Rule table signed; audit passed; advisory sign-off |
| **2 Closed pilots** | Apr-Sep 2027 | 1-2 university campuses (candidate: the UGC-UN Women MoU universities), 1 NGO, 1 factory cluster | Pilot KPIs (Section 19) reported; at least 3 institutions sign paid or sponsor commitments |
| **3 Early scale** | Oct 2027-2028 | 10 universities, 4 NGOs, 1 RMG sponsor programme (base case) | Earned revenue covers at least 40% of operating cost (O9) |
| **4 Regional adaptation** | 2029 | Open-source adaptation to another South Asian country (law and language swapped) | One external deployment |

### 17.5 Market size (our arithmetic from cited figures; ESTIMATES, not forecasts)

| Layer | Definition | Size | Source |
|---|---|---|---|
| **People affected (TAM, users)** | Women with technology access who report lifetime TFGBV (8.3%), plus men, boys and gender-diverse survivors not in that survey | A national population in the millions; not computed further because the survey base is women with technology access [1] | [1][16] |
| **Serviceable users (pilot reach)** | Students in pilot universities; workers in pilot factory clusters | Set by each pilot; ~1.7M women work in RMG (our arithmetic: ~3.3M x ~52%) | [17] |
| **Institutional market (SAM, revenue)** | 142 universities with harassment committees x Tk 1.5 lakh licence | **About Tk 213 lakh a year** if every committee licensed (our arithmetic; an upper bound) | [10] |
| **Additional segments** | NGOs and legal aid (count to map in Q1 2027); RMG sponsor programmes (Tk 10 lakh each, hypothesis); MFS and telco CSR; insurers | Not sized: no defensible count yet (Section 16.2) | [25][31][32] |
| **Obtainable (SOM, year 2 base case)** | 10 universities, 4 NGOs, 1 RMG programme | **Tk 29 lakh a year** (Section 18.3) | ESTIMATE |

The point of this table is scale, not hype: even a small share of institutions that already carry a legal duty covers DeepTrace's running cost (Section 18.7).

### 17.6 Why an institution would buy DeepTrace

Each buyer has a duty, a pain and a measurable gain. We sell to that, never to survivors' distress.

| Buyer | Their duty or mission | Their pain today | What they buy | Why it is worth paying for |
|---|---|---|---|---|
| **Universities and complaint committees** | 2009 High Court guideline; UGC enforcement; UGC-UN Women MoU [10] | Online image cases arrive as screenshots on phones; no lawful way to keep evidence (PCA s.4 [4]); no procedure; reputational risk | Licence: survivor app for students, committee inbox, redacted evidence reports, anonymised statistics for the UGC, training | A compliant digital-evidence procedure for about the cost of one staff month (hypothesis, Section 17.3); avoids storing pornography by mistake; shows the UGC a working mechanism |
| **RMG factories and brands** | ILO C190 (ratified 2025); Labour Ordinance s.332 duty, s.307A fine Tk 20-50k; r.361Ka committee [11] | Women under-use voice helplines (about 60% of Amader Kotha callers are men [25]); harassment under-reported [17] | Sponsor programme: free survivor access for a factory cluster, anonymised C190-ready reporting | Reaches women privately; evidence of a functioning channel for buyers' compliance audits |
| **NGOs and legal-aid providers** | Case management; donor reporting | Repeated intake interviews; incomplete evidence; no outcome data for donors | Licence: hand-over inbox, structured packs, outcome dashboard, and later a **partner-hosted AI analysis and discovery node** under agreement | Saves caseworker time (to be measured in the pilot, Section 18.4); donor-ready outcome data nobody else has [19] |
| **PCSW and police** (partner, not a buyer) | Receive complaints | Complaints without links, times or hashes | Free access to packs survivors choose to send | Better-prepared cases [13] |
| **MFS providers and telcos (CSR)** | Fraud prevention; CSR | Sextortion payments and customer harm [16] | Sponsorship of free access and awareness | Visible, measurable CSR in a high-concern area |
| **Funders** | Impact | Hard to see outcomes in GBV tech | Grants tied to the outcome dataset | Measurable outcomes and an open-source public good [32] |

**The cost of doing nothing**, for a buyer: a legal duty without a procedure; the risk of staff storing explicit images on office phones; cases that fail for weak evidence; and no data to show regulators, donors or buyers that the duty is being met [4][10][11].

### 17.7 Why someone would invest in DeepTrace

**The investment case in six points.**

1. **A large, urgent, growing problem.** Generative AI made sexual deepfakes cheap [29]; Bangladesh's own cases include Telegram rings selling images of students [36][37] and deepfake campaigns against activists [15].
2. **Timing.** The Cyber Suraksha Act 2026 created the offence [3]; ILO C190 and the UGC-UN Women MoU created institutional duties [10][11]; global rules are converging on fast removal [21]. Demand for a compliant procedure is arriving now.
3. **A proven local business model.** Institutions pay and the people who need help use it free: the Amader Kotha model, running since 2014 [25], and Thorn's earned-plus-philanthropic model [31].
4. **Low marginal cost.** No images are stored, so hosting barely grows with users (Section 18.4); each extra licence above break-even is mostly surplus (Section 18.7).
5. **Defensible assets.** A lawyer-signed rules table, a verified directory and knowledge base, an authorised discovery collection and partner agreements, and the only Bangladeshi outcome dataset on removal and referral (Section 16.4). These take time and trust to copy.
6. **Global relevance.** Investors already fund likeness protection (Loti AI, $16.2M Series A [24]); DeepTrace is a survivor-first, law-adaptable model for South Asia (Section 19.3).

**What we are asking for, and what it buys (ESTIMATES).**

| Ask | Amount | Use of funds | Milestones it unlocks |
|---|---|---|---|
| Year-1 pilot funding (grant or impact investment) | **Tk 32.5 lakh** (lean Tk 15 lakh) | Team stipends 46%; legal, DPIA and audit 14%; survivor advisory and psychosocial review 9%; local evaluation dataset 6%; training and launch 8%; hosting 5%; entity and contingency 12% (Section 18.2) | Signed rule table; audit passed; 2-4 pilots running; first outcome report; 3 paid or sponsor commitments |
| Year-2 bridge (conservative case only) | Up to Tk 24.5 lakh | Cover the gap if earned revenue is below target (Section 18.3) | Earned revenue at 40% or more of cost (O9) |

**What an investor gets back.** DeepTrace is a social enterprise, so the return is **impact plus sustainability**, not dividends from survivors: measurable outcomes (Section 19.2), an open-source public good that outlives the grant, a reserve so the service cannot vanish (Section 18.7), and a credible path to covering its own costs. For impact investors and CSR programmes the return is reported against the KPIs in Section 19.2. We do not offer equity returns from survivor data or advertising, ever.

**Key risks an investor should weigh**, and our mitigation: willingness to pay is untested (pilot converts 3 institutions before scale); partner dependence (multiple partners per route); legal change (versioned rules, counsel on retainer); AI limits (indicators only; product works without the classifier). Full register: Section 22.

### 17.8 Offers and product tiers

| Offer | For | Includes | Price (hypothesis) |
|---|---|---|---|
| **Survivor app** | Anyone affected | Everything a survivor uses, including AI assessment, Find copies, assistant, emergency window, pack, hand-over | **Free, always** |
| **Campus licence** | University committee | Student access, committee inbox, anonymised statistics, training | Tk 1.5 lakh/year (90-day free pilot) |
| **Partner licence** | NGO or legal aid | Hand-over inbox, packs, outcome dashboard | Tk 1.0 lakh/year |
| **Sponsor programme** | RMG brand, telco, MFS | Free access for a named population; anonymised reporting | Tk 10 lakh/year per programme |
| **Partner analysis node** [R] | Large NGO or authorised body | Partner-hosted AI analysis and discovery under agreement and counsel review (AD-1) | To be priced after the pilot |
| **Training and compliance workshops** | Committees, HR, NGO staff | Handling digital evidence lawfully; trauma-informed response | Per workshop (to be priced) |

### 17.9 Twelve-month marketing and sales plan (2027)

| Months | Marketing (trust and awareness) | Sales and partnerships | Metric |
|---|---|---|---|
| **Jan-Mar** | Bangla explainer content reviewed by the SRHR lead; helper guide; campus-safe messaging kit | Briefings with UGC focal points and the 5 MoU universities [10]; PCSW and NLASO pack-format sessions; Phulki / Amader Kotha introduction [25] | 3 pilot agreements signed; pack format agreed with 1 receiving body |
| **Apr-Jun** | Helper workshops on pilot campuses (counsellors, teachers, student welfare); posters with QR codes in counselling offices, not public walls | Pilot onboarding; weekly check-ins with focal points; one NGO partner live | Helpers trained; referrals through helpers; partner "usable" rate |
| **Jul-Sep** | Results brief (anonymised, group size 10 or more); media kit with safe-reporting guidelines | Pilot reviews against KPIs; licence proposals; first sponsor conversation with a brand or MFS CSR team | 3 paid or sponsor commitments (go/no-go gate) |
| **Oct-Dec** | 16 Days of Activism campaign with partners (awareness, not acquisition); open-source release note | Second-wave universities via UGC; grant applications [32]; regional conversations | Earned revenue pipeline toward O9 |

**Sales playbook.** (1) Lead with the buyer's duty and a one-page compliance map; (2) demo on fictional data; (3) co-design workshop with the committee or welfare team; (4) free 90-day pilot with agreed KPIs; (5) review and convert to licence or sponsorship. **Partnership rules:** no exclusivity that would block another survivor service; partners never see survivor data beyond what the survivor hands over.

**Marketing budget (year 1, ESTIMATE).** About Tk 2.5 lakh within the training and launch line (Section 18.2): helper workshops, printed QR materials for counselling offices, content production in Bangla, and the results brief. No paid advertising aimed at survivors.

**Messaging pillars.** *Private* (no name, no image stored, quick exit) · *Honest* (an indicator, not a verdict) · *Practical* (find it, keep proof, act today) · *Not your fault* · *Free for survivors*.

### 17.10 SWOT

| Strengths | Weaknesses |
|---|---|
| Combined detection, discovery and response; law-aware design; image-free evidence; Bangla-first; working prototype with safety tests | Student team; no signed partners yet; willingness to pay untested; AI not yet calibrated on South Asian data |
| **Opportunities** | **Threats** |
| New CSA offences [3]; ILO C190 and UGC-UN Women MoU [10][11]; global fast-removal rules [21]; donor focus on TFGBV [32] | Partner non-response; platform policy changes; legal amendments [15]; a well-funded competitor; misuse attempts (Section 22) |

### 17.11 Why this is defensible against "student projects end"

We copy what worked: Amader Kotha's institution-pays model, Thorn's earned plus philanthropic funding, and a design that survives the founders' departure (Section 18.5) [25][27][31].

---

## 18. Sustainability and budget

### 18.1 Sustainability principles (from the evidence on dead apps)

DocuSAFE stopped on 1 Oct 2023; Joy vanished; 19 of 41 GBV apps are inaccessible; many had weak security [27]. We respond with five commitments.

1. **No app-store dependency**: a web app works whatever a store policy says.
2. **Institutional hosting**: by pilot's end the service can be hosted by a partner NGO or university.
3. **Open-source code** with documentation, so any trusted organisation can run it.
4. **Data portability**: survivors can export and delete; institutions can export their case metadata.
5. **Funded operations before launch**: no public launch until 12 months of operating cost are committed (ESTIMATE) or the service has an agreed wind-down plan.

### 18.2 Year-1 budget (2027, pilot year) — ESTIMATE, in Tk lakh

| Line | Basis (ASSUMPTION) | Tk lakh |
|---|---|---|
| Core team stipends | 5 people × Tk 25,000 × 12 months | 15.0 |
| Partner lawyer and DPIA review | Part-time counsel | 2.5 |
| Independent security audit and penetration test | One audit | 2.0 |
| Survivor advisory group and psychosocial reviewer | Honoraria, safe venues | 3.0 |
| Hosting, SMS or messaging, domain | Bangladesh-hosted | 1.5 |
| Local evaluation dataset (consented or synthetic) and annotators | With ethics review | 2.0 |
| Training materials, helper guide, launch workshops | Campus pilots | 2.5 |
| Entity registration, accounting, insurance | | 1.0 |
| Contingency (10% of above) | | 3.0 |
| **Total** | | **32.5** |

**Lean version (if funding is partial): about Tk 15 lakh** (3 part-time team members at Tk 15,000 × 12 = 5.4; counsel 2.5; audit 2.0; advisory 2.0; hosting 1.0; outreach 1.0; contingency 1.4), with the audit and DPIA protected. The ICT Division Startup Grant (up to Tk 50 lakh) alone could cover the full budget, **but we assume no award**.

### 18.3 Year-2 operating cost and revenue scenarios — ESTIMATE, in Tk lakh

**Run cost in 2028** (3 salaried staff at Tk 50,000 × 12 = 18.0; hosting 2.0; annual audit 2.0; legal and DPIA upkeep 1.5; directory verification and advisory 3.0; training and outreach 4.0; 10% contingency 3.1) is about **Tk 34 lakh**.

| Scenario | Universities @1.5 | NGOs @1.0 | RMG programmes @10 | Earned total | Share of Tk 34 lakh | Grants needed |
|---|---|---|---|---|---|---|
| Conservative | 5 = 7.5 | 2 = 2.0 | 0 | 9.5 | 28% | 24.5 |
| Base | 10 = 15.0 | 4 = 4.0 | 1 = 10.0 | 29.0 | 85% | 5.0 |
| Stretch | 20 = 30.0 | 6 = 6.0 | 2 = 20.0 | 56.0 | 165% (surplus funds free services) | 0 |

The **conservative case misses our 40% earned-revenue target (O9)**; we say so and plan a grant bridge. 10 universities is about 7% of the 142 with committees.

### 18.4 Unit economics (indicative)

At the base case, an institution pays Tk 1.5 lakh per year; marginal hosting cost is a small fraction because there are no images to store (no storage or egress for media). Customer acquisition is mostly time spent with partners rather than paid advertising. **We have not measured support effort**; it is the key unknown the pilot must measure (hours of caseworker or committee time saved per case).

### 18.5 Exit and continuity plan ("if we disappear")

| Trigger | Action |
|---|---|
| Team capacity falls | Hand maintenance to a partner NGO or university lab; documentation and runbook ready |
| Funding gap of 3 months | Move to the lean configuration; pause new institutions; keep survivor service live |
| Wind-down | 90 days' notice; survivors export their sealed records; partners export metadata; data deleted on schedule; domain and keys held in escrow by a named partner (ASSUMPTION) |
| Legal change | Rule table and cards are versioned; stale cards are flagged; legal reviewer on retainer |

### 18.6 Governance

A small **advisory board** (a lawyer, a psychosocial practitioner, a survivor-advocacy representative and a technologist; ESTIMATE of 4-5 people), a published privacy and safety policy, an annual transparency note, a code of conduct, and an incident review within 7 days of any serious safety event (O10).

### 18.7 Is it profitable? Break-even, surplus and where the money goes

**Our answer.** DeepTrace is designed as a **social enterprise**: it must cover its costs from earned revenue, and any surplus funds more free service, not dividends from survivors' pain. The legal form (for example a not-for-profit company) will be chosen with counsel (ASSUMPTION).

**Break-even (2028 run cost of about Tk 34 lakh, Section 18.3; all prices are hypotheses).** One mix that covers the full run cost from earned revenue:

| Customers | Price (Tk lakh/year) | Revenue (Tk lakh) |
|---|---|---|
| 2 RMG sponsor programmes | 10 | 20.0 |
| 6 universities | 1.5 | 9.0 |
| 5 NGO or legal-aid licences | 1.0 | 5.0 |
| **Total** | | **34.0 = break-even** |

That is 6 of the 142 universities with committees (about 4%) and two brand programmes, a plausible target for the second year if the pilots succeed. It is still a target, not a forecast.

**Margin on each extra customer (indicative).** No images are stored, so hosting barely grows with customers. If one extra institution needs about Tk 20,000 a year of support, training and hosting (ASSUMPTION; support effort is the key unknown, Section 18.4), each university licence adds about Tk 1.3 lakh and each NGO licence about Tk 0.8 lakh to cover fixed costs. Above break-even, almost all extra licence revenue is surplus.

**Scenarios, from Section 18.3:** conservative, Tk 9.5 lakh earned (28% of costs, a grant bridge is needed); base, Tk 29 lakh (85%); stretch, Tk 56 lakh, a **surplus of about Tk 22 lakh**.

**Where any surplus goes, in this order:**
1. A reserve of six months' running costs (about Tk 17 lakh), so the service cannot vanish overnight like Joy or DocuSAFE [27].
2. Free licences for institutions that cannot pay: rural colleges, union-level NGOs, small factories.
3. Safety work that grants rarely fund: security audits, the local calibration dataset, legal-content updates.
4. Regional adaptation (2029 roadmap), offered to partners in other countries as paid implementation projects (hypothesis).

**What we will never monetise:** survivors; survivor data; advertising; selling or sharing case data with anyone; "premium" safety features. These are written into the governance rules (Section 18.6).

---

## 19. Impact and outcome analysis

### 19.1 Theory of change

```
PROBLEM  ─────────────────────────────────────────────────────────────────────────►
Survivors do not know where to go (48.5% know; 12% know 109) → proof lost or disputed →
reporting fails or is delayed → shame, retaliation and harm persist → perpetrators act freely

INPUTS     : lawyer-signed rules table · hash-first PWA · verified directory · partner network · funding
ACTIVITIES : safe entry · emergency window · seal evidence · AI assessment · find copies · source graph · response assistant · legal information · routing · redacted export · warm hand-over · check-ins · institution workbench
OUTPUTS    : sealed records · evidence packs · hand-overs · escalation timelines · anonymised dashboards
OUTCOMES   : faster first help · stronger and accepted evidence · fewer drop-outs · more removals · more survivor control
IMPACT     : fewer survivors harmed or silenced · institutions able to respond · policy informed by outcome data
ASSUMPTIONS: partners respond · platforms act on well-prepared reports · survivors trust the tool · law stays workable
```

### 19.2 KPIs, with baselines and targets

All "target" values are **accountability targets for the pilot, not claims of results**. Baselines are from sources or marked "not available".

| Level | Indicator | Baseline | Pilot target | Method |
|---|---|---|---|---|
| Output | Sealed records created | 0 | Reported, no target (avoid pressure to inflate) | App aggregate |
| Output | Packs generated; hand-overs made | 0 | Reported | App aggregate |
| Output | Related copies found and added to cases by survivors (Find copies) | 0 | Reported | App aggregate |
| Output | Copies observed on approved sources and accepted by survivors (exposure intelligence); median time from first observed to not found | 0; n/a | Reported, always with its denominator (copies checked), never as a share of the internet (ASSUMPTION: no target until the pilot baseline) | App aggregate |
| Process | Median time to action plan (S0-S7) | n/a | 10 minutes or less | Usability and app timing |
| Process | Partner acknowledgement within the agreed time | n/a | 70% or more | Partner log |
| Outcome (access) | Share of users who name a correct next step after using the app | 48.5% of women know where to report [1] (general population) | Higher than 48.5% among users (pilot survey; not directly comparable) | Optional exit question |
| Outcome (evidence) | Packs accepted without re-work | n/a | 80% or more | Partner feedback |
| Outcome (removal) | Time to removal by platform, reported by survivors | StopNCII publishes none [19] | Publish median and range at group size of 10 or more | Survivor-reported |
| Outcome (agency) | Self-rated control, before and after | n/a | Up 1 point on a 5-point scale | Optional survey |
| Outcome (follow-through) | Survivors who proceed to the next step after the plan | 13% take legal action among non-partner survivors [1] (not directly comparable) | Document and report | Check-in |
| Outcome (safety) | Serious safety incidents attributable to the app | n/a | 0 | Incident log |
| Impact (system) | Institutions with a written digital-evidence procedure | n/a | 3 or more signed pilots | Partner records |
| Impact (policy) | Anonymised outcome report shared with PCSW, UGC and funders | none | 1 report in 6 months | Publication |
| Sustainability | Share of operating cost covered by earned revenue | 0 | at least 40% by end of year 2 | Accounts |

### 19.3 Significance: why it matters

| Level | Significance |
|---|---|
| **Individual** | Moves a survivor from panic to a concrete plan within minutes; shows where the content has spread, including edited copies; evidence not lost; no repeated retelling; control restored |
| **Family and community** | The family card replaces "is it real?" with "it is a crime to do this to you", reducing blame |
| **Institutional** | Committees, factories and NGOs get a lawful, consistent digital-evidence procedure |
| **National** | Gives the Cyber Suraksha Act's s.2 and s.25 a usable workflow; creates the missing outcome data on takedown and referral; supports the UGC and ILO C190 agendas [3][10][11]; helps clear a justice pipeline with 5,818 pending cyber-tribunal cases by making complaints better prepared [14] (**we do not claim a measurable reduction**) |
| **International** | A model that is law-adaptable: the same architecture (hash-first, rules table, escalation ladder, outcome tracking) aligns with the US TAKE IT DOWN Act's 48-hour removal, UK DUAA s.138, EU AI Act Art.50 and Australia's 24-hour scheme [21]; Pakistan's DRF helpline (3,012 cases in 2025) shows regional demand [20]; open-source release for South Asia; outcome data complements StopNCII [19] |
| **Normative** | Contributes to SDG 5 (gender equality) and SDG 16 (access to justice) (general reference) and CEDAW General Recommendation 35 on gender-based violence [34] |

### 19.4 Impact estimation, honestly

We do **not** forecast the number of lives changed. Instead we offer a *conditional illustration*: if one pilot university receives even a small number of online image-abuse cases per year, each case that reaches an accepted pack and a warm referral replaces what is today a manual, repeated retelling. The pilot measures this. Anything more precise would be an unsubstantiated claim.

### 19.5 How much difference it makes to a survivor (before and after)

| Moment | Today, without DeepTrace | With DeepTrace | Why it matters |
|---|---|---|---|
| **First minutes** | Panic; searching the web; may pay a sextortionist | Emergency window if in danger; a calm plan in about ten minutes (O3); "do not pay" script | Prevents escalation and payment [33] |
| **Is it manipulated?** | Family and officials demand proof it is fake | An indicator with reasons, and the law card that says it is an offence either way [3] | Moves the burden off the survivor |
| **Where is it?** | Scrolls through groups and channels, re-exposed to the material each time | Find copies and source graph show copies, including edited ones, from a blurred view | Fewer exposures; nothing missed in reports |
| **Proof** | Random screenshots, lost when posts vanish; risk of storing explicit files | Sealed fingerprints, times and links; nothing explicit stored [4] | Evidence survives deletion; no legal exposure |
| **Reporting** | One platform, one message at a time; wrong categories | Platform-specific report text and categories from the assistant | Higher chance of action [28] |
| **Help** | Goes office to office, retelling each time; may be pushed to mediation | One warm hand-over with a redacted pack; R10 blocks mediation [7] | Tells the story once |
| **Afterwards** | Nobody checks; if it resurfaces, starts from zero | Check-ins, escalation ladder, opt-in monitoring | Someone follows up; no restart |
| **Identity** | Must give name, sometimes gender; fears exposure | Pseudonymous; never asks gender; redaction before export | Safe to seek help |

**Depth and breadth.** Depth: for one survivor, the change is from isolated, repeated exposure to a controlled, documented response. Breadth: every institution that adopts DeepTrace extends the same procedure to everyone it serves, and the outcome data improves the system for survivors who never use the app. We will measure both through the KPIs in Section 19.2 rather than claim them in advance.

### 19.6 Measurement ethics

Survivor data is never used for evaluation without opt-in. Reports show groups of 10 or more. Surveys are optional and short. Partners see only aggregate results. An ethics review precedes any survey of real survivors. Attribution is cautious: DeepTrace contributes to outcomes but does not claim sole credit.

---

## 20. Prototype plan, timeline and the 3-hour sprint

### 20.1 What is in the prototype and what is not (A13)

| In the 14 Dec prototype [P] | Simulated [S] | Roadmap only [R] |
|---|---|---|
| Safe entry, quick exit, Bangla/English, PIN lock | Partner inbox acknowledgement | Disguised install |
| Intake and triage, child path | Check-in messages (shown on a timeline) | Helper mode |
| On-device SHA-256, pHash, nudity-blur, encrypted local store | Mock institution dashboard | Embedding search at scale (FAISS-style index) |
| Context capture, chain-of-custody log, hash receipt | | C2PA / SynthID reading |
| File-signals panel (metadata, recompression, provenance), fused with the classifier below; three states, no verdict | | Local calibration of signals |
| Re-post clustering by pHash | | Generative legal advice: **rejected by design** |
| Rules table R1-R17, legal cards, family card | | Audio read-aloud, more languages |
| Evidence pack PDF with blank s.65B(4) page | | Real partner integrations |
| Escalation ladder timeline | | Anonymised public dashboard |
| Zero-image-bytes test | | Security audit, DPIA |
| Threat intake, threat sealing, account-security checklist, preventive plan (Module B) | Platform-report status changes (templates prepared) | Automated platform reporting |
| Private account registry with four status labels (Module A) | Opt-in monitoring alert from a fictional public-post feed (Module C) | Real monitoring sources (partner hash matching; public channels after counsel review) |
| Monitoring settings: off by default, duration, pause/stop, separate from retention; link watch | | Cross-case account database: **rejected by design** |
| **AI manipulation assessment** (pretrained PyTorch classifier + OpenCV, fused with file signals; three states, band, reasons) | Authorised collection of public posts (fictional, simulated) | On-device model export; local calibration on a consented South Asian set |
| **Find copies** (pHash + embeddings) and **source graph** with handles, timestamps, similarity edges | | Partner or platform discovery sources under agreement; FAISS-scale index |
| **AI-guided response assistant** (retrieval over verified knowledge base) and **emergency window** with keyword triggers | | Voice input; more languages |
| **Exposure intelligence** (M18): source-policy registry, scans with live progress and skip reasons, candidate review, exposure map, three-time timeline, availability and came-back tracking, report status, on-demand re-checks | Fixture websites (`.test` hosts) for the allowlisted crawler; simulated platform sources; platform removal signal | Meta Graph API activation (after Meta app review), Meta Content Library via an approved partner, Telegram public channels in scans (after counsel review), scheduled opt-in monitoring with content-free notifications |
| **Redaction review** and structured export; **prevention screen** (StopNCII / Take It Down) | | Internet-wide search: **rejected by design** |

**Demo data (all fictional and non-explicit).** Six scenarios: (1) adult fake page, (2) adult real-image threat on a shared phone, (3) minor sextortion, (4) male sextortion with money demand, (5) police refuse, (6) university committee. Images are neutral stock-style placeholders or generated synthetic faces with no nudity. Nothing resembles a real person or case. The **authorised demo collection** holds fictional simulated public posts (with fictional handles and timestamps) containing resized, cropped, re-encoded and edited variants of the demo images, so discovery and the source graph can be shown honestly.

### 20.2 Eight-day build plan (Sun 6 - Mon 14 Dec 2026)

| Day | Focus | Owner(s) | Output |
|---|---|---|---|
| Sun 6 | Lock scope; repo; design tokens; rule table first draft; mentor call | All; Member 5 for rules | Scope sheet; skeleton app |
| Mon 7 | M1-M2 UI; hashing and pHash; rule-table YAML | M3 (UI), M2 (hash), M5 | S0-S4 working |
| Tue 8 | Sealing, encrypted IndexedDB, nudity check; legal cards; family card draft | M2, M3, M4 | S5 working; cards v1 |
| Wed 9 | Routing engine; escalation timeline; pack PDF (ReportLab) | M1 (backend), M2 | S7-S8 working |
| Thu 10 | Mock partner inbox and dashboard; last virtual mentoring; feedback | M1, M3 | Partner view; feedback log |
| Fri 11 | Integration; usability test with 5 reviewers (not survivors); Bangla wording review | All; M4 | Bug list; copy v2 |
| Sat 12 | Zero-image-bytes and fail-closed tests; pitch deck; scenario scripts | M2, M1, M5 | Test report; deck |
| Sun 13 | Feature freeze 18:00; rehearsals ×3; backup demo video; offline fallback | All | Frozen build |
| Mon 14 | On-site sprint and pitch | All | Final |

```
Gantt (days)       6   7   8   9  10  11  12  13  14
Scope & rules      ███ ██
Safe entry/intake      ███ ██
Hash/seal/blur         ██  ███
Routing & ladder               ███ ██
Pack PDF                       ███ ██
Partner mock                       ███ ██
Test & copy                            ███ ███
Pitch & rehearse                           ██  ███ ██
AI & discovery                                 ███ ██
Assistant/redact                               ███ ██
```

**New modules in the build.** Threat response (Module B) on Tue 8 to Wed 9 (M3 screens, M5 legal text, M4 checklist wording); account registry (Module A) on Wed 9 (M1); distribution map with link intake and Telegram report templates on Thu 10 (M2, M3); monitoring simulation and link watch (Module C) on Fri 11 (M2).

**Final 48 hours (Sat 12 - Sun 13 Dec): the selected-concept build.** AI analysis service (classifier, OpenCV, embeddings) and Find copies; source graph update; response assistant with emergency keywords and the emergency window; redaction review; prevention screen; homepage and pitch updated to A-F. Freeze stays at Sun 13 Dec 18:00.

**Drop order if we slip** (drop in this order): (1) monitoring simulation (keep the settings screen), (2) re-post clustering of the survivor's own items (Find copies covers the demo), (3) PDF variants beyond PCSW and lawyer, (4) English toggle. **Never dropped**: the emergency window, the six-step selected workflow (with the classifier falling back to "cannot assess" if the model cannot load), safe entry, hash-first sealing, threat intake with the account-security checklist, the registry status labels, the distribution map on fictional data, routing with R10, pack with blank certificate, escalation timeline, the zero-image-bytes test.

### 20.3 The 3-hour on-site sprint

| Time | Activity |
|---|---|
| 0:00-0:20 | Environment check; run all six scenarios; capture plenary and mentor feedback |
| 0:20-1:30 | **Sprint feature** chosen from pre-agreed menu: (a) a new scenario suggested by mentors, (b) institution dashboard stat, (c) audio read-aloud of S1 using the browser's speech synthesis if a Bangla voice is available, (d) helper-authorisation template for s.40, (e) a knowledge-base entry or emergency keyword suggested by mentors |
| 1:30-2:15 | Freeze; run tests; record backup video |
| 2:15-3:00 | Pitch rehearsal with Appendix B script; Q&A drill using Section 24 |

### 20.4 Roadmap

| When | Milestone |
|---|---|
| Jan-Mar 2027 | Counsel and psychosocial review; DPIA; survivor advisory group; PCSW and NLASO format sessions; partner MoUs (targets, not claims); grant applications |
| Apr-Sep 2027 | Closed pilots; security audit; first anonymised outcome report; exposure intelligence: counsel review of each source entry, Meta app review for the Graph connector, first live allowlisted websites |
| Q4 2027 | Helper mode; audio; disguised install; C2PA reading; first authorised monitoring source (partner hash matching), after counsel review; on-device classifier export; first partner discovery source under agreement |
| 2028 | Exposure intelligence: scheduled opt-in monitoring with content-free notifications; Meta Content Library through an approved research or NGO partner (if access is granted); Telegram public channels in scans if counsel clears it. Scale to base case; local calibration set; open-source release v1 |
| 2029 | Regional adaptation |

---

## 21. Team capacity

| Member | Role | What they own | Evidence of capacity (to fill with real details before submission) | Gap and plan |
|---|---|---|---|---|
| [Member 1] | Lead, CSE | Delivery, architecture, partners | [project, publication or hackathon record] | Time-box scope; daily stand-up |
| [Member 2] | AI and backend, CSE | Hashing, AI analysis (classifier, embeddings, Find copies), assistant retrieval, API, tests | [ML or backend record] | We train no model and make no detection-research claim; pretrained, openly licensed models with recorded licences |
| [Member 3] | Frontend and UX, CSE | PWA, Bangla UI, accessibility | [UI portfolio] | Co-designs with member 4 |
| [Member 4] | Gender and SRHR lead | Survivor-centred wording, inclusion, safeguarding, advisory group, the emergency keyword list and knowledge-base review | [training or fieldwork record] | Not a clinician; psychosocial partner reviews |
| [Member 5] | Law and policy lead | Rule table, legal cards, partners | [legal studies or policy record] | Student, not a practising counsel; partner lawyer signs off |

**Why this mix works:** it covers the three tasks that kill GBV tech (engineering, survivor-centred design, legal accuracy) with a named owner each. **Gaps we name**: no clinician, no practising lawyer yet, no survivor on the team, no field deployment history. The roadmap fills these through the advisory group and counsel retainer (Section 18.2). Local capacity exists at the University of Dhaka in Bangla deepfake research (BanglaFake audio dataset) [22]. Mentors from the Share-Net network provide domain guidance until 10 December.

---

## 22. Risk register

L = likelihood, I = impact (H/M/L). All ratings are our judgement.

| # | Risk | L | I | Mitigation | Owner |
|---|---|---|---|---|---|
| 1 | Storing intimate pixels contradicts PCA s.4 [4] | M | H | Hash-first; fail-closed; zero-pixel test; counsel review | M2 |
| 2 | Wrong legal route (for example into mediation) harms survivor | L | H | Rule table lawyer-signed; R10 hard-coded and tested [7] | M5 |
| 3 | Abuser accesses the phone or app | M | H | Quick exit, PIN, neutral landing, no notifications | M3 |
| 4 | Detector gives false reassurance | M | H | Three states; no "real"; signal optional; expert review [23] | M2 |
| 5 | Court rejects pack | M | M | s.65B(4) certificate by an official; expert route; honest limits [5] | M5 |
| 6 | Partner does not respond | H | M | Acknowledgement SLA; next-best route; failure log | M1 |
| 7 | Platforms ignore reports | H | M | Escalation ladder; outcome logging [28] | M1 |
| 8 | Data breach | L | H | No images; encryption; audit; breach plan [8] | M2 |
| 9 | Legal change (draft CSA amendment; PDPO sections; mediation scope) | H | M | Versioned cards; "last verified" flags; reviewer retainer [3][7][8] | M5 |
| 10 | Child data mishandled | L | H | Child path stores nothing | M4 |
| 11 | Funding gap; project dies | M | H | Institutional licences; lean mode; open source; exit plan [27] | M1 |
| 12 | Misuse by a perpetrator or false accuser | M | M | No public naming; survivor-controlled packs; no search or identification; PCA s.13 [4] | M5 |
| 13 | Survivors do not trust a student team | M | H | Partner co-branding; audits; transparency; advisory group | M4 |
| 14 | Prototype fails at demo | M | H | Offline fallback; backup video; frozen build | M1 |
| 15 | Over-claiming to the jury | M | H | Every claim cited or labelled; this document's Appendix A | All |
| 16 | Backlash on political grounds (cyber-law debate) | M | M | Scope limited to sexual image abuse; no speech complaints; no state takedown function [15] | M5 |
| 17 | Vicarious trauma in the team | M | M | Fictional data only; rotate; mentor and peer support | M4 |
| 18 | Account registry misidentifies someone or is used to accuse them | M | H | Four status labels; private to the case; no public list; no cross-case matching; PCA s.13 [4] | M5 |
| 19 | Monitoring over-promises ("we watch the whole internet") | M | H | Only authorised sources; simulation labelled [S]; limitation stated on screen and in Section 25 | M1 |
| 20 | Fetching public posts for matching creates a PCA s.4 storage risk | L | H | Link watch reads status only; partner-side matching; any fetched content hashed in memory and discarded; counsel review before any real source | M2 |
| 21 | Account-security advice goes out of date | M | M | Checklist versioned with a "last verified" date; reviewed each quarter | M4 |
| 22 | Telegram lookups breach platform terms (scraping, indexing) [42] | M | H | Link intake and case-anchored checks only; no crawling or index; counsel review; seek an arrangement with Telegram or a legally authorised partner | M5 |
| 23 | Distribution map read as proof of who created or first posted the image | M | H | Edge labels; "earliest observed", never "origin"; pack wording reviewed by a lawyer | M5 |
| 24 | A submitted link contains child sexual abuse material | L | H | Automatic stop and child path; no processing; report through PCSW and 1098 | M4 |
| 25 | Classifier score read as proof that an image is fake or authentic | M | H | Three states, band, reasons; banned words test; "indicator, not verdict" on every screen and export [23] | M2 |
| 26 | Analysis service keeps pixels | L | H | In-memory only; local or partner-hosted; zero-image-bytes test after analysis (AD-1) | M2 |
| 27 | Embedding match is wrong or misses an edited copy | M | M | Potential-match wording; survivor confirms; pHash and embedding both shown; no accuracy claim | M2 |
| 28 | Assistant misses an emergency or gives outdated steps | M | H | Reviewed keyword list with tests; helplines as fallback; knowledge base versioned with "last verified" dates | M4 |
| 29 | Model licence or provenance problem | L | M | Openly licensed pretrained models only; licence and model card recorded (Appendix A) | M2 |
| 30 | A connector reads a source outside its permission (terms change, robots.txt change, access revoked) | M | H | Source-policy registry denies by default, records basis, approver and review date; decision log; automatic suspension after blocks; counsel review before any source goes live | M5 |
| 31 | A false candidate is accepted and becomes "earliest observed" on the map | M | M | Candidates are never added automatically; match basis and band shown; survivor can reject or undo; "earliest observed" never means creator | M2 |
| 32 | Server-side case data (fingerprints, URLs) is breached | L | H | No image bytes; case key never stored (hash only); case deletion removes all rows; minimal fields; security audit | M2 |
| 33 | Meta or another platform refuses or delays API access | H | M | Product works on survivor links, allowlisted sites and partner hash matching; connectors stay "pending review" and say so | M1 |

---

## 23. Feasibility

| Dimension | Assessment |
|---|---|
| **Technical** | High for the prototype: all components are standard (PWA, Web Crypto, JS pHash, TensorFlow.js model, FastAPI, PyTorch, OpenCV, ReportLab). The riskiest pieces, the nudity classifier and the manipulation classifier, are bounded by fail-closed design ("blur" and "cannot assess"). We **train no model**: we use pretrained, openly licensed ones |
| **Schedule** | The scope is deliberately narrow and has a drop order (Section 20.2). Everything else is roadmap |
| **Economic** | Prototype cost is near zero. Year 1 about Tk 32.5 lakh (lean Tk 15 lakh); Year 2 run cost about Tk 34 lakh, with scenarios in Section 18 (ESTIMATES) |
| **Legal** | Hash-first design avoids the most sensitive acts (storing, scraping, identification). Counsel review and DPIA before any real-user pilot |
| **Operational** | Does not replace any institution. Depends on partner acknowledgement, which the pilot tests |
| **Ethical** | Survivor advisory group with veto; no real survivor data before ethics review |
| **Market** | Institutional demand is plausible on legal duties and precedents; willingness to pay is untested (Section 16.2) |

---

## 24. Jury Q&A

Answers are short on purpose. Each cites a source or marks an assumption.

**Q-A1. "Storing intimate images is itself illegal under the Pornography Act."**
You are right that PCA s.4 forbids *storing* pornography [4]. DeepTrace never stores intimate images. SHA-256 and pHash fingerprints, plus URL, account, timestamp and caption, are computed on the survivor's device; the image is blurred or redacted in the browser by an NSFWJS-class model [26]. Originals stay on the survivor's phone or go directly to police or PCSW. If the survivor chooses an AI check, the image is analysed in memory, with consent, and discarded at once (AD-1, Section 14). We also test it: our test asserts zero image bytes stored on the server, including after an analysis. *Open point we flag ourselves:* whether a survivor keeping an image on their own phone for reporting purposes carries any exposure is a question for our partner lawyer (Appendix A); the design never asks them to give it to us.

**Q-A2. "Deepfake detectors don't work."**
We agree and cite Deepfake-Eval-2024: best open-source AUC 0.58 on real-world media, 45-50% lower than benchmarks, and below human analysts [23]. That is why our classifier gives an **uncertainty-aware indicator**, one of three states with a band and its reasons, fused with file signals, and says "cannot assess" when it is unsure. It is one of our AI tools; the others, **finding edited copies** and a **grounded response assistant**, are useful whatever the classifier says. The core value is discovery, evidence integrity and referral. Harm is treated the same whether the image is real or fake: CSA s.2 and s.25 explicitly cover AI-generated and AI-edited content [3]. Court use goes through expert review (PCA s.7, CSA s.44, Evidence Act s.45A) [3][4][5].

**Q-A3. "Will the court accept your evidence pack?"**
We do not claim it will on its own. Under Evidence (Amendment) Act 2022 s.65B(4), the certificate is signed by a responsible official at a partner organisation, or by PCSW or a forensic examiner, **not by the app** [5]. The pack supports that certificate with hash, time, chain-of-custody log and a secure-record trail relevant to s.85B, and states that s.88A does not presume who sent a message [5]. Whether any prescribed certificate format applies is on our verification list.

**Q-A4. "Student apps die. Joy, DocuSAFE, 19 of 41 GBV apps are gone."**
Agreed, and the design starts there [27]: a web app with no app-store dependency; hosting by an NGO or university partner; open-source code; data portability; an institutional licence on the Amader Kotha model [25]; a lean mode; and an exit plan (Section 18.5). We will not launch publicly without operating cost committed.

**Q-A5. "Who pays?"**
Survivors never pay. Universities (2009 High Court guideline, UGC-UN Women MoU) [10], RMG brands and factories (ILO C190, Labour Ordinance s.332) [11] on the Amader Kotha precedent [25], NGO case-management licences, and grants (ICT Division, Numun, UN Women/EU) [32]. Thorn's dual-funding precedent [31]. Our prices are hypotheses; no LOIs exist yet; the pilot's job is to convert 3 institutions to paid or sponsor commitments (Sections 16.2, 17).

**Q-A6. "Platforms ignore reports anyway."**
Correct: an Indian public figure's AI nude was reported twice and not removed until the Oversight Board took the case [28]. DeepTrace tracks outcomes and escalates in steps (platform, StopNCII, PCSW, then the CSA s.40 tribunal complaint) and logs the time of each removal. StopNCII publishes no outcome data [19]; our anonymised outcome data becomes policy evidence.

**Q-A7. "A perpetrator or false accuser could misuse it."**
No public naming; the app produces only packs controlled by the survivor and addressed to authorised bodies; no face search, no identification, no "authentic" certificate. False cases are punishable (PCA s.13) [4]. CSA s.40 allows filing only by the aggrieved person, a person authorised in writing, or law enforcement [3]. The pack states clearly that a hash shows a file's integrity, not who made it.

**Q-A8. "Data protection?"**
PDPO 2025: explicit, withdrawable consent; minimal sensitive data; no profiling of children; hosting in Bangladesh or at an equivalent standard; a breach-notification plan; DPIA before pilot [8]. Details in Section 9.6.

**Q-A9. "Under-18s?"**
Routed to 1098, 109, 999 and PCSW; nothing stored without a guardian or caseworker (PDPO; Children Act 2013) [8][9]. CSA s.25 gives the higher penalty for child victims [3]. Never sent to mediation. The app never asks a child to upload or describe images.

**Q-A10. "Rural survivors, the digital divide, men and LGBTQ+ survivors?"**
Bangla-first, low-bandwidth PWA; use through a helper or caseworker (roadmap); 109 and union-level referral; gender-neutral flows (CSA s.25 covers every person) [3]; DeepTrace never asks or infers gender, and a threat to expose someone's gender identity or sexuality is its own incident type (Section 7.1) [35]. Amader Kotha's male-skewed callers (~60% men in a mostly female workforce) show why a private text channel matters for women [25]. We admit the digital divide remains; DeepTrace complements helplines, it does not replace them (Section 25).

**Q-A11. "Won't legal aid push the case into mediation?"**
The Legal Aid (Amendment) Ordinance 2025 makes mediation mandatory only for nine listed laws; cyber and pornography offences are not among them [7]. Rule R10 prevents any mediation route for image abuse, and a test enforces it. Compoundability under CSA s.46 is explained but never encouraged. The ordinance's 2026 status is on our verification list.

**Q-A12. "What is new compared with StopNCII and Take It Down?"**
Those tools do hashing only and are not in Bangla. They give no Bangladeshi legal routing, no pack ready for a s.65B certificate, no warm referral to PCSW or legal aid and no outcome tracking [19]. DeepTrace integrates with StopNCII rather than competing with it: in the threat path (Module B) it guides an adult survivor to StopNCII's pre-emptive hashing, then adds what StopNCII does not offer: an AI manipulation indicator, discovery of edited copies with a source graph, threat sealing, account security, legal routing and follow-up.

**Q-A13. "Can you build this in 8 days?"**
Prototype scope: fictional, non-explicit demo data; hashing and redaction; a pretrained classifier (we train nothing); Find copies over a small simulated collection; a retrieval assistant over a curated knowledge base; evidence-pack PDF; a referral engine on a rules table; a mock dashboard. Everything else is roadmap with milestones (Section 20). We separate prototype from vision on every screen of this document.

**Questions on the new modules**

**Q-N1. "Isn't an account registry just a blacklist?"** No. It is private to one survivor's case, never pooled across cases and never published. Each entry is labelled Observed, Survivor-reported, Reported or Officially verified, so an allegation is never presented as a finding. We do no identity investigation or unmasking.

**Q-N2. "Can you really monitor Telegram and Facebook?"** (See also Q-N5.) Not everything, and we say so. The prototype simulates monitoring. In the pilot we start with link watch (is a known post still up?) and partner-side hash matching like StopNCII's [19]. Public-channel checks come only through official access and after counsel review. Private groups are out of reach.

**Q-N3. "What do you do before an image is published?"** The threat path: seal the threats, secure accounts, a rule-based preventive plan, and for adults with the original image a StopNCII hash so partner platforms can block it before upload [19]. CSA s.25 already covers *threatening* to publish [3].

**Q-N4. "Where exactly is the AI, and doesn't it need intimate pixels on a server?"** Beyond on-device blurring, the AI is in three places: a pretrained PyTorch manipulation classifier with OpenCV preprocessing; perceptual hashing plus image embeddings for finding copies; and a retrieval-based response assistant. Analysis runs only after consent, **in memory**, on the survivor's own machine in the prototype (partner-hosted under agreement later), and the pixels are discarded at once. Only scores, hashes and embedding vectors are kept, inside the case, and our zero-image-bytes test checks the server after every analysis (decision AD-1, Section 14) [4].

**Q-N5. "Telegram is where this spreads in Bangladesh. What can you actually do there?"** Start from a public link the survivor already has. We capture it without storing pixels, follow the "forwarded from" trail Telegram itself shows on public posts, match copies against this case's fingerprints only, draw an evidence-labelled map, and prepare the Telegram and PCSW reports. We do not crawl Telegram, build an index, or touch private groups: Telegram's terms prohibit scraping [42] and private groups are out of reach. Live lookups come after counsel review and an arrangement with Telegram or PCSW.

**Q-N6. "Don't paid services like Loti already do detection plus takedown?"** Yes, for clients who pay, mostly public figures and creators [24][41]. None offers Bangla, Bangladeshi legal routing, a court-oriented evidence pack or free access for survivors.

**Q-N7. "In practice, how does a victim benefit?"** In about ten minutes, with no name and no install, they leave with preserved proof, an honest AI indicator, a source graph of where the content and its edited copies spread, the right office to go to with a ready pack, and someone checking in afterwards. Section 6.10 walks through four cases.

**Q-N8. "Is this a business or a charity? Who profits?"** A social enterprise. Institutions pay because it meets their legal duties; survivors never pay. Break-even is about two brand programmes, six universities and five NGOs (Section 18.7). Any surplus goes to a reserve, free licences and safety work, never to selling data.

**Q-N9. "Does 'earliest observed' tell you who made it?"** No. It is the earliest upload we observed within the sources we can see. The source graph never says "original" or "creator", and neither does the report.

**Q-N10. "Can the assistant give wrong legal advice?"** It cannot write advice. It only retrieves verified entries, each with its source and "last verified" date, and when it has no verified answer it says so and shows the helplines. Danger words open the emergency window first.

**Q-N11. "Do you search the whole internet?"** No. The prototype searches a limited, authorised collection of fictional simulated posts and fixture websites. In the full product, exposure intelligence reads only sources listed in its source-policy registry, each with a recorded permission and review date: survivor links, approved websites that allow it in robots.txt and terms, platform APIs we are approved for, and partner hash matching. No face search, no scraping of platforms, no private chats, no identifying account operators. Coverage is reported as "n of d sources checked", never as a share of the internet.

**Q-N12. "Is Facebook or Telegram scanning live today?"** Live tracing of links the survivor gives already works on public Facebook, Telegram and other pages. Scans of Meta sources need Meta's app review (the connector is built and reads metadata only); Telegram channels in scans wait for counsel review. Until then the app shows those sources as "pending review" instead of pretending.

**Additional questions the jury may raise**

**Q14. "Why would a survivor trust a student team?"** They shouldn't have to. Trust comes from design (no images, no real name, delete-all), independent audit, partner co-ownership and a survivor advisory group with veto, before any real user is onboarded (Sections 8, 18.6).

**Q15. "Are you giving legal advice?"** No: legal *information*, reviewed by a lawyer, with referral to NLASO 16699 and NGO lawyers [12].

**Q16. "Isn't the cyber law controversial?"** The Act has critics, including TIB, CPJ and Amnesty [15]. We confine ourselves to sexual image abuse, never support speech-related complaints, do not rely on s.8 blocking, and take no position on the draft amendment.

**Q17. "What is the evidence of demand?"** Prevalence and help-seeking numbers [1][13]; legal duties for universities and employers [10][11]; the Amader Kotha precedent [25]. **Not yet**: willingness to pay, which our pilot tests (Section 16.2).

**Q18. "What if police themselves are the problem?"** DeepTrace offers the "support first, no police" path, PCSW (women officers) and the s.40 route to the tribunal if a thana refuses [3][12].

**Q19. "What happens to a survivor's phone if it is seized?"** The sealed record is encrypted with a PIN-derived key and holds fingerprints, not images; delete-all is one tap. We do not claim protection against a forced unlock.

**Q20. "Why a PWA and not an Android app?"** App stores can remove an app and installation is visible; a PWA works on any browser and on low-end phones, and avoids the dependency that killed other apps [27]. A disguised install is on the roadmap.

**Q21. "What is the AI, then?"** Four uses, each an indicator for human review: (1) a pretrained manipulation classifier (PyTorch, OpenCV) with uncertainty-aware output; (2) perceptual hashing plus image embeddings that find resized, cropped and edited copies in an authorised collection and feed the source graph; (3) a retrieval-based response assistant over verified procedures, with emergency keyword triggers; (4) nudity classification on the device, for blurring. No biometric identification, face search, gender inference, scraping or profiling (Section 15).

---

## 25. Limitations

We state these openly. They are part of responsible design and of what a jury should expect from a prototype.

1. **AI cannot prove an image is real or fake.** Detectors are close to chance on real-world media and biased against South Asian faces [22][23]. DeepTrace's classifier is pretrained on data we did not collect, is not calibrated locally yet, and may be wrong; its output is an indicator for human review.
2. **A hash proves integrity, not authorship.** The pack does not show who created or posted an image, and s.88A does not presume the sender [5].
3. **The pack is not a certificate.** Admissibility needs a responsible official's s.65B(4) certificate and, where disputed, expert opinion [4][5]. Court outcomes are outside our control.
4. **We cannot remove content.** Removal depends on platforms, StopNCII partners and authorities; CSA s.8 is not a survivor tool and carries restoration risk [3].
5. **Tracing sees only what is public.** Live tracing checks the public links the survivor gives, the Telegram posts they were forwarded from and, with consent, Google's web results. It cannot see private groups, closed chats, Messenger or WhatsApp, or pages behind a login, and Google's index is incomplete. Opt-in monitoring covers only sources we are authorised to check (link watch in the prototype; real sources are roadmap) and can never see private groups or closed chats.
6. **The nudity classifier is imperfect.** The ~90% accuracy figure is self-reported [26]; fail-closed design reduces but does not eliminate misses.
7. **Pseudonymity is not anonymity.** Network data, device compromise or the survivor's own uploads may identify them.
8. **Dependence on partners.** A referral is only as good as the service at the other end; we have no signed agreements.
9. **Digital divide and gender gap.** People without a phone, privacy or literacy still need offline routes; internet use is 56.6% for men and 50.2% for women [16].
10. **Law is moving.** The Cyber Suraksha Act is new; a draft amendment is pending; PDPO provisions phase in; the mediation ordinance's 2026 status is unverified [3][7][8].
11. **Willingness to pay is untested** and all prices, costs and targets are estimates.
12. **Prototype stage.** The hackathon build uses fictional data and a simulated partner; it has not been tested with survivors, security-audited or legally reviewed.
13. **Scope.** Images only in the prototype; video and audio deepfakes are not analysed; no coverage of speech or political deepfakes.
14. **Team limits.** No clinician, practising lawyer or survivor on the team yet (Section 21).
15. **Possible harms we cannot rule out.** A survivor could still be harmed by a failed referral, a delayed removal or a legal outcome. Our response is transparency, follow-up and incident review, not guarantees.
16. **Threats cannot be stopped by an app.** The threat path helps survivors act early and keep proof; it cannot stop someone from publishing.
17. **The registry records allegations, not findings.** Only an authority's written response makes an entry "Officially verified".
18. **The distribution map shows observed spread, not origin.** Hidden forward attributions, re-uploads and private groups leave gaps; the earliest observed post is not necessarily the first.
19. **Telegram access is constrained by its terms.** DeepTrace reads only single public post previews of links it is given, with no ML on them; any wider access needs counsel review and an arrangement with Telegram [42].
20. **Similarity matching can miss or mis-match.** Heavy edits, composites or very small crops can defeat both pHash and embeddings; unrelated images can look similar. Every match is a "potential match" the survivor confirms.
21. **Analysis needs pixels in memory.** Even with consent, in-memory processing and no storage, a compromised analysis machine could see an image while it is analysed. That is why the analysis runs on the survivor's side or under a partner agreement, never on a shared public server.
22. **The assistant knows only its knowledge base.** It cannot answer what has not been verified and entered; platform procedures change, so entries carry dates and are re-checked.
23. **Exposure intelligence sees only approved sources.** Private groups, closed chats, WhatsApp, imo, Viber and login-only pages are invisible; "not found" means not found where we looked.
24. **"Not found" is not removal.** A 404 can be temporary or regional; only a platform signal counts as confirmed removal.
25. **Exposure data lives on the server, per case.** Unlike sealing, re-checks need the case's fingerprints and URLs on the server; we keep no image bytes and let the survivor delete the case, but this is a trade-off against local-only storage.
26. **Monitoring in the prototype runs only when asked.** There is no scheduler yet; the app says so.

---

## 26. References

Numbers match in-text citations. Items marked (primary) were read as primary text on bdlaws.minlaw.gov.bd in December 2026. Items from our team research brief that have no stable URL are listed by name and date; their primary sources are on the Appendix A re-confirmation list.

1. Bangladesh Bureau of Statistics and UNFPA (2025). *Highlights: Violence Against Women Survey Bangladesh 2024.* bangladesh.unfpa.org (report_documents/2025-10).
2. Share-Net Bangladesh (2026). *11th National Share-Net Knowledge Fair 2026: Concept Note and Hackathon on AI and TGBV guidelines.* share-netbangladesh.org/knowledge-sharing/2026/hackathon
3. Government of Bangladesh. *Cyber Suraksha Act 2026* (Act No. 81 of 2026, 10 Apr 2026), ss.2, 8, 18, 19, 21, 22, 25, 30, 32, 39, 40, 43-46. bdlaws.minlaw.gov.bd (act-1710; print view act-print-1710 read 12 December 2026). (primary)
4. Government of Bangladesh. *Pornography Control Act 2012*, ss.4-8, 10, 13. bdlaws.minlaw.gov.bd (act-1091), Bangla text. (primary)
5. Government of Bangladesh. *Evidence (Amendment) Act 2022*, ss.45A, 65A, 65B, 85B, 88A, 146 proviso. bdlaws.minlaw.gov.bd (act-details-1416). (primary)
6. Government of Bangladesh. *Women and Children Repression Prevention Act 2000*, s.10, as amended by Ordinance (Mar 2025) and the WCRP (Amendment) Act 2026 (Act No. 85 of 2026); *Penal Code*, ss.354, 509. bdlaws.minlaw.gov.bd.
7. Government of Bangladesh. *Legal Aid Services (Amendment) Ordinance 2025* (Jul 2025). 2026 status to be verified.
8. Government of Bangladesh. *Personal Data Protection Ordinance 2025* (cabinet approval 9 Oct 2025; amended Feb 2026). See also The Daily Star (2025), "Bangladesh's Personal Data Protection Ordinance 2025: key takeaways".
9. Government of Bangladesh. *Children Act 2013.*
10. High Court Division (2009). *Bangladesh National Woman Lawyers' Association v. Government of Bangladesh* (guidelines on sexual harassment); University Grants Commission enforcement data; UGC-UN Women MoU, 27 Aug 2026 (EU-funded ESGBV, with ASK).
11. ILO Convention 190, ratified by Bangladesh 20 Nov 2025; Labour (Amendment) Ordinance 2025 (s.2(52A), s.307A, s.332); Labour Rules r.361Ka.
12. Bangladesh Police, *Police Cyber Support for Women* (police.gov.bd/en/police_cyber_support_for_women); NLASO legal aid helpline 16699 (replaced 16430, Nov 2025); 999, 109, 1098; Bangladesh Bank hotline 16236; UN Women Asia-Pacific list of helplines (Bangladesh).
13. Jahan, N. (24 Nov 2025). "When danger strikes, where can women turn?" *The Daily Star*; PCSW figure of 60,808 women (to Sep 2024).
14. Dhaka Cyber Tribunal outcomes 2014-2022 (213 verdicts in 2,141 cases), as compiled in *Dhaka Tribune*, "The price of speaking online" and *The Daily Star*, "Defeating digital violence against women requires a unified front"; cyber tribunal count and pending cases (5,818, Aug 2024) from the team research brief.
15. Zarif, M. (2026). "Bangladesh weighs tougher cyber law as AI-generated abuse targets women." *Global Voices Advox*; Amnesty International (Nov 2026) on proposed cyber-law changes; reporting on the Sept 2026 draft amendment and criticism by TIB, CPJ and rights groups; deepfake cases (Farzana Sithi; Feb 2026 election; school and Rajshahi University cases).
16. BTRC subscriber data (Aug 2026) via BSS and The Peninsula; BSS (Oct 2026) smartphone penetration; NapoleonCat (2026) Facebook users; bKash customer and payment-fraud figures (team research brief).
17. Garment workforce and harassment under-reporting (team research brief, from v1 research).
18. Sultana, S. et al. (2021). "'Unmochon': A Tool to Combat Online Sexual Harassment over Facebook Messenger." *Proc. ACM CHI 2021*.
19. StopNCII.org (how it works; 1M+ hashes; 13+ platform and 70+ NGO partners); NCMEC, Take It Down; Center for Democracy and Technology call for confirmed-removal reporting.
20. Digital Rights Foundation (2026). *Cyber Harassment Helpline Annual Report 2025* (Pakistan).
21. U.S. FTC (2026), TAKE IT DOWN Act enforcement; UK Data (Use and Access) Act 2025 s.138; EU AI Act Art.50; Australia eSafety Commissioner, image-based abuse scheme.
22. Trinh, L. and Liu, Y. (2021). "An Examination of Fairness of AI Models for Deepfake Detection." arXiv:2105.00558; ARC-Net South Asian out-of-distribution study, *PLOS ONE* (2025); *BanglaFake* (2025), arXiv:2505.10885.
23. Chandra et al. (2025). *Deepfake-Eval-2024.* arXiv:2503.02857.
24. Sensity, Hive, Reality Defender, Deepware (vendor material, 2026); Loti AI (Series A, Apr 2025, $16.2M).
25. Amader Kotha helpline (Phulki), 233k+ calls from 1,000+ factories, brand-funded; G²LM|LIC field experiment on harassment reporting (team research brief).
26. NSFWJS (TensorFlow.js), browser-side nudity classification, self-reported ~90% accuracy.
27. NNEDV DocuSAFE shutdown (1 Oct 2023); Stevens et al. (2024), *Frontiers in Psychology*, review of 41 GBV reporting and evidence apps; Stephenson et al. (2026), "SherLoc," CHI 2026; MoWCA Joy app (2018); loss of 600+ government apps since 2013.
28. Meta Oversight Board decision (25 Jul 2024) on an AI nude of an Indian public figure; 2026 Board decision on non-public figures.
29. Grok "undressing" scandal (Jan 2026; EU DSA probe; Ofcom and ICO investigations); C2PA Content Credentials on Pixel 10 and Instagram labelling; SynthID verification in Gemini, Search and Chrome; Harvard (2026) NCII whitepaper; Meta and Google use of StopNCII hashes.
30. UNFPA (2023). *Safe and Ethical Technology for GBV* guidance; Chayn trauma-informed design principles.
31. Thorn (Safer); Green Delta Insurance, Nibedita; Dark Kak (UNESCAP, 14 May 2024); Sakhi WhatsApp chatbot (SimPPL, MIT Solve); HELP app.
32. Funding sources: ICT Division Startup Grant (up to Tk 50 lakh; *Dhaka Tribune* 2026); Numun Fund; UN Women/EU ESGBV calls; UNDP; telco CSR.
33. NCMEC (2026), sextortion data; Thorn and NCMEC, *Trends in Financial Sextortion*.
34. UN CEDAW Committee (2017). General Recommendation No. 35 on gender-based violence against women.
35. Outright International (2026), online GBV against LBQ people in Bangladesh; EngageMedia, "Invisible Yet Targeted".
36. Dhaka Tribune (27 Apr 2026). "Five arrested as Telegram ring targets female students" (RAB operation). dhakatribune.com.
37. bdnews24.com (2025-2026). Magistrate orders probe into the sale of nude videos of young women through Telegram channels; CID action against a Telegram-based racket (TBS News). Dates to re-confirm (Appendix A).
38. AI Forensics (2026). *Harassment as Infrastructure: How Telegram's design enables TFGBV* (NCII on Telegram, Italy and Spain). aiforensics.org.
39. Wired (Oct 2024), "nudify" bots on Telegram, as reported by Malwarebytes Labs; Centre for Information Resilience (2026), "Telegram deepfake bots are built to survive takedowns".
40. Telegram. Terms of Service, EU DSA user guidance and moderation overview (telegram.org/tos, telegram.org/moderation); TechCrunch (2024) on reporting of private chats.
41. Ceartas (2026), service description (self-reported, not independently verified); TheWrap (2026), on Loti AI's takedown service.
42. Telegram API Terms of Service (core.telegram.org/api/terms) and Terms of Service for Content Licensing and AI Scraping (telegram.org/tos/content-licensing).
43. DeepTrace team (Dec 2026). *Selected hackathon application* (Theme 3) and *DeepTrace Project Report* (6 Dec 2026); mentor feedback received during the hackathon's mentoring sessions (Dec 2026). Internal documents.
44. DSAIL, Sungkyunkwan University (2025). *HiDF: A Human-Indistinguishable Deepfake Dataset.* KDD 2025 Datasets and Benchmarks Track, doi:10.1145/3711896.3737399; data at zenodo.org/records/16140829 (CC BY-NC 4.0).
45. *140k Real and Fake Faces* (StyleGAN-generated faces and FFHQ photographs), Kaggle dataset by xhlulu, mirrored at huggingface.co/datasets/TheKernel01/140k-Real-and-Fake-Faces.
46. Wang, L. et al. (2024). *Multilingual E5 Text Embeddings: A Technical Report.* arXiv:2402.05672; model intfloat/multilingual-e5-small (MIT licence).
47. Google Cloud. *Detect web entities and pages* (Cloud Vision API, WEB_DETECTION), cloud.google.com/vision/docs/detecting-web.
48. Google Search Help. *Remove personal sexual content from Google Search*, support.google.com/websearch/answer/6302812 (accessed 12 December 2026).
49. One-Stop Crisis Centres: The Daily Star, "All public medical colleges to have one-stop crisis centres"; UNB, "One-stop crisis centres to be established at all public medical college hospitals"; Multi-Sectoral Programme on Violence Against Women (MoWCA). Site counts differ between reports (14 to 15 centres); accessed 12 December 2026.
50. Dhaka Metropolitan Police, *Victim Support* and *Women Support & Investigation Division*, dmp.gov.bd/victim-support/ and dmp.gov.bd/women-support-investigation-division/; UNB, "Women Support Division to support victims from any district". Accessed 12 December 2026.
51. The Daily Star (node 3191906) on ministry-run shelters (six-month stay, up to two children under 12; BLAST on access); MoWCA presentation (shelter, counselling and rehabilitation services), mowca.portal.gov.bd. Accessed 12 December 2026.
52. Team business-model brief (12 December 2026), drawing on a typology of social-enterprise business models (*Strategic Entrepreneurship Journal*, doi 10.1002/sej.1502) and the business model canvas for social platforms (*Journal of Business Models* 14(1)); policy bases for each group to be verified before use.
53. Government of Bangladesh. *The Penal Code, 1860* (Act XLV of 1860), ss.383, 384, 499, 500, 503, 506, 507, 509. bdlaws.minlaw.gov.bd (act-11). Accessed 12 December 2026. (primary)
54. Government of Bangladesh. *The Constitution of the People's Republic of Bangladesh*, art. 43. bdlaws.minlaw.gov.bd (act-367). Accessed 12 December 2026. (primary)
55. Bangladesh Legal Aid and Services Trust (BLAST), blast.org.bd home and contact pages: "For free legal advice call 01715-220220 (9AM-5PM)"; head office 1/1 Pioneer Road, Kakrail, Dhaka. Accessed 12 December 2026.

---

## Appendix A. Verification checklist (to confirm before 14 December, and again before any pilot)

| # | Item | How | Owner | Done |
|---|---|---|---|---|
| 1 | CSA s.2, s.25, s.30, s.32, s.40, s.43-46: section numbers and penalties match the gazetted text | Re-read act-1710 | M5 | [ ] |
| 2 | Mechanics of the s.40(2) route (affidavit content, time limits after thana refusal) | Lawyer | M5 | [ ] |
| 3 | Status of the Sept 2026 draft amendment | News and official sources | M5 | [ ] |
| 4 | PCA s.4, s.8(2), s.8(3), s.10 wording in the Bangla text; whether s.8(2) is gender-neutral | Re-read act-1091 | M5 | [ ] |
| 5 | Whether a survivor retaining an intimate image on their own phone for reporting carries any s.4 exposure | Partner lawyer | M5 | [ ] |
| 6 | Whether a prescribed form exists for the s.65B(4) certificate, and who counts as "responsible official" | Lawyer; PCSW | M5 | [ ] |
| 7 | Legal Aid Ordinance 2025: 2026 status and list of the nine laws | Official text | M5 | [ ] |
| 8 | NLASO 16699 and the retirement of 16430; PCSW number and email; 1098, 109, 999, 16236 | Phone check | M4 | [ ] |
| 9 | PDPO 2025 provisions in force; 18-month phase-in; NDGA status | Official text; counsel | M5 | [ ] |
| 10 | UGC committee counts (45 public, 97 private; ~55 and ~114 universities) | UGC | M5 | [ ] |
| 11 | UGC-UN Women MoU (27 Aug 2026) universities and scope | UN Women | M5 | [ ] |
| 12 | ILO C190 ratification date (20 Nov 2025) and Labour Ordinance sections (s.2(52A), s.307A, s.332, r.361Ka) | Official text | M5 | [ ] |
| 13 | BBS-UNFPA numbers (8.3%, 5.2%, 16%, 48.5%, 12%, 46%, 13%, Tk 4,104) | Report | M4 | [ ] |
| 14 | PCSW 60,808 (to Sep 2024) and the 3.8-year period used for our 16,000-a-year arithmetic | PCSW / Daily Star | M4 | [ ] |
| 15 | Cyber tribunal data (213 of 2,141; 5,818 pending; 8 tribunals) | Sources | M5 | [ ] |
| 16 | Deepfake-Eval-2024 numbers (45-50% lower AUC; best 0.58) | arXiv 2503.02857 | M2 | [ ] |
| 17 | StopNCII figures (1M+ hashes; +130%; 13+ platforms; 70+ NGOs); whether Bangladeshi users are eligible in practice | StopNCII | M2 | [ ] |
| 18 | Amader Kotha figures (233k+ calls; 1,000+ factories; ~60% male callers) and funding model | Phulki | M4 | [ ] |
| 19 | All counselling and safety copy reviewed by a qualified psychosocial professional | Partner | M4 | [ ] |
| 20 | NSFWJS: local false-negative test on fictional images; model files self-hosted | Test | M2 | [ ] |
| 21 | Global items (TAKE IT DOWN, DUAA s.138, EU AI Act Art.50, eSafety, Grok) and the Oversight Board cases | Primary sources | M5 | [ ] |
| 22 | Penal Code provisions that could expose gender-diverse survivors; how to word the "support first" path | Lawyer | M4/M5 | [ ] |
| 23 | Every price, cost and target in Sections 17-19 is labelled ESTIMATE or ASSUMPTION | Read-through | M1 | [ ] |
| 24 | Bangla wording reviewed by a native-speaker reviewer and the SRHR lead | Review | M4 | [ ] |
| 25 | No real names, images or case data anywhere in the demo | Review | M1 | [ ] |
| 26 | Lawful basis under PDPO for recording third-party account details in a survivor's case | Counsel | M5 | [ ] |
| 27 | Whether fetching public posts for monitoring (even if hashed and discarded) raises PCA s.4 or platform-terms issues | Counsel | M5 | [ ] |
| 28 | Current security settings paths for each platform in the account-security checklist | Test on each app | M4 | [ ] |
| 29 | StopNCII pre-emptive hashing flow and eligibility as described in the threat path | stopncii.org | M4 | [ ] |
| 30 | Telegram API and content-licensing terms as they apply to case-anchored lookups; Telegram's official channels for reporting NCII | Counsel; telegram.org | M5 | [ ] |
| 31 | Whether Telegram has joined StopNCII or another hash-sharing programme since our check | stopncii.org partner list | M4 | [ ] |
| 32 | Dates and details of the Telegram cases cited in [36][37] | Original reports | M5 | [ ] |
| 33 | Licence, model card and training-data description of the pretrained manipulation classifier and the embedding model | Model pages | M2 | [ ] |
| 34 | Behaviour of the classifier and matcher on the fictional demo set (no accuracy claim made) | Test | M2 | [ ] |
| 35 | Every knowledge-base entry (platform reporting routes and categories, helplines) checked against the live source, with date | Read-through | M4 | [ ] |
| 36 | Emergency keyword list (Bangla and English) reviewed by the gender and SRHR lead and a psychosocial reviewer | Review | M4 | [ ] |
| 37 | Lawful basis and counsel view on any future partner-hosted analysis or discovery source | Counsel | M5 | [ ] |
| 38 | Counsel review of each exposure source entry (allowlisted crawling, Meta Graph, Telegram public channels) and of keeping case fingerprints and URLs on the server | Counsel | M5 | [ ] |
| 39 | Meta app review requirements and permissions for reading authorised Page posts; Meta Content Library partner eligibility | developers.facebook.com | M5 | [ ] |

---

## Appendix B. Pitch outline and demo script (5 minutes)

| Time | Content |
|---|---|
| 0:00-0:30 | **Hook**: "Mitu's family asks one question: 'is it real?' The law says it does not matter. The tool she needs does not exist yet." |
| 0:30-1:15 | **Problem**: sexual deepfakes spread as cropped and edited copies; reporting is fragmented. 48.5% know where to report; 12% know 109; 213 verdicts in 2,141 cases [1][14]. Cyber Suraksha Act 2026 names deepfake nudification [3] |
| 1:15-3:15 | **Live demo, the six selected steps** (about 20 seconds each): (1) shared-phone entry, the emergency window, a pseudonymous case from a file or URL; (2) **AI assessment**: "indicators found, moderate band: an indicator, not a verdict"; (3) **Find copies**: the resized, cropped and edited copies appear from the authorised collection; (4) the **source graph** with handles, timestamps and "earliest observed"; (5) the **response assistant** suggests the platform route and category, and a danger phrase opens the emergency window; (6) select evidence, **review redactions**, export the report with the source graph and blank s.65B(4) page. Optional 20 seconds if time allows: **Where it was seen**: a scan with live progress and skipped sources, accept one copy, the exposure map, a re-check that shows "not found, removal not independently confirmed". Then 15 seconds of the follow-through: routing with the R10 guard, warm hand-over, escalation timeline |
| 3:15-3:45 | **Why we win**: AI that assists and never judges, discovery of edited copies, PCA s.4-aware (no pixels stored), legal routing and closing the loop with outcome data, built to survive (Section 18.5) |
| 3:45-4:30 | **Business and impact**: dual market, institutions pay, Amader Kotha precedent; pilot plan; KPIs |
| 4:30-5:00 | **Limits and ask**: "Our limits are in Section 25; we ask for introductions to PCSW, NLASO and UGC for January." |

**Backup**: offline recorded demo; printed one-page architecture; Q&A cards for A1-A13, N1-N11 and Q14-Q21.

---

## Appendix C. Sample Bangla microcopy (draft, for native-speaker and expert review)

| Screen | Bangla draft | Meaning |
|---|---|---|
| Quick exit | দ্রুত বের হন | Leave quickly |
| S1 reassurance | এটি আপনার দোষ নয়। সিদ্ধান্ত আপনার। | It is not your fault. The decision is yours. |
| Danger | এখনই বিপদে থাকলে ৯৯৯ নম্বরে ফোন করুন। | If you are in danger now, call 999. |
| Privacy | ছবিটি আপনার ফোনেই থাকে। আমরা শুধু একটি "ফিঙ্গারপ্রিন্ট" রাখি। | The picture stays on your phone. We keep only a "fingerprint". |
| Family card | ছবি আসল হোক বা নকল, তা ছড়ানো বা ছড়ানোর ভয় দেখানো অপরাধ হতে পারে। | Whether the picture is real or fake, sharing it or threatening to share it can be an offence. |
| Legal aid | আইনি সহায়তা: ১৬৬৯৯ | Legal aid: 16699 |
| Women and children helpline | নারী ও শিশুদের জন্য: ১০৯ | For women and children: 109 |
| Signals | এটি একটি ইঙ্গিত, রায় নয়। | This is a signal, not a verdict. |
| Emergency window | এখন বিপদে? ৯৯৯ নম্বরে ফোন করুন। | In danger now? Call 999. |
| Earliest observed | প্রথম যেখানে দেখা গেছে (প্রথম বানানো নয়) | Earliest observed (not the creator) |
| Redaction review | শেয়ারের আগে দেখে নিন কী লুকাবেন। | Before sharing, check what to hide. |
