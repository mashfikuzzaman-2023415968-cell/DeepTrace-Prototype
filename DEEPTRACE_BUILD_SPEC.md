# DeepTrace: Prototype Build Specification

**Version 2.2 · Saturday 12 December 2026 · for the AI & TGBV Hackathon (Share-Net, Hotel Sheraton Dhaka, Monday 14 December 2026)**

> **v2.2 adds Phase 6, "the selected concept" (section 8.6).** The proposal is now v3.0: it fuses the application the jury shortlisted (AI manipulation assessment, discovery of edited copies, a source graph, an AI-guided response assistant, a redaction step) and the mentor's emergency window with everything built in P0-P5. Nothing built in P0-P5 is removed. Where v2.1 text below says "no server AI", "no pixel upload" or "R1 to R16", section 8.6 and contract patch CP-14 win.

Builders: Mashfikuzzaman Taeen (lead, the only person who merges to `main`), Sara Binte Shafayet, Raisa Tabassum, Salwa Baki.
Each builds with Claude Code (Opus 5.5, medium effort) on their own laptop and their own branch.

This document says **how** to build. The proposal (`docs/proposal/DeepTrace_Proposal.md`, the same text as `docs/proposal/DeepTrace_Proposal.pdf`; both are committed in the `scaffold` commit) says **what** to build and wins any disagreement about the product.

## The plan on one screen

| | |
|---|---|
| **Shape** | 6 phases, one per day (P0 Mon 7 to P5 Sat 12), then a freeze on Sun 13. **In every phase all four people build, each one slice, each on their own branch `pN/<person>`.** Nobody is "the backend person": slices rotate through every kind of work. |
| **No merge conflicts** | Inside a phase no two slices own the same path. `ownership.yaml` lists every path, route, module and requirement per slice, and `npm run lint:spec` and `npm run own` check it by machine (Appendix B, C). |
| **Plan mode** | Claude enters plan mode before every phase and before every extra module in it; the person approves the plan before any code (section 0.2). |
| **Testing** | Just enough: about 30 named tests that protect the live demo and the jury answers (section 9). No coverage targets. |
| **UI** | Deep green, off-white and black; serif display type; Bangla and English; designed at 360 to 430 px first (section 6). Homepage modelled on the sample site (section 7). |
| **Phase 6 (Sat 12 - Sun 13)** | The selected concept: AI assessment, Find copies + source graph, response assistant + emergency window, redaction review, prevention screen, identity-exposure path (section 8.6). Built by Taeen with Claude Code on one slice, `p6-taeen`; freeze unchanged (Sun 13, 18:00). |
| **Demo** | Six fictional scenarios, a presenter launcher at `/demo`, an offline build (`npm run demo`), a backup video, and a live proof for every jury question in proposal section 24 (section 10). |

## Contents

0. How Claude Code and the four of you use this document
1. The product, how a survivor uses it, and how re-spreading is handled
2. Phases, slices and the calendar
3. Stack, repository and the conflict-free rules
4. Contracts (types, store, events, routes, API)
5. Demo data, rules and plan: the worked scenarios
6. Design system, bilingual and mobile rules
7. Public homepage
8. Slice briefs (P0 to P5)
9. Testing: just enough
10. Demo and jury defence
11. Definition of done, assumptions, decisions
Appendices: A `CLAUDE.md` · B `ownership.yaml` · C `scripts/ownership_check.py` · D PR template and setup · E test vectors and fixtures

---

## 0. How Claude Code and the four of you use this document

### 0.1 Start of every session

1. Read `CLAUDE.md` (Appendix A), then sections 0 to 5 of this spec, then your slice brief in section 8. Use `grep -n` and read line ranges; never paste the whole spec or proposal into the chat.
2. **First session of the project, once per person:** read all of `docs/proposal/DeepTrace_Proposal.md` (the PDF is for humans) in plan mode, then write a 12-bullet summary to `docs/work/p0-<person>/concept.md`: the promise, the modules, the safety rules, the routing rules, what is simulated, the honesty limits. Show it to the person. Every later session reads that summary plus only the proposal sections the brief names. This is how every Claude studies the whole concept once, cheaply.
3. `git fetch origin`, confirm `git branch --show-current` is `pN/<person>`, run `npm run setup:check`.

### 0.2 Plan mode is mandatory, per phase and per module

1. At the start of your slice, switch Claude to plan mode (Shift+Tab until "plan mode on"). Claude reads the brief, loads the skills (0.4), and writes `docs/work/<slice>/plan.md` with these headings: skills loaded · files to create (all inside your owned paths) · contracts used · screens with mobile and desktop notes · endpoints · i18n keys · animations · tests · risks · order of work.
2. The person reads the plan and approves it. No code before approval.
3. If your slice has more than one module, **repeat plan mode before each further module** and append a short plan to the same file.
4. Implement exactly the plan. Any deviation is one line in `docs/work/<slice>/decisions.md` (what, why, who approved). If the plan needs a file outside your paths, stop: that is an issue to the owner or a contract patch (3.4).
5. Finish with `npm run check` and `npm run own` green, then `docs/work/<slice>/progress.md` (built, left, known issues, screenshots in `img/`), push, open the PR. There is no heavier gate than that.

### 0.3 Working rules

1. **Image pixels never leave the device** and the server stores none (Pornography Control Act s.4 [4]). The API takes JSON only and refuses everything else (4.7).
2. **Fail closed.** Classifier unsure or erroring: blur. Wrong PIN: show nothing. Rule cannot run: show the helplines. Hash step fails: seal nothing and say so.
3. **Never invent a statistic, law section or phone number.** Every figure, section or number on screen comes from the proposal and keeps its `[n]` reference in the data file. Not in the proposal means it does not ship.
4. **Fictional, non-explicit data only**, with a visible "Prototype · fictional data" ribbon. Anything simulated carries a "Simulated" badge.
5. **Signals, not verdicts.** Never say an image is "real" or "fake". Never "your fault", never "victim" or "ভিকটিম" in the UI, never label an account "perpetrator" or "dangerous".
6. **Every visible string goes through i18n, in `bn` and `en`.** No literals in JSX (a lint rule enforces it), including `aria-label`. Digits and dates go through `core/ui/format.ts`, so Bangla screens show Bangla digits while `tel:` links keep ASCII digits.
7. **Survivor control on every screen:** Skip or "Not now" on every question, no pre-ticked consent box, blurred images with a content warning, no autoplay, no push notifications.
8. **No third parties:** no analytics, CDN, remote font or remote model. During the demo the Network panel shows only `localhost` (NFR-12).
9. **Stay in your lane** (3.2). **No new dependencies**: everything is installed in P0.
10. **Ponytail:** the smallest complete change. No speculative abstraction, no option nobody asked for. Every person must be able to explain every line to the jury: docstring on each export, comment the why.
11. **Ask, do not guess.** Where this spec and the proposal disagree, the proposal wins; record it in `decisions.md`.

### 0.4 Skills and plugins

Install once per laptop (`/plugin`). `ponytail` is already installed on Taeen's machine; the other three use `/plugin marketplace add anthropics/claude-plugins-official` (already known) and `/plugin marketplace add DietrichGebert/ponytail`.

| Skill | When | Rule |
|---|---|---|
| `deeptrace-ui` (project skill, written in P0 by Raisa from section 6, in `.claude/skills/deeptrace-ui/`) | First, on every frontend task | Wins any conflict with other design advice |
| `frontend-design` (`/plugin install frontend-design@claude-plugins-official`) | Second, on every frontend task | Craft: layout, motion, polish. Not colours or fonts |
| `skill-creator` | P0 only, to structure `deeptrace-ui` | |
| `ponytail` (`/plugin install ponytail@ponytail`) at full level | All code | Smallest complete change |
| `code-review` (low) then `simplify` | Before every PR | Fix real bugs and clutter only |
| `security-review` | API slices (P0 Salwa, P1 Sara, P2 Sara and Salwa, P3 Sara and Salwa) and P5 | Zero-image guard, secrets, input limits |
| `run` and the browser tools (Playwright MCP or Chrome) | Before every PR | Screenshot the slice's screens at 390x844 and 1440x900 into `docs/work/<slice>/img/` |
| `pdf` | P3 Taeen, P5 | Read back the saved evidence-pack PDF to check Bangla text and the blank certificate page |
| `pptx` | Optional, Sun 13, Salwa | A 5-slide backup deck mirroring Appendix B of the proposal. The live demo is the pitch |

If a skill is not listed in `/skills` on your laptop, say so in the plan and continue; none of them blocks the build.

### 0.5 Token hygiene (medium effort)

Keep `CLAUDE.md` short (it is). Read only the sections your brief names. `/clear` between slices. Summarise long test logs. Never paste `node_modules` output.

---

## 1. The product, how a survivor uses it, and how re-spreading is handled

### 1.1 The promise (proposal section 6.1)

**Seal it. Prove it. Get help.** A Bangla-first, free, no-install web app. A survivor of image-based abuse (a real, AI-generated or edited sexual image; a threat to share one; sextortion) can, without giving a name and without uploading a single intimate pixel:
1. **seal** evidence on their own phone (SHA-256 and perceptual hash, context, a hash-chained custody log);
2. get an **AI assessment that is an indicator, not a verdict**: file signals plus a pretrained manipulation classifier, run only with consent and in memory (8.6);
3. **find copies and map the spread**: pHash plus image embeddings over an authorised (simulated) collection find resized, cropped and edited copies; the source graph shows handles, times and the earliest *observed* post; Telegram public links too;
4. get a **legally correct route** (rules R1 to R17, never mediation for image abuse, R10), a **response assistant** grounded in verified procedures, an **emergency window** one tap away, an evidence pack that passes a **redaction review** and has a blank Evidence Act s.65B(4) page, a warm hand-over and follow-up.

Nine design promises are shown to the survivor and on the homepage (proposal 6.1): tap instead of telling the story; images never stored (an AI check happens in memory, with consent); you decide each step; leave in one tap; say "not yet"; never "your fault" and never "this is real"; delete everything any time; AI gives indicators, not judgements; help is one tap away (emergency window).

### 1.2 How a survivor actually uses it and what they gain (worked example: Mitu, scenario S1)

Mitu, 21, a fake Facebook page shows her face on a sexualised body; classmates shared it; her family asks "is it real?" (proposal 3.1, 6.10). A counsellor sent her a QR code. All values below are the seeded fictional data of scenario S1 (section 5).

| Minute | Screen (route) | What Mitu does | What she gets | Requirement |
|---|---|---|---|---|
| 0 | `/app` | Opens the link. The tab says **Notes**, the page looks like a notes app, there is no logo | Safe on a shared phone | FR-1.1 |
| 1 | `/app/start` | Picks বাংলা, answers "someone in danger now?" with No. QuickExit sits top-right | Reassurance: "this is not your fault, the decision is yours" | FR-1.2, 1.3, 2.1 |
| 2 | `/app/age`, `/app/pin` | "Under 18?" No (never stored). Sets PIN 2468; sees case code **NT-7K4Q** | Return later with code and PIN. No name | FR-1.4, 2.2 |
| 3 | `/app/situation`, `/app/wish` | Taps "someone made a fake picture of me" and "it is online"; wants: remove it, keep proof, report to police | Nothing typed | FR-2.3, 2.4 |
| 4 | `/app/seal` | Picks the screenshot of the page. It appears **blurred** (on-device check); adds link `facebook.com/fake.page.demo/posts/101`, account `@fake_profile_21`. Taps Seal: the lock animation plays and the fingerprint of the picture is shown (computed on the phone; for the bundled S1 picture it equals `A_origin` of 5.3 by construction, test T-HASHLOCK) | Proof that survives deleting the post; optional server time receipt (hash only) | FR-3.1 to 3.6 |
| 5 | `/app/spread/map` | Sees the page post and two group posts that copied it (Hamming 3 and 5, "likely the same image", never "same") with first-seen order | A map instead of screenshots in a gallery | FR-5.1, 5.6 |
| 6 | `/app/plan` | Sees 4 steps: report on Facebook (prepared text) → seal (done) → PCSW pack → family card. Banner: "Mediation is not used for image abuse cases". "Why am I seeing this?" lists R3, R4, R6, R10 | The right office first time | FR-6.1 to 6.3 |
| 7 | `/app/family-card` | Shows her parents one Bangla page: real or fake, sharing or threatening to share is an offence, and it is not her fault | The family conversation starts from the law, not blame | FR-6.4 |
| 8 | `/app/pack/print`, `/app/handover` | Builds the PCSW pack (no images, custody log, labelled registry entries, blank s.65B(4) page), saves PDF, hands it over with consent after a "they will / will not receive" screen | Tells the story once | FR-7.1 to 7.4, 8.2 to 8.4 |
| 9 | `/app/ladder` | Sees check-ins at 24 h, 72 h, 7 d, 14 d and what happens if the platform does nothing | Someone follows up; a next step exists | FR-9.1, 9.2, 9.4 |

Nothing in this table is typed except the PIN. The same app serves the other personas (proposal 6.10): **Rakib, 17** gets the child path and nothing stored; **Shathi, 29** acts before publication on a shared phone; **Joya, 26** pastes a public Telegram link and gets a map and a s.40 route when the police refuse.

### 1.3 Re-spreading (second-time sharing): one loop, six stages

The proposal handles re-spreading in Module B, the Telegram map (6.8) and Module C (6.7). This is how they fit together and which slice builds each stage.

| Stage | What the survivor sees | Honest limit shown on screen | Slice |
|---|---|---|---|
| 1 Prevent | Threat path: seal threats, secure accounts, StopNCII hash taken **before** anything is shared (adults with the original), Take It Down for under-18 | Cannot guarantee a threat stops | p2-raisa |
| 2 Recognise | pHash clusters: "likely the same image" for the survivor's own sealed copies, with first-seen and last-seen | A hash match is not proof of who posted | p2-sara |
| 3 Map | Paste a public `t.me/<channel>/<post>` link: post, time, views, "forwarded from"; edges labelled Observed forward, Matching copy, Survivor-reported link; earliest **observed** post marked | No crawling, no index, no private groups, no face search (FR-5.3). Fictional channels, Simulated | p2-sara |
| 4 Watch (only if chosen) | Link watch (is each case URL still live?) and opt-in monitoring for 7, 30 or 90 days; a **potential** match is shown for review: Hamming 0 to 10 "likely same", 11 to 14 "possibly same" (the two constants of 4.2, fixed after the P1 calibration of 8.1) | Off by default; simulated feed; real sources are roadmap | p2-salwa |
| 5 Respond | Only on approval: link sealed with no pixels, registry entry labelled Observed, a new map edge, custody entry `match_approved`, regenerated pack, platform report text (rule R16) | DeepTrace never accuses an account, reports or files by itself | p2-salwa, p2-taeen, p3-taeen |
| 6 Escalate | Ladder: platform report (check at 24 h) → StopNCII (48 to 72 h) → PCSW (7 d) → s.40 complaint to the Cyber Tribunal | Time checks are our design, not legal deadlines | p3-raisa |

### 1.4 Scope (proposal 11.2 and 20.1)

Everything tagged **P** or **S** is built: 64 requirements in P0-P3, each assigned to one slice in `ownership.yaml` (section 10.1 lists them). **R** items are roadmap and never built: FR-1.6, 2.5, 3.7, 4.5, 9.3, 12.2, 13.7, 15.6. Phase 6 adds 18 requirements of proposal v3.0 (FR-1.7, 2.6, 2.7, 4.7, 4.8, 5.4, 5.8, 5.10, 6.5, 7.5, 7.6, 7.7, 16.1 to 16.5, 17.1, plus the AI parts of 4.2 and the deletion-policy part of 12.1 already owned), listed in 8.6 and 10.1; total in scope: 82. If a juror asks, say "roadmap" and show proposal 20.4.

**Slip order** (drop in this order, proposal 20.2 v3.0): 1 monitoring simulation (keep the settings screen); 2 re-post clustering of own items; 3 pack variants beyond PCSW and lawyer; 4 the English toggle. **Never dropped:** the emergency window, the six selected steps (the classifier falls back to "cannot assess" if the model cannot load), safe entry, hash-first sealing, threat intake with the account-security checklist, registry labels, the distribution map on fictional data, routing with R10, the pack with the blank certificate, the ladder, the zero-image test.

### 1.5 The selected concept: six steps, screens and endpoints (proposal 6.0)

| Step (proposal 6.0) | Screen | Endpoint | Proof |
|---|---|---|---|
| 1 Pseudonymous case from a file or a suspicious URL | `/app/pin` (code + PIN, nothing else); `/app/seal` (file); `/app/discover` "Paste a link" | `POST /api/discover/by-url` (lookup in the authorised collection, never a fetch) | T-NONAME, T-BYURL |
| 2 AI manipulation assessment | `/app/signals/:id`: file-signals layer + "AI check" layer after a consent card | `POST /api/analysis/image` (the single binary exception, in memory) | T-AI-STATES, T-AI-NOSTORE, T-AI-FALLBACK, T-WORDING |
| 3 Find related copies | `/app/discover` | `POST /api/discover/search` | T-DISCOVER |
| 4 Source graph | `/app/spread/map` (new edge `edited_copy`; "Earliest observed" chip) | (client) | T-EARLIEST |
| 5 AI-guided response assistant | `/app/assist`; emergency window `/app/danger` reachable from every screen | (client; knowledge base bundled) | T-ASSIST, T-EMERGENCY |
| 6 Survivor-controlled export | `/app/pack` "Review what is shared" step → `/app/pack/print` | (client) | T-REDACT, T-PACK |
| D Prevent distribution | `/app/prevent` | (external links only) | T-PREVENT |
| F Identity-exposure threat | `/app/situation`, `/app/threat`, rule R17 | (client) | T-R17 |

---

## 2. Phases, slices and the calendar

### 2.1 The grid (who builds what, every phase)

A **phase** is one working day with a demo-able outcome. A **slice** is one person's share of that phase: one branch, one plan, one PR, a set of paths nobody else may touch that day. Every person builds a slice in every phase, and every module keeps one owner for the whole project, so bugs have an obvious address.

| Phase and day | Outcome after the merge | Taeen | Sara | Raisa | Salwa |
|---|---|---|---|---|---|
| **P0** Mon 7 Dec | Skeleton runs; every route has a placeholder; shared libraries exist | **Spine**: repo, contracts, router, shells, scripts | **Vault**: hashing, crypto, encrypted store, session | **Look and feel**: tokens, UI primitives, i18n, design skill | **Server and seed**: API core, zero-image guard, demo seed and hash recipe |
| **P1** Tue 8 | A survivor can enter safely, seal, get a plan; the front door exists | Safe entry and intake | Sealing (+ receipts API) | Legal routing and plan | Public homepage |
| **P2** Wed 9 | Signals, threats, spread map, monitoring | Signals and account registry | Re-posts and distribution map (+ Telegram API) | Threat response | Survivor-controlled monitoring (+ API) |
| **P3** Thu 10 | Pack, hand-over, follow-up, control, presenter tools | Evidence pack | Hand-over and partner inbox (+ referral API) | Escalation ladder and privacy controls | Presenter launcher and dashboard (+ stats API) |
| **P4** Fri 11 | All six scenarios run end to end; usability session; no new features | Scenarios S1, S3; fixes | Scenario S5; fixes | Scenarios S2, S4; usability session; Q and A cards | Scenario S6; homepage refresh; fixes |
| **P5** Sat 12 | Proven and polished; zero-image proof; real-phone pass | Full demo spec; rehearsal kit | Zero-image proof; real-phone pass | Safety checks; Bangla review | Responsive and accessibility sweep |
| **Sun 13** | Fix only what rehearsal shows; freeze at 18:00, tag `demo-final`; then record the backup video from that tag; rehearse three times | all | all | all | all |
| **Mon 14** | 3-hour on-site sprint, then the 5-minute pitch with live demo | all | all | all | all |

Module owners from P4 on (a bug goes to this person): **Taeen** entry, signals, registry, pack · **Sara** seal, spread, partner (+ receipts, telegram, referral APIs) · **Raisa** legal, threat, ladder, privacy · **Salwa** home, monitor, demo, dashboard (+ monitoring, stats APIs).

Why dependencies never block a slice: inside a phase, slices talk only through the frozen contracts of P0 (section 4) and the demo seed (section 5), never through each other's unmerged code. Each module is usable alone on seeded data from the first hour.

### 2.2 Daily rhythm (Tue to Fri; Sat is shifted)

| Time (Dhaka) | What |
|---|---|
| 09:00 to 09:45 | Start from the last tag (`git switch -c pN/<person> phase-<N-1>`), plan mode, plan approved |
| 09:45 to 13:00 | Build the first half. **13:00 checkpoint:** if less than half is done, apply the slice's cut line now (section 8) |
| 13:00 to 16:30 | Build, test, screenshots at 390 and 1440 px in both languages |
| by 16:30 | `npm run check`, `npm run own`, `code-review`, `simplify`, PR opened |
| 16:30 to 19:00 | Taeen merges (3.3), runs the whole suite on `main`, tags `phase-N`, posts "tag is up". Others rest or do the slice's carry-over on their own branch only |

Saturday: PR rounds at 13:00 and 18:00. Sunday: no new code after 18:00.

**Saturday sweep protocol (P5 finds, owners fix).** The four P5 sweeps (Bangla review, safety, responsive and accessibility, zero-image) look at every module, but a slice may edit only its own modules, so findings travel as issues, never as edits to someone else's files. 09:30 to 11:30: run the sweeps against `main` at tag `phase-4`; each finding becomes an issue `bug(<module>): <screen>, <what>, <expected>`, and for Bangla copy the issue carries the corrected string pair (key, `bn`, `en`). 11:30: Taeen sorts the issues per owner and tags each `must` (breaks the demo or a safety rule) or `should`. 11:30 to 16:30: each owner fixes `must` issues first, then `should`, on their own `p5/<person>` branch (their own modules are already allowed by `extends: person_modules`, so `npm run own` stays green); first PRs go in at the 13:00 round, the rest at 18:00. 18:00 to 19:30: the sweeps re-run only the failed checks on the merged `main`. Raisa's Bangla corrections are therefore applied by the module owner in minutes, who answers the issue with the commit. Raisa's own files in P5 are `safety.spec.ts`, the Q and A cards in `docs/qa/` (the yaml gives `docs/qa/**` to both p4-raisa and p5-raisa; they are different phases, so there is no overlap) and `docs/work/p5-raisa/`.

**Carry-over rule.** Unfinished work and bug fixes stay with their owner and continue on the next days inside the same module, in addition to the new slice, on the same `pN/<person>` branch. This is mechanical, not a favour: `ownership_check.py` lets a slice in phases 2 and 3 also touch the person's own modules, API modules and specs from earlier phases (Appendix C, `slice_paths`), and `lint:spec` proves that this never overlaps another person's paths. Nobody else's module is ever opened this way; a bug there is an issue to its owner. Cut lines exist so carry-over stays small.

### 2.3 Phase 0 timing (today)

Monday is short, so P0 has a hard minimum and a cut line (8.0). Order: **Taeen pushes the `scaffold` commit to `main` within about 90 minutes** (package files with all dependencies, configs, `contracts.ts`), so everyone can start; Sara, Raisa and Salwa open their PRs by about 20:00; Taeen merges those three, then finishes and merges the spine. Target: tag `phase-0` by Tue 08:30, hard limit Tue 10:00. Everything marked "after the cut" in 8.0 is finished by its own P0 owner on Tuesday on a second `p0/<person>` branch ("late P0", 8.0), is not a contract patch, and never blocks P1. **If `phase-0` is not up at 09:00,** nobody writes code: 09:00 to 10:00 is plan mode only (read the proposal sections, write `docs/work/<slice>/plan.md` and the draft Bangla and English strings in `docs/work/<slice>/`), then branch from the tag. The 13:00 checkpoint does not move, so a late tag simply means the cut line is used.

---

## 3. Stack, repository and the conflict-free rules

### 3.1 Stack (fixed in P0; versions are pinned by the lockfiles; nobody upgrades during the build)

| Layer | Choice | Why |
|---|---|---|
| Web | Vite + React + TypeScript (strict), whatever `npm create vite@latest -- --template react-ts` gives on 7 Dec; do not change major versions afterwards | Static build works offline |
| Styling | Tailwind CSS 3 (pin major 3) with CSS-variable tokens; primitives on Radix (`dialog`, `tabs`, `accordion`, `switch`) written by us in `core/ui`, no component generator | Accessible, light, ours |
| Motion | `framer-motion` | Variants; honours reduced motion |
| Routing, state | `react-router-dom` (lazy routes per module), `zustand` for in-memory UI state | Code-split per module |
| i18n | `i18next` + `react-i18next`, one namespace per module, lazy-loaded | No shared translation file |
| Local data | `dexie` (IndexedDB, database name `notes`) + Web Crypto: PBKDF2-SHA-256, 210,000 iterations, to an AES-GCM-256 key from the PIN | Encrypted on-device store (FR-3.4) |
| On-device checks | `nsfwjs` + `@tensorflow/tfjs` with model files copied into `public/models/nsfw/` (no CDN); `exifr`; our own 64-bit DCT pHash (about 60 lines) | Explainable; AD-1 of the proposal: no server AI on intimate images |
| Data files | `yaml` (rules, legal cards, services as lawyer-readable YAML, imported with `?raw`) | A lawyer can read and sign the table |
| Map | `@xyflow/react`, lazy | Labelled edges, pinch zoom |
| PWA | `vite-plugin-pwa`; manifest name and short name **Notes**, `start_url` `/app`, neutral icon | Neutral install (FR-1.1) |
| Fonts (self-hosted) | `@fontsource-variable/source-serif-4`, `@fontsource/inter`, `@fontsource/noto-serif-bengali`, `@fontsource/hind-siliguri` | Works offline and in the printed PDF |
| Icons | `lucide-react` | Consistent line icons |
| API | **FastAPI + pydantic v2 + stdlib `sqlite3`**, uvicorn; each API module creates its own tables at start-up | Proposal 14.2 names FastAPI; no ORM, no migrations |
| Pack PDF | A print route (`/app/pack/print`, `@page` A4) saved with the browser's "Save as PDF" | Chrome shapes Bangla correctly; nothing is uploaded (decision D-1) |
| Tests | `vitest` + `jsdom` + `fake-indexeddb`; `pytest` + `httpx`; `@playwright/test` + `@axe-core/playwright` | Section 9 |
| Lint | ESLint (with `react/jsx-no-literals` and a no-raw-hex rule inside `modules/**`), Prettier | Makes bilingual and token rules mechanical |
| Runtimes | Node 20 or newer, Python 3.11 or newer, git | Taeen has Node 20.18 and Python 3.13 |

**Demo runtime:** `npm run demo` builds the web app and FastAPI serves it and `/api` on **http://localhost:8000**: one process, no internet. **Secure-context trap:** Web Crypto and service workers exist only on `https://` or `http://localhost`. A phone that opens `http://192.168.x.x:8000` can show layouts but **cannot seal or lock**. For real-phone tests use (a) Android + USB: `adb reverse tcp:8000 tcp:8000`, then open `http://localhost:8000` on the phone; or (b) any https tunnel to port 8000 (cloudflared, ngrok or localtunnel; for iPhone this is the only way). Never deploy intimate-image features to a public host; a tunnel carries only fictional data.

### 3.2 Repository layout and the seven conflict-free mechanisms

```
deeptrace/
├─ CLAUDE.md  DEEPTRACE_BUILD_SPEC.md  ownership.yaml  README.md  package.json  package-lock.json
├─ .github/pull_request_template.md   .claude/skills/deeptrace-ui/SKILL.md
├─ docs/  proposal/DeepTrace_Proposal.{md,pdf}   contract-patches.md
│         work/<slice>/{concept,plan,progress,decisions}.md  img/        (one folder per slice)
│         qa/  demo/                                                      (P4 Raisa, P5 Taeen)
├─ scripts/  py.mjs  setup_check.py  check.py  ownership_check.py  demo.py  make_placeholders.mjs
├─ shared/demo-hashes.json  demo-hashes.lock.json  # recipe (picture plus bit flips) and its computed result, read by the TS seed and the Python fixtures
├─ apps/web/  index.html  vite.config.ts  tailwind.config.ts  playwright.config.ts
│  ├─ public/  icons/  models/nsfw/  home/  (images + credits.json)
│  ├─ e2e/  helpers.ts  <slice>.spec.ts  scenario-sN.spec.ts  demo.spec.ts ...
│  └─ src/  main.tsx
│     ├─ core/   contracts.ts routes.ts module.ts router.tsx events.ts api.ts   (frozen after P0)
│     │          shells/ crypto/ hash/ store/ theme/ ui/ i18n/ state/ demo/
│     └─ modules/<id>/  module.ts  pages/  components/  lib/  data/  fixtures/  i18n/{en,bn}.json  *.test.ts(x)
└─ apps/api/  requirements.txt  pytest.ini  .env.example
   ├─ app/  main.py  core/ (settings, db, guard, audit, discovery, contracts, outcomes)
   │        modules/<id>/  __init__.py  router.py  db.py  fixtures/
   └─ tests/  conftest.py  <id>/test_*.py
```

Web modules (15): `entry seal signals legal home pack partner ladder spread threat registry monitor privacy dashboard demo`. API modules (5): `receipts referral telegram monitoring stats`.

1. **Auto-discovery, no central registry.** `core/module.ts` globs `modules/*/module.ts` (`import.meta.glob`, eager); the router, hub tiles, i18n namespaces and demo contributions are built from the manifests. `app/core/discovery.py` imports every `app.modules.<id>.router` with `pkgutil` and mounts it at `/api/<id>`. Adding a module edits no shared file.
2. **One owner per path per phase.** `ownership.yaml` is the law; `npm run own` fails if your branch touches anything outside your slice; `npm run lint:spec` fails if two slices of one phase overlap, a requirement is unassigned or doubled, a route or module has zero or two builders, or `routes.ts` drifts from the yaml.
3. **Frozen contracts.** Shared types, routes, store and events are fixed in P0 (section 4). Module-specific data goes in `case.ext[moduleId]`, a free-form slot only that module writes.
4. **Placeholders for every route from P0.** `scripts/make_placeholders.mjs` generates each module's `module.ts`, one placeholder page per route ("Coming in phase N", bn and en) and i18n stubs from `ownership.yaml`. Owners replace their placeholders; nobody adds a route, so cross-module links work from the first hour.
5. **All dependencies installed in P0.** Lockfiles are never touched in a slice. A missing package is a contract patch.
6. **Per-module everything.** i18n files, fixtures, data, tests and docs live in the module or in `docs/work/<slice>/`. No shared translation file, no shared progress file, no screenshot-diff snapshots (binary conflicts), no generated files in git (`dist`, `test-results`, the SQLite file, `*.tsbuildinfo` are git-ignored).
7. **Whitespace cannot fight.** `.gitattributes` has `* text=auto eol=lf`; Prettier config is frozen; `npm run format` formats only your owned paths (never run Prettier on the whole repo).

### 3.3 Branches and merging

| Step | Who | How |
|---|---|---|
| Start | Builder | `git fetch origin --tags && git switch -c p2/sara phase-1` (P0: from `scaffold`). The branch name **must** be `pN/<person>`; the scripts read it |
| During | Builder | Commit `P2: <what>`; push daily. Never merge another person's branch |
| Contract patch arrives | Builder | `git merge origin/main`. Conflict-free by construction: patches touch only frozen files |
| Finish | Builder | `npm run check && npm run own`, then a PR to `main` with the template (Appendix D) |
| Merge | Taeen | For each PR: `git switch --track origin/pN/<person> && npm run own` (must say OK) → squash-merge on GitHub. After all four: `git switch main && git pull && npm run check:all`, then `git tag phase-N && git push --tags`. Merge order does not matter |
| A merge conflicts anyway | Taeen | That is a bug in `ownership.yaml`, not in anyone's code. Stop, find the overlapping glob with `npm run lint:spec`, fix it as a contract patch, and have the second branch `git merge origin/main` |

Settings: `main` requires a pull request; only Taeen merges (including his own contract patches, which are one-commit PRs he merges himself). Everyone has write access to their own branches.

### 3.4 Contract patches (the only way to change a frozen file)

Trigger: a slice needs a field, route, dependency, shared string or UI primitive that does not exist. **First ask:** can it live in `case.ext[yourModule]`, inside your module, or in an event? About nine times in ten, yes. Otherwise: the builder opens an issue `contract-patch: <exact change>`; Taeen applies it as a one-commit pull request `cp/<n>` that he merges himself (commit `CP-n: ...`; `main` always goes through a PR), adds a line to `docs/contract-patches.md`, and posts in the team chat; everyone runs `git merge origin/main`. **Patches only add** (optional fields, new strings, new dependencies); they never rename or remove. Budget: at most 3 per phase.

---

## 4. Contracts

P0 writes these exactly; field names are final. TypeScript lives in `core/contracts.ts`; Python mirrors of the API shapes live in `app/core/contracts.py`.

### 4.1 Types (`core/contracts.ts`)

```ts
export type Lang = 'bn' | 'en';
export type ISODate = string;                 // new Date().toISOString()
export type Hex = string;                     // lowercase hex
export type ModuleId = 'entry'|'seal'|'signals'|'legal'|'home'|'pack'|'partner'|'ladder'|'spread'
  |'threat'|'registry'|'monitor'|'privacy'|'dashboard'|'demo';
export type ScenarioId = 's1-fake-page'|'s2-threat-shared-phone'|'s3-minor-sextortion'
  |'s4-male-sextortion'|'s5-police-refuse'|'s6-university';
export type Platform = 'facebook'|'telegram'|'whatsapp'|'imo'|'instagram'|'tiktok'|'x'|'website'|'other';

export type Situation = 'image_online'|'fake_image'|'threat_to_share'|'money_demand'|'helping_someone';
export type Wish = 'remove'|'keep_proof'|'talk'|'police'|'not_sure';
export interface TriageAnswers {
  situations: Situation[];
  wishes: Wish[];                              // order = priority (first tapped first)
  setting: 'none'|'university'|'factory';
  survivorGender: 'woman'|'man'|'other'|'prefer_not';   // optional; only used by R13
  helper: boolean; notReady: boolean; wantsCounselling: boolean; policeRefused: boolean; sharedPhone: boolean;
  hasOriginal: 'yes'|'no'|'unknown';           // StopNCII needs the original
  freeText?: string;                           // optional, prompt says "no names or addresses"
}
/** Never persisted. `danger` and `under18` live in memory only (core/state); the age answer is never stored. */
export interface RouteExtras { danger?: boolean; under18?: 'yes'|'unsure'|'no'; pendingMatch?: boolean }

export interface Case {
  id: string; code: string;                    // code like "NT-7K4Q": "NT-" + 4 chars of ABCDEFGHJKMNPQRSTUVWXYZ23456789
  createdAt: ISODate; lang: Lang; triage: TriageAnswers | null;
  contact: { channel: 'none'|'sms'|'email'|'whatsapp'; value?: string };   // default none (FR-1.4)
  controlBefore?: 1|2|3|4|5; controlAfter?: 1|2|3|4|5;                     // FR-9.4
  demo?: ScenarioId;
  ext: Partial<Record<ModuleId, unknown>>;     // module-owned free-form data
}

export type CustodyAction = 'sealed'|'context_added'|'receipt_attached'|'signal_run'|'included_in_pack'
  |'excluded_from_pack'|'exported'|'match_approved'|'deleted';
/** Append-only. entryHash = sha256hex(prevHash + '|' + [id, caseId, evidenceId ?? '', at, action, detail].join('|')); first prevHash = 64 zeros (vector in Appendix E). */
export interface CustodyEntry { id: string; caseId: string; evidenceId?: string; at: ISODate;
  action: CustodyAction; detail: string; prevHash: Hex; entryHash: Hex }

export interface EvidenceContext { url?: string; platform?: Platform; account?: string;
  firstSeenAt?: ISODate; caption?: string; note?: string }
export type SignalState = 'indicators_found'|'no_indicators'|'cannot_assess';
export interface SignalResult { state: SignalState; band: 'low'|'medium'|'high'|null;   // never a percentage
  reasons: { key: 'exif_present'|'exif_stripped'|'recompressed'|'unsupported_format'|'provenance_marker_found'|'no_provenance_marker'; detail?: string }[];
  ranAt: ISODate; includeInPack: boolean }                                              // default false
export interface HashReceipt { sha256: Hex; serverTime: ISODate; sig: Hex }
export interface EvidenceItem { id: string; caseId: string;
  kind: 'image'|'screenshot'|'link'|'message'; sha256?: Hex; phash?: Hex;               // phash: 16 hex chars = 64 bits
  mime?: string; bytes?: number; width?: number; height?: number;
  blobId?: string;                                                                      // encrypted blob, never sent
  nsfw: 'explicit'|'unsure'|'safe'|'not_run';                                            // blurred unless 'safe'
  context: EvidenceContext; receipt?: HashReceipt; signals?: SignalResult; sealedAt: ISODate;
  source: 'survivor'|'threat'|'link_intake'|'monitoring' }

export type RegistryLabel = 'observed'|'survivor_reported'|'reported'|'officially_verified';
export type IncidentType = 'threat'|'manipulated_image'|'distribution'|'money_demand';
export type PackVariant = 'pcsw'|'lawyer';
export type ReportState = 'not_started'|'prepared'|'submitted'|'acknowledged'|'removed'|'refused'|'no_response';
export interface ReportStatus { platform: Platform|'pcsw'|'police'|'committee'; state: ReportState;
  reference?: string; updatedAt: ISODate; simulated: boolean }
export interface RegistryEntry { id: string; caseId: string; username?: string; profileUrl?: string; postUrl?: string;
  platform: Platform; observedAt: ISODate; incident: IncidentType;
  label: RegistryLabel;                         // exactly one (FR-14.2)
  labelEvidence?: string;                       // authority letter reference when officially_verified
  evidenceIds: string[]; reportStatus?: ReportStatus; includeIn: PackVariant[] }

export type RuleId = `R${1|2|3|4|5|6|7|8|9|10|11|12|13|14|15|16}`;
export interface PlanStep { id: string; order: number; titleKey: string; who: string; when: string;   // i18n keys, namespace 'legal'
  action: { kind: 'route'; to: string } | { kind: 'tel'; number: string } | { kind: 'external'; url: string };
  mode: 'do_it_for_me'|'ill_do_it'; fromRules: RuleId[]; done: boolean }
export interface Plan { caseId: string; generatedAt: ISODate; rulesVersion: string; firedRules: RuleId[];
  steps: PlanStep[]; more: PlanStep[]; mediationAllowed: false; legalCardIds: string[] }   // R10: type-level guarantee

export type LadderStepId = 'platform_report'|'stopncii'|'pcsw_complaint'|'s40_tribunal';
export interface LadderStep { id: LadderStepId; status: 'not_started'|'in_progress'|'done'|'skipped'|'escalated';
  checkAt?: ISODate; note?: string; simulatedReply?: string }
export interface CheckIn { id: string; caseId: string; dueAt: ISODate; label: '24h'|'72h'|'7d'|'14d';
  channel: Case['contact']['channel']; state: 'scheduled'|'sent'|'answered'; simulated: true }
export interface Handover { id: string; caseId: string; recipient: 'pcsw'|'nlaso'|'university_committee'|'ngo';
  summary: PackSummary; token: string; createdAt: ISODate; expiresAt: ISODate;
  ack?: { at: ISODate; by: string; note: string; simulated: true } }
/** What a partner may ever receive. No pixels, no blobId, no PIN. Built by core/store/summary.ts. */
export interface PackSummary { caseCode: string; situations: Situation[]; firedRules: RuleId[];
  evidence: { sha256?: Hex; phash?: Hex; sealedAt: ISODate; context: EvidenceContext }[];
  registry: { label: RegistryLabel; platform: Platform; username?: string; postUrl?: string }[]; signalsIncluded: boolean }

export interface MonitoringSettings { caseId: string; enabled: boolean;               // false by default (FR-15.1)
  sources: ('link_watch'|'simulated_public_feed')[]; until?: ISODate; paused: boolean;
  notifications: 'off'|'in_app'; watchId?: string }
export interface MonitoringAlert { id: string; caseId: string; foundAt: ISODate; url: string; channel?: string;
  similarity: 'likely_same'|'possibly_same'; phash: Hex; status: 'pending_review'|'approved'|'dismissed'; simulated: true }
export interface LinkWatchResult { url: string; status: 'live'|'removed'|'unknown'; checkedAt: ISODate; simulated: true }

// ---- CP-14 (Phase 6, additive only) ----
// Situation gains 'identity_exposure'; RuleId gains 'R17'; R10's abuse list gains 'identity_exposure'; ModuleId gains 'discover'|'assist'|'prevent';
// CustodyAction gains 'ai_run'|'redaction_applied'; EdgeLabel gains 'edited_copy'.
export interface AiAssessment { state: SignalState; band: 'low'|'medium'|'high'|null;   // never a percentage
  reasons: ('model_indicators'|'model_no_indicators'|'model_uncertain'|'too_small'|'unsupported_format'|'model_unavailable')[];
  model: { id: string; licence: string }; ranAt: ISODate }
// SignalResult gains `ai?: AiAssessment` (file signals and the AI check are two layers of one result; includeInPack covers both).
// EvidenceItem gains `embedding?: number[]` (768 floats, rounded to 4 decimals; a vector, not an image; never in PackSummary).
export type MatchType = 'exact'|'near'|'edited';
export interface CollectionPost { id: string; platform: Platform; url: string; handle: string; postedAt: ISODate; caption?: string; simulated: true }
export interface DiscoverMatch extends CollectionPost { matchType: MatchType; phashDistance: number;
  similarity: 'likely_same'|'possibly_edited'; earliestObserved: boolean }
// PackSummary gains `redactions?: { kind: 'phone'|'email'|'address'|'own_profile'|'image_preview'|'other'; count: number }[]`
// and `graph?: { nodes: number; edges: number; earliestObservedUrl?: string }`. Values are redacted before the summary is built.

export interface DistNode { id: string; caseId: string; kind: 'post'|'channel'|'page'; platform: Platform; label: string;
  url?: string; postedAt?: ISODate; firstSeenAt: ISODate; views?: number; evidenceId?: string; registryId?: string; simulated: boolean }
export type EdgeLabel = 'observed_forward'|'matching_copy'|'survivor_reported';
export interface DistEdge { id: string; caseId: string; from: string; to: string; label: EdgeLabel; hamming?: number }
export interface OutcomeRow { caseType: Situation; outcome: 'removed'|'complaint_registered'|'referred'
  |'closed_by_survivor'|'no_response'; institution: string; week: string }       // content-free (FR-10.2)
```

### 4.2 Store, session, hashing (P0 Sara; `core/store`, `core/crypto`, `core/hash`)

```ts
export const caseStore = {                       // the ONLY door to case data; async; encrypts transparently
  createCase(lang): Promise<Case>,  getActiveCase(): Promise<Case|null>,
  updateCase(patch: Partial<Omit<Case,'id'|'ext'>>): Promise<Case>,  updateTriage(t: TriageAnswers): Promise<Case>,
  getExt<T>(m: ModuleId): Promise<T|undefined>,  setExt<T>(m: ModuleId, v: T): Promise<void>,
  addEvidence(item: Omit<EvidenceItem,'id'|'caseId'|'sealedAt'>, blob?: Blob): Promise<EvidenceItem>, // appends custody 'sealed'
  updateEvidence(id, patch: Partial<Pick<EvidenceItem,'context'|'receipt'|'signals'|'nsfw'>>): Promise<EvidenceItem>,
  listEvidence(): Promise<EvidenceItem[]>,  getBlob(evidenceId): Promise<Blob|null>,                   // decrypted, local only
  appendCustody(e: {evidenceId?: string; action: CustodyAction; detail: string}): Promise<CustodyEntry>,
  listCustody(): Promise<CustodyEntry[]>,  verifyCustody(): Promise<{ok: boolean; brokenAt?: string}>,
  upsertRegistry(e: Omit<RegistryEntry,'caseId'|'id'> & {id?: string}): Promise<RegistryEntry>,
  listRegistry(): Promise<RegistryEntry[]>,       // active case only: no cross-case query exists
  removeRegistry(id): Promise<void>,
  setPlan(p: Plan): Promise<void>, getPlan(): Promise<Plan|null>,
  setLadder(s: LadderStep[]): Promise<void>, getLadder(): Promise<LadderStep[]>,
  setCheckIns(c: CheckIn[]): Promise<void>, listCheckIns(): Promise<CheckIn[]>,
  addHandover(h: Handover): Promise<void>, listHandovers(): Promise<Handover[]>, updateHandover(id, patch: Partial<Handover>): Promise<void>,
  getMonitoring(): Promise<MonitoringSettings>,   // returns enabled:false defaults if none
  setMonitoring(s: MonitoringSettings): Promise<void>,  // never touches evidence
  upsertAlert(a: MonitoringAlert): Promise<void>, listAlerts(): Promise<MonitoringAlert[]>,
  upsertNodes(n: DistNode[]): Promise<void>, upsertEdges(e: DistEdge[]): Promise<void>,
  getGraph(): Promise<{nodes: DistNode[]; edges: DistEdge[]}>,
  wipeAll(): Promise<void>,                       // deletes the IndexedDB database, local/sessionStorage, locks
};
export const session = { hasPin(): Promise<boolean>, setPin(pin: string): Promise<void>,   // 4 to 8 digits; 6 recommended
  unlock(pin: string): Promise<boolean>,        // false on wrong PIN, nothing shown; after 5 misses wait 30 s (client side)
  lock(): void, isUnlocked(): boolean, startIdleTimer(ms = 120_000): void };               // FR-1.5
export class LockedError extends Error {}       // every caseStore call throws it while locked
export function buildPackSummary(o: { variant: PackVariant; evidenceIds: string[]; registryIds: string[]; includeSignals: boolean }): Promise<PackSummary>;
// core/hash: sha256Hex(bytes), phash(imageBitmap) -> 16 hex chars, hamming(a, b) -> 0..64,
//   HAMMING_LIKELY = 10, HAMMING_POSSIBLE = 14 (bands used by clustering, the map and monitoring; proposal FR-5.1 says calibrated on the fictional set: the calibration is the P1 measurement of 8.1 and these are its starting values; after it they change only by contract patch, and never after Wednesday 09:00)
```

Dexie tables (all declared in P0): `cases, evidence, blobs, custody, registry, plans, ladder, checkins, handovers, monitoring, alerts, nodes, edges, kv`. Each row is `{id, caseId, iv, ct}` with `ct` the AES-GCM ciphertext of the JSON; only `id` and `caseId` are indexed. `kv` holds `salt`, `check` (an encrypted known token used to test a PIN) and `activeCaseId`.

**pHash, exactly:** decode, draw to a 32x32 canvas, luma = 0.299R + 0.587G + 0.114B, 2-D DCT-II, take the top-left 8x8 coefficients, median of those 64 values **excluding the DC term**, bit = coefficient above the median (row-major, first bit is the most significant), 16 lowercase hex characters. Identical files give Hamming 0; the re-encode families of Appendix E must stay at or below 10, unrelated images are about 32 on average.

### 4.3 Events, manifests, shells (P0 Taeen)

```ts
// core/events.ts: typed, in-memory, no persistence
type Events = { 'case:created': {caseId: string}; 'triage:updated': {caseId: string};
  'evidence:sealed': {evidenceId: string}; 'evidence:updated': {evidenceId: string};
  'registry:changed': {id: string}; 'plan:updated': {}; 'ladder:updated': {};
  'monitoring:changed': {enabled: boolean}; 'alert:approved': {alertId: string; evidenceId: string};
  'store:wiped': {}; 'session:locked': {}; 'demo:loaded': {scenario: ScenarioId} };
export const bus: { on<K extends keyof Events>(k: K, f: (p: Events[K]) => void): () => void; emit<K extends keyof Events>(k: K, p: Events[K]): void };

// core/module.ts
export type Shell = 'public'|'app'|'partner'|'print';
export interface ModuleManifest { id: ModuleId;
  routes: { path: string; shell: Shell; load: () => Promise<{default: React.ComponentType}> }[];
  i18n: Record<Lang, () => Promise<{default: Record<string, unknown>}>>;
  hubTiles?: { order: number; route: string; icon: string; titleKey: string; bodyKey: string; show?: (c: Case) => boolean }[];
  demo?: { contribute(caseId: string, s: ScenarioId): Promise<void> };      // called by loadScenario
  api?: Record<string, unknown> }                                           // read-only functions other modules may call
export function getModuleApi<T = Record<string, unknown>>(id: ModuleId): T | undefined;
```

**Cross-module call rule:** you may import another module's code only through the `api` object it exports in its `module.ts`, read-only, fetched with `getModuleApi`. Known uses: `legal.api.route` (used by `threat`), `legal.api.legalCardTitle`.

**Shells.** `AppShell`: tab title "Notes" and neutral favicon; QuickExit top-right on every screen plus Esc twice; language toggle; prototype ribbon; bottom-action slot; **lock guard**: every `/app/*` route except `/app`, `/app/start`, `/app/danger`, `/app/age`, `/app/child`, `/app/pin`, `/app/unlock` redirects to `/app/unlock` while locked. **After a QuickExit** (flag `localStorage['dt.exit']`, neutral, set by QuickExit and cleared by a successful unlock or by tapping Start on `/app`) the exempt list shrinks to `/app` and `/app/unlock`: pressing Back from the search page lands on `/app/unlock` when a PIN exists (else on `/app`), never on an intake screen. The shell also reloads on `pageshow` with `persisted` true, so a back-forward-cache restore cannot show old in-memory state. `PublicShell`: branded title, sticky nav, footer. `PartnerShell`: dark workbench, "Partner view · simulated" ribbon. `PrintShell`: no chrome, print CSS. Unknown paths redirect to `/` or `/app/home`.

**QuickExit (FR-1.2):** `bus.emit('session:locked')` → drop the key → `sessionStorage.clear()` → clear in-memory triage (`danger`, `under18`) → set `dt.exit` → `location.replace('https://www.google.com/search?q=weather')`, or `about:blank` when `navigator.onLine` is false. Data stays encrypted on the device; only delete-all is irreversible. **Limit, stated on the safety page:** a browser's history entries cannot be erased by a web page, so the page says "For the most privacy, use a private window". The URL path of an intake screen in the history is neutral (`/app/...`) and the title is "Notes".

### 4.4 Routes (43, plus 3 in Phase 6 = 46; each built by exactly one slice; `core/routes.ts` must list exactly these, the yaml lint checks it)

| Module (slice) | Shell | Routes |
|---|---|---|
| home (p1-salwa) | public | `/`, `/help` |
| entry (p1-taeen) | app | `/app` S0 neutral landing, `/app/start` S1, `/app/danger`, `/app/age` S2, `/app/child`, `/app/pin`, `/app/unlock`, `/app/situation` S3, `/app/wish` S4, `/app/home` hub |
| seal (p1-sara) | app | `/app/seal` S5, `/app/evidence`, `/app/evidence/:id` |
| legal (p1-raisa) | app | `/app/plan` S7, `/app/law`, `/app/law/:cardId`, `/app/family-card`, `/app/services`, `/app/authorisation` |
| signals (p2-taeen) | app | `/app/signals/:id` S6 |
| registry (p2-taeen) | app | `/app/registry`, `/app/registry/edit/:id?` |
| spread (p2-sara) | app | `/app/spread`, `/app/spread/link`, `/app/spread/map`, `/app/reports` |
| threat (p2-raisa) | app | `/app/threat` B1, `/app/threat/safety` B2, `/app/threat/accounts` B4, `/app/threat/prevent` B5 + B6 |
| monitor (p2-salwa) | app | `/app/monitor`, `/app/monitor/review/:alertId` |
| pack (p3-taeen) | app, print | `/app/pack`, `/app/pack/print` (print shell) |
| partner (p3-sara) | app, partner | `/app/handover`, `/partner`, `/partner/h/:token` (partner shell) |
| ladder (p3-raisa) | app | `/app/ladder` |
| privacy (p3-raisa) | app | `/app/privacy` |
| demo (p3-salwa) | public | `/demo` |
| dashboard (p3-salwa) | partner | `/dashboard` |
| discover (p6-taeen) | app | `/app/discover` (Find copies; URL intake) |
| assist (p6-taeen) | app | `/app/assist` (response assistant) |
| prevent (p6-taeen) | app | `/app/prevent` (StopNCII / Take It Down) |

**Phase 6 (CP-14) adds three routes, 46 in total.** The emergency window is the existing `/app/danger` (rebuilt in P6) plus a header button on every `/app` screen; the redaction review is a step inside `/app/pack`; the source graph is the existing `/app/spread/map`.

Seal's query parameter: `/app/seal?source=threat` sets `EvidenceItem.source='threat'` and the heading "Seal the threatening messages". Dev only: `core/ui/Gallery.tsx` (P0 Raisa) is routed at `/__gallery` by the router when `import.meta.env.DEV`; it is not in the table.

### 4.5 API (prefix `/api`, JSON only)

| Method and path | Slice | Request → response | Must reject |
|---|---|---|---|
| `GET /health` | p0-salwa | → `{ok: true, version}` | |
| *(guard middleware)* | p0-salwa | Every request that carries a body (any method) must have `Content-Type: application/json` and at most **65,536 bytes**, counted while streaming; body-less requests such as `GET` and `DELETE` pass | other content type (`image/*`, `multipart/form-data`, `application/octet-stream`) → **415**; larger body → **413** |
| *(audit middleware)* | p0-salwa | Appends `{at, method, path_template, status}` to table `audit`. **No bodies, no query values, no IPs** (FR-11.2) | |
| `POST /receipts` | p1-sara | `{sha256}` → `{sha256, serverTime, sig}`; `sig` = HMAC-SHA-256(secret, `sha256 + "|" + serverTime`) | not 64 hex chars → 422 |
| `POST /receipts/verify` | p1-sara | `{sha256, serverTime, sig}` → `{valid}` | |
| `POST /telegram/resolve` | p2-sara | `{url}` matching `^https://t\.me/[A-Za-z0-9_]{4,32}/\d+$` → `{channel, post, postedAt, views, forwardedFrom?, phash, simulated: true}` from fixtures | other host or shape → 422; unknown post → 404 |
| `POST /telegram/related` | p2-sara | `{phashes: Hex[], channels: string[]}` → fixture posts **only in those channels** within Hamming 10, each `simulated: true` | empty lists → 422; extra field → 422 |
| `POST /monitoring/watch` | p2-salwa | `{phashes, sources, until}` → `{watchId}` (hashes only) | `until` more than 90 days ahead → 422 |
| `GET /monitoring/alerts?watchId=` | p2-salwa | → fixture matches for those hashes, `simulated: true` | unknown watch → 404 |
| `DELETE /monitoring/watch/{id}` | p2-salwa | deletes the server-side watchlist (proposal 14.3); local evidence untouched → 204 | unknown → 404 |
| `POST /monitoring/linkwatch` | p2-salwa | `{urls: string[]}` → `LinkWatchResult[]` from fixtures | more than 50 urls → 422 |
| `POST /referral/handovers` | p3-sara | `{caseCode, recipient, summary: PackSummary, expiresInHours: 24\|48\|72}` → `{id, token, expiresAt}` | bad enum → 422 |
| `GET /referral/handovers/{id}` | p3-sara | → `{status, ack?}` (survivor polls) | unknown → 404; past expiry → 410 |
| `DELETE /referral/handovers/{id}` | p3-sara | withdraw consent: deletes the row → 204 | unknown → 404 |
| `GET /referral/partner/inbox` | p3-sara | → hand-over list (summary text only) | |
| `GET /referral/partner/handovers/by-token/{token}` | p3-sara | → one hand-over | expired → 410 |
| `POST /referral/partner/handovers/{id}/ack` | p3-sara | `{by, note}` → `{ack}` with `simulated: true` | second ack → 409 |
| `POST /referral/outcomes` | p3-sara | `OutcomeRow` → 201 (writes core table `outcome`) | bad enum → 422 |
| `GET /stats/anonymised` | p3-salwa | → counts by `caseType × outcome`; **any group with n under 10 is omitted** | |
| `POST /analysis/image` | p6-taeen | **The only binary endpoint (CP-14).** Body = the image bytes (`image/jpeg`, `image/png` or `image/webp`), at most **5,000,000 bytes**, with header `X-DeepTrace-Consent: analyse-in-memory`. Decoded with OpenCV from memory, classified by the pretrained model, embedded, and dropped: nothing is written to disk, database, log or cache. → `{assessment: AiAssessment, embedding: number[768]}` | missing consent header → 428; other type → 415; over 5 MB → 413; undecodable → 200 with `cannot_assess` + `unsupported_format`; model missing → 200 with `cannot_assess` + `model_unavailable` |
| `GET /analysis/model` | p6-taeen | → `{available, id, licence, card}` (model card shown in the "About this check" sheet) | |
| `POST /discover/search` | p6-taeen | `{sha256?, phash, embedding?: number[768], limit?: ≤20}` → `{matches: DiscoverMatch[], collection: {name, size, simulated: true}}` searched **only** in the authorised collection | bad hex → 422; embedding not 768 → 422; extra field → 422 |
| `POST /discover/by-url` | p6-taeen | `{url}` (https, at most 300 chars) → `{post: CollectionPost, phash, sha256, embedding}` when the URL is a post of the authorised collection; the server **never fetches** the URL | not https → 422; not in the collection → 404 with "not in the authorised collection" |

Every request model uses pydantic `extra='forbid'`, so a stray `image` field is a 422. **Guard exception (CP-14):** `BodyGuard` lets exactly one path, `POST /api/analysis/image`, carry an image body, only with the consent header, only up to 5,000,000 bytes counted while streaming; every other path keeps the JSON-only, 64 KB rule and T-GUARD stays unchanged. Settings: `DEEPTRACE_SECRET` from `apps/api/.env` (git-ignored; `.env.example` has a fixed "demo only" value), `DEEPTRACE_DB` default `apps/api/deeptrace.db`, `DEEPTRACE_SERVE_WEB=1` to serve `apps/web/dist` with an SPA fallback, CORS allows `http://localhost:5173`. The `outcome` table and its 240 seeded fictional rows (including one group of 7 that must stay hidden) are created by core at start-up, so `stats` has data from day one.

---

## 5. Demo data, rules and plan: the worked scenarios

Everything here is fictional and non-explicit. The expected results below were computed by running the rule table of 5.2 over the six seeds, so P1's tests can assert them literally.

### 5.1 The six scenarios (`core/demo/scenarios.ts`, P0 Salwa)

`loadScenario(id)` wipes the store, sets PIN **2468**, creates the case and every record below, calls each manifest's `demo.contribute`, emits `demo:loaded`, and returns the first route. Scenario 3 creates **no case**: it only opens `/app/age` with "Yes" preselected. In dev, `window.__dt.loadScenario` is exposed (also with `?demo=1`).

| Id | Persona (all fictional; Tanvir and Nabila are created for this spec) | Triage seed | Preloaded records | Opens at | Expected fired rules | Expected plan steps, in order |
|---|---|---|---|---|---|---|
| `s1-fake-page` | **Mitu, 21**: fake page, classmates shared it | situations fake_image, image_online · wishes remove, keep_proof, police · woman · hasOriginal unknown | Link item `facebook.com/fake.page.demo/posts/101` and a screenshot item (pHash `A_origin`, receipt present, nsfw safe); map: page post + 2 group posts (Hamming 3, 5); registry `@fake_profile_21` Observed; ladder step 1 in progress | `/app/home` | R3 R4 R6 R10 | platform_report, seal_evidence (done), pcsw_pack, family_card |
| `s2-threat-shared-phone` | **Shathi, 29**: ex-partner threatens to leak real photos; husband's phone | threat_to_share · keep_proof, police · woman · hasOriginal yes · sharedPhone | 2 threat-message screenshots (`source: threat`); no registry yet | `/app` (neutral, to show QuickExit) | R6 R10 R15 | threat_path, seal_evidence (done), pcsw_pack |
| `s3-minor-sextortion` | **Rakib, 17**: bKash demand | none stored; `under18: yes` in memory only | none | `/app/age` | R2 | child_path |
| `s4-male-sextortion` | **Tanvir, 24**: money demand, "I already paid" | threat_to_share, money_demand · keep_proof, police · man · hasOriginal yes | 1 threat screenshot; `ext.threat.paid = true` | `/app/threat` | R5 R6 R10 R13 R15 | sextortion_mode, threat_path, seal_evidence (done), pcsw_pack |
| `s5-police-refuse` | **Joya, 26**: edited photos on Telegram with her address; works with a caseworker | image_online, fake_image · remove, police · other · helper · policeRefused · hasOriginal no | screenshot item (pHash `B_origin`); no map yet (built live in beat 3); ladder step 3 refused | `/app/spread/link` | R3 R4 R6 R7 R10 R12 R13 | platform_report, pcsw_pack, s40_route, family_card, authorisation |
| `s6-university` | **Nabila, 20**: image shared in a campus group | image_online · remove, keep_proof, police · woman · setting university | Link item; monitoring left off | `/app/plan` | R3 R6 R8 R10 | platform_report, seal_evidence (done), pcsw_pack, committee |

The plan holds 2 to 5 steps (3 to 5 in all six scenarios; 2 is the floor, an empty plan is impossible); the child path is the one exception (a single step, its own screen). Joya is the gender-diverse persona and Shathi the shared-phone one that the plurality test of proposal 8.1 requires; Rakib is the minor, Tanvir the man.

### 5.2 The rules (`modules/legal/data/rules.yaml`, P1 Raisa) and the plan algorithm

`route(triage, extras)` is a pure function. A rule fires when:

| Rule | Fires when | Proposal 10.3 meaning |
|---|---|---|
| R1 | `extras.danger` (or a self-harm choice, or an emergency keyword in the assistant, P6) | Open the emergency window: 999, 109, PCSW (1098 on the child path); offer a caseworker call |
| R2 | `extras.under18` is `yes` or `unsure` | Child path; **returns only R2** (plus R1 if danger), stores nothing |
| R3 | wishes include `remove` | Platform report guide; StopNCII hash if `hasOriginal = yes`; log timings |
| R4 | situations include `fake_image` | Family card; platform report; PCSW; CSA s.2 and s.25 summary |
| R5 | situations include `money_demand` | Sextortion mode: do not pay; Bangladesh Bank 16236 if money has moved |
| R6 | wishes include `police` | PCSW pack; lawyer-ready summary |
| R7 | `policeRefused` | s.40 route: complaint with affidavit to the Cyber Tribunal; refusal log; NLASO 16699 |
| R8 / R9 | `setting` is `university` / `factory` | Committee route **in addition to** police and platform / anti-harassment committee and Amader Kotha |
| **R10** | any of image_online, fake_image, threat_to_share, money_demand | **Never route to pre-case mediation.** The engine has no mediation step at all, and `Plan.mediationAllowed` is the literal type `false` |
| R11 | wishes include `not_sure`, or `notReady` | Seal evidence; gentle check-in or none; show the helpline |
| R12 | `helper` | Written authorisation template (CSA s.40) |
| R13 | P0-P5: `survivorGender` is `man` or `other`. **P6 (D-13): every adult case**; gender is no longer asked | Same routes; lawyer summary lists both CSA s.25 tiers and PCA s.8(2) |
| R14 | wishes include `talk`, or `wantsCounselling` | Partner psychosocial service; 109 |
| R15 | `threat_to_share` and not `image_online` | Threat path (Module B); StopNCII pre-emptive hash (adults with the original) |
| R16 | `extras.pendingMatch` | Show the match to the survivor; never auto-accuse, auto-report or auto-file |
| **R17** (P6) | situations include `identity_exposure` | Threat path; "support first, no police" offered first; redaction review removes identity details; PCSW and NGO legal partners as options (proposal 10.3) |

**Step catalogue** (id · fires from · class · wish it answers · action). Plan = every catalogue step whose rule fired, sorted by class (0 urgent, 1 answers a wish, 2 support), then by the position of its wish in `triage.wishes`, then catalogue order; first 5 become `steps`, the rest `more`; `done` is true for `seal_evidence` when evidence exists. **Floor (the plan is never empty):** every intake question is skippable, so `triage` may be empty. If fewer than 2 steps result (the child path excepted), append `seal_evidence` if absent, then `helplines`, so a survivor who skipped everything still sees "keep what you have" and the helplines. Fired-rule list stays as computed (possibly empty); the "Why am I seeing this?" sheet then says "No answers were given, so this is the starting plan".

| Step id | Rules | Class | Wish | Action |
|---|---|---|---|---|
| `danger_call` | R1 | 0 | | route `/app/danger` |
| `child_path` | R2 | 0 | | route `/app/child` |
| `sextortion_mode` | R5 | 0 | | route `/app/threat/prevent` (do not pay; 16236 if money moved) |
| `threat_path` | R15 | 0 | | route `/app/threat` |
| `review_match` | R16 | 0 | | route `/app/monitor` |
| `platform_report` | R3, R4 | 1 | remove | route `/app/reports` |
| `stopncii` | R3 and `hasOriginal = yes` | 1 | remove | external `stopncii.org` |
| `seal_evidence` | R11, or wish keep_proof | 1 | keep_proof | route `/app/seal` |
| `talk` | R14 | 1 | talk | tel `109` |
| `pcsw_pack` | R6 | 1 | police | route `/app/pack` |
| `s40_route` | R7 | 1 | police | route `/app/law/csa-40` (NLASO 16699 shown) |
| `family_card` | R4 | 2 | | route `/app/family-card` |
| `helplines` | floor only | 2 | | route `/app/services` (999, 109, 1098, PCSW, NLASO 16699, as in the proposal) |
| `committee`, `factory_committee` | R8, R9 | 2 | | route `/app/services` |
| `authorisation` | R12 | 2 | | route `/app/authorisation` |

### 5.3 Demo hashes: computed origins, authored distances (`shared/demo-hashes.json` and `.lock.json`, P0 Salwa; read by the TypeScript seed and the Python fixtures)

Two things must hold at once: a survivor who seals the bundled S1 picture must get exactly the fingerprint that the seeded copies are close to (or the live walk-through of 1.2 does not cluster), and the distances of the seeded copies must be exactly what the story says. So the **origin** hashes are never typed in: they are **computed** from the bundled pictures by the real `phash()` of 4.2 in a real browser, and every other hash is an origin with **named bits flipped** (flipping k bits gives Hamming exactly k).

`shared/demo-hashes.json` (written in P0, by hand) is the recipe. Bit index 0 is the most significant bit of the 16-hex value (row-major, 4.2).

| Key | Recipe | Hamming | Used by |
|---|---|---|---|
| `A_origin` | `phash(core/demo/img/s1-screenshot.png)` | 0 | S1 screenshot; S1 map origin; what a live seal of that picture produces |
| `A_copy1` | A_origin, flip bits 5, 21, 40 | 3 to A | S1 group post 1 |
| `A_copy2` | A_origin, flip bits 3, 17, 30, 48, 59 | 5 to A | S1 group post 2 |
| `B_origin` | `phash(core/demo/img/s5-screenshot.png)` | 0 | S5 screenshot; Telegram fixtures |
| `B_copy1` | B_origin, flip bits 2, 14, 33, 50 | 4 to B | Telegram `1305` |
| `B_copy2` | B_origin, flip bits 7, 16, 27, 38, 45, 61 | 6 to B | Telegram `1311` and `night_feed/58` |
| `feed_A_match` | A_origin, flip bits 9, 44 | 2 to A | S1 monitoring alert "likely same" |
| `feed_B_possible` | B_origin, flip bits 1, 6, 12, 19, 25, 31, 36, 42, 47, 52, 58, 63 | 12 to B | S5 monitoring alert "possibly same" |
| `U_unrelated1` | B_origin, flip every even bit index (32 bits) | 32 to B | Telegram `night_feed/61` decoy |
| `U_unrelated2` | A_origin, flip every odd bit index and bits 0 and 2 (34 bits) | 34 to A | feed decoy |

The flip lists were checked by script: the sets have exactly 3, 5, 4, 6, 2, 12, 32 and 34 members, the two copies of each family are disjoint (so they differ from each other by 8 and 10, both within `HAMMING_LIKELY`).

**How the lock file is made (late P0, Salwa, Tuesday by 12:00, after Sara's `core/hash` is merged).** `apps/web/e2e/p0-salwa.spec.ts` has a test `gen hashes` that runs only with `GEN_HASHES=1`: it opens the dev server, calls `import('/src/core/hash/index.ts')` in the page on both pictures (the same Chromium canvas path that a live seal uses), applies the flips, and writes `shared/demo-hashes.lock.json` (every key to its 16-hex value). Commit it. The default run of the same spec is **T-HASHLOCK**: recompute both origins in the browser and assert they equal the lock; assert every distance of the table exactly; assert the two origins differ by more than 14 bits and every unrelated hash is more than 14 bits from **both** origins; assert each origin has between 20 and 44 bits set (a picture that gives a degenerate hash is redrawn, because flat pictures can). Python reads the lock file only (the Telegram fixtures and `feed.json` store keys such as `"phash": "B_copy1"`, resolved when the fixture loads). The S1 scenario spec of P4 additionally seals the bundled picture through the real file input, asserts the shown fingerprint equals `A_origin`, and asserts that the two seeded copies then cluster with it.

**What a juror sees if they seal their own image:** the real fingerprint of that image, no cluster, no map entry; nothing is faked. The seeded copies attach only to the bundled S1 picture (`/demo` offers it as a download for the presenter; it is also in the repository). Say so if asked: the seed is labelled fictional and so are the copies.

**Telegram fixtures** (`apps/api/app/modules/telegram/fixtures/channels.json`, P2 Sara; channel names are obviously fictional): 

| Post | postedAt (fictional) | views | forwardedFrom | pHash |
|---|---|---|---|---|
| `demo_dhaka_gossip/412` | 2026-11-02T18:20Z | 1840 | none | `B_origin` |
| `demo_campus_talk/77` | 2026-11-02T21:05Z | 920 | `demo_dhaka_gossip` | `B_origin` |
| `demo_city_updates/1305` | 2026-11-03T07:40Z | 2210 | `demo_campus_talk` | `B_copy1` |
| `demo_city_updates/1311` | 2026-11-05T11:00Z | 410 | none (re-upload) | `B_copy2` |
| `demo_night_feed/58` | 2026-11-04T23:15Z | 640 | none | `B_copy2` |
| `demo_night_feed/61` | 2026-11-04T23:40Z | 75 | none | `U_unrelated1` |

**Beat 3 as data:** Joya's caseworker pastes `https://t.me/demo_dhaka_gossip/412` (node 1), then `.../demo_campus_talk/77` (its "forwarded from" gives edge **Observed forward**, node 1 → node 2), then `.../demo_city_updates/1305` (Observed forward, 2 → 3). "Find related posts" sends `phashes [B_origin]` and `channels [demo_dhaka_gossip, demo_campus_talk, demo_city_updates]` and returns `demo_city_updates/1311` (**Matching copy**, Hamming 6). She adds a Facebook link by hand (**Survivor-reported link**). All three labels appear. **Exact result: 5 nodes, 4 edges.** Nodes: `412`, `77`, `1305`, `1311` and the Facebook page `facebook.com/fake.page.demo`. Edges: `412 → 77` and `77 → 1305` (Observed forward, from `forwardedFrom`), `412 → 1311` (Matching copy, Hamming 6; a Matching copy edge starts at the earliest-seen node within `HAMMING_LIKELY` of the new post), `412 → Facebook page` (Survivor-reported; it starts at the node the caseworker picks in "Where did you see this?", default the earliest-seen node). **De-duplication rule:** `/api/telegram/related` returns every fixture post in the linked channels within Hamming 10 (so also 412, 77 and 1305); the client drops any result whose `channel/post` is already a node, which leaves only 1311. `412` carries the "Earliest seen" ribbon. `demo_night_feed/58` exists in the fixtures but is **never returned**, because no linked post is in that channel: this is the live proof that nothing is crawled (Q-N5). The fixture file also holds `feed.json` for monitoring: about 10 public-style posts including `feed_A_match` and `feed_B_possible`.

### 5.4 What "demo-ready" means for the data

Every seeded record carries `demo: <scenario>`; the Prototype ribbon shows on every `/app`, `/partner` and `/dashboard` screen; account names and links are obviously fake (`@fake_profile_21`, `facebook.com/fake.page.demo`, `t.me/demo_*`); the only phone numbers are the real helplines of the proposal (999, 109, 1098, 16699, 16236, PCSW 01320000888) and `01XXXXXXXXX` for anything personal; the six placeholder pictures in `core/demo/img/` are neutral (landscapes, objects), **all lossless PNG**, flat-colour illustrations, at most 30 KB each (the format matters for signals, 8.2).


### 5.5 The authorised collection for Find copies (Phase 6)

`apps/api/app/modules/discover/data/collection.json`, built once by `apps/api/app/modules/discover/build_collection.py` and committed (the script is kept so a juror can see how). It stands in for the "limited, authorised collection of public or synthetic test material" of the selected concept; it is **fictional and badged Simulated**.

| Family | Source picture (fictional, non-explicit) | Posts | Variants (what makes them "edited") |
|---|---|---|---|
| A (S1) | `apps/web/src/core/demo/img/s1-screenshot.png` | 6 | original (exact, by SHA-256) · resized 50% · JPEG quality 35 · centre crop 75% · crop + caption bar drawn on · mirrored + brightness +25% |
| B (S5) | the S5 origin picture of 5.3 | 4 | original · resized 60% · crop 70% · colour shift + border |
| U (decoys) | home-page photographs of `modules/home/assets` (credited) | 6 | none; must **not** match |

Each post has a fictional platform, `https://` URL under a reserved demo domain or `t.me/<fictional>`, a fictional handle and a `postedAt` (the family order is fixed so the "earliest observed" post is known). Stored per post: `sha256`, `phash` (Python port of the 4.2 recipe: white background, 32x32 bilinear, luma, DCT-II, median), `embedding` (768 floats from the same model as `/analysis/image`, rounded to 4 decimals). Pictures are read only by the build script; they are never served.

**Matching rule (T-DISCOVER).** `exact` when SHA-256 is equal; `near` when pHash distance ≤ `HAMMING_LIKELY` (10); `edited` when cosine similarity of embeddings ≥ `EDIT_COSINE` (starting value 0.85; set by the calibration in 8.6 step 3 to sit between the lowest family variant and the highest decoy, and written to `docs/work/p6-taeen/decisions.md`). Similarity words: `exact`/`near` → "likely the same image"; `edited` → "possibly an edited copy". Never "same", never proof. Results sorted by `postedAt`; the earliest matched post carries `earliestObserved: true` and is shown as **"Earliest observed (not necessarily the first or the creator)"**.

---

## 6. Design system, bilingual and mobile rules

P0 Raisa turns this section into `.claude/skills/deeptrace-ui/SKILL.md` and `core/theme/tokens.css`. Name: **calm authority**: trustworthy like a legal service, warm like a counsellor, never alarming. It reads as one family with the sample homepage: deep green, off-white and black, a serif display face, generous rounded photography.

### 6.1 Colour tokens (contrast measured with the WCAG 2.1 formula; body text needs 4.5, large text and UI 3.0)

| Token (CSS variable) | Hex | Role | Pair and ratio |
|---|---|---|---|
| `--paper` | `#F6F3EC` | Page background, off-white | ink on paper 16.7 |
| `--surface` | `#FFFFFF` | Cards, sheets | |
| `--ink` | `#101512` | Text; **QuickExit background** | |
| `--ink-muted` | `#4B5A52` | Secondary text | on paper 6.6, on surface 7.3 |
| `--line` | `#DDD8CC` | Decorative dividers only | 1.3, never a control border |
| `--edge` | `#6F7F75` | Input and control borders | on paper 3.8, on surface 4.2 |
| `--primary` | `#0E4D3A` | Deep green: primary actions, links, focus ring | white on primary 9.8; on paper 8.9 |
| `--primary-hover` | `#0A3A2B` | Pressed and hover | white on it 12.7 |
| `--primary-soft` | `#E2EFE8` | Selected chips, info panels | primary on it 8.3 |
| `--night` | `#0B100D` | Black bands (numbers band, partner shell) | white on night 19.2 |
| `--night-muted` | `#A8B8AE` | Secondary text on night | 9.3 |
| `--accent` | `#E8A33D` | Amber: giant numbers on night, highlights, thin rules | on night 8.9; **never text on light (1.95)** |
| `--accent-ink` | `#8A5A00` | Amber text on light | on paper 5.35; on `--warn-bg` `#FBEFD5` 5.2 |
| `--danger` | `#B3261E` | Errors and the danger screen only; never a fill behind long text | on paper 5.9; on `#FBE9E7` 5.6 |

Evidence-label chips (registry, map edges, pack) are never colour alone: **Observed** = outlined, eye icon; **Survivor-reported** = outlined, user icon; **Reported** = filled `--ink`, send icon; **Officially verified** = filled `--primary`, check-seal icon. Map edges differ by line style as well as colour: Observed forward solid, Matching copy dashed, Survivor-reported link dotted. Do not use orange on white for text; white on `--accent` is 2.2 and is banned.

### 6.2 Type, spacing, shape

- Display (headings, giant numbers): **Source Serif 4** (600, 700) for `en`; **Noto Serif Bengali** (600, 700) for `bn`. UI: **Inter** (400, 500, 600) for `en`; **Hind Siliguri** (400, 500, 600) for `bn`. `html[lang=bn]` switches families, adds about 10 percent line-height (body 1.7), never applies letter-spacing, never uses italics or all-caps.
- Scale, mobile to desktop: display 38 to 72, h1 30 to 44, h2 24 to 32, h3 19 to 22, body **16 minimum in `/app`** (inputs 16 so iOS does not zoom), small 14, micro 12 (badges only).
- 4 px grid. Gutters 16 (phone), 24 (tablet), 32 (desktop). `/app` is a 720 px reading column; the homepage max width is 1200 px.
- Radii: 10 inputs and chips, 16 cards, 28 hero and photo cards, full pills. Shadows soft: `0 1px 2px rgb(16 21 18 / .06), 0 8px 24px rgb(16 21 18 / .07)`.
- Numbers and dates: `core/ui/format.ts` (`num(n, lang)`, `date(d, lang)`) using `Intl` with `bn-BD` or `en-GB` and time zone `Asia/Dhaka`; ASCII digits inside `tel:` and `href`.

### 6.3 Mobile-first rules (the survivor app must be perfect on a phone)

1. Design at **360 to 430 px** first, then 768, 1024, 1440. Test widths in Playwright: 360, 390, 430, 768, 1440. On desktop `/app` is the centred 720 px column with a calm side illustration from 1024 px.
2. **One primary action per screen**, in a sticky `BottomActionBar` that respects `env(safe-area-inset-bottom)` and rises above the on-screen keyboard (use `visualViewport`). `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`; use `svh`/`dvh`, never `100vh`.
3. Tap targets at least 44x44 px; big `ChoiceChips` and cards instead of dropdowns; no hover-only behaviour; sheets slide up from the bottom instead of centred dialogs.
4. **QuickExit is always visible**, top-right, ink background, white label "দ্রুত বের হন" / "Exit" (proposal Appendix C), never red. Esc twice also exits on desktop.
5. No horizontal scroll at 360 px (assert `scrollWidth <= innerWidth`). Bangla strings run about 25 percent longer: design buttons to wrap to two lines, never truncate with an ellipsis. The layout must survive the browser text size set to "very large" (Android font scale 1.3).
6. Forms: labels above fields; numeric PIN uses `inputmode="numeric"`; `autocomplete="off"` on sensitive fields; `autocapitalize="off"` on URLs.
7. Never show a user image unblurred unless classified `safe`; even then small, with a Hide toggle. `/app` stays light (calmer, cheaper screens); only the partner shell is dark.
8. Focus ring: 3 px `--primary` offset 2; every control reachable by keyboard; `aria-live` for toasts; `prefers-reduced-motion` honoured.

### 6.4 Motion (`core/theme/motion.ts`, framer-motion variants)

| Variant | Use | Spec |
|---|---|---|
| `reveal` | Homepage sections on scroll | opacity 0 to 1, y 16 to 0, 0.5 s, ease `[0.22, 1, 0.36, 1]`, once |
| `stagger` | Card grids, chips, list items | children 0.06 s apart |
| `press` | Buttons | scale 0.98 on tap |
| `lift` | Cards on hover, desktop only | y -2, shadow up |
| `stepSlide` | Intake screens, stepper | x 24 to 0 with fade; reversed on Back |
| `sealLock` | **The signature moment** after sealing | (1) the fingerprint path draws 0.8 s, (2) the shackle closes 0.25 s spring, (3) chip "Sealed · 12:41" pops; at most 1.4 s |
| `edgeDraw` | Map edges | stroke-dashoffset 0.6 s, in first-seen order |
| `countUp` | Numbers band | 0 to value over 1.2 s when in view |

With `prefers-reduced-motion: reduce` every variant is a 0.2 s fade and `sealLock` shows its end state.

### 6.5 Voice, imagery, public site versus neutral app

- **Voice:** Bangla first, short plain sentences, "you" (আপনি). Base wording from proposal Appendix C (for example: "এটি আপনার দোষ নয়। সিদ্ধান্ত আপনার।", "ছবিটি আপনার ফোনেই থাকে। আমরা শুধু একটি \"ফিঙ্গারপ্রিন্ট\" রাখি।", "এটি একটি ইঙ্গিত, রায় নয়।"). All Bangla is **draft for native-speaker and expert review** (proposal 8.3, Appendix A item 24); Raisa reads every Bangla string aloud once in P5.
- **Imagery (an ethics rule):** never identifiable people as victims; nothing sexualised or distressing; no hooded hackers or crying women; no blurred nude silhouettes. Use hands holding a phone, Dhaka streets at dusk, rickshaw-art patterns, a campus corridor, a riverside, a tea garden, *nakshi kantha* textures, a padlock or seal motif. Where the photographs come from, who checks them and what happens if they are missing: section 7.1. **Fallback:** the hero and cards use generated SVG patterns (kantha stitch lines in `--primary` on `--paper`); the site is never blocked on photography.
- **Public site (`/`)** shows the DeepTrace brand and defaults to English unless a language was chosen. **The app (`/app`)** shows no brand: tab title "Notes", neutral favicon, default Bangla. `index.html` ships neutral, so a survivor never sees the brand even for a moment; `PublicShell` swaps title and icon at runtime. For the same reason there are no Open Graph tags.

---

## 7. Public homepage (`/`, built in P1 by Salwa; screenshots refreshed in P4)

**Model:** the sample site's layout (full-bleed rounded photo hero, big serif headline, "Get the highlights" horizontal photo-card carousel, black numbers band with one giant figure, photo-and-story sections, calm CTA band, footer with photo credits), re-drawn in section 6 colours. Goal: a jury member, an institution or a family member understands the whole product in two minutes of scrolling. Every section is bilingual, responsive and enters with `reveal`. Salwa writes final `bn` and `en` copy from the proposal sections named; numbers keep their `[n]` reference.

| # | Section | Content (proposal source) | Phone 390 | Desktop 1440 |
|---|---|---|---|---|
| 1 | **Sticky nav** | Wordmark; Highlights · How it works · Law · Who it serves · Institutions · FAQ; EN / বাংলা toggle; **Start privately** button to `/app`; small "Exit" | Wordmark, toggle, Exit, hamburger opening a bottom sheet with the links and CTA | One row; turns solid paper with a shadow after 40 px of scroll |
| 2 | **Hero** | Rounded (28 px) full-bleed image card with a dark-green gradient, photo credit in the corner. Overline "For survivors of image-based abuse in Bangladesh". H1 **"Seal it. Prove it. Get help."** (bn draft: "সুরক্ষিত করুন। প্রমাণ রাখুন। সাহায্য নিন।") and the line "সিদ্ধান্ত আপনার" (the decision is yours). Sub-line from proposal 1. CTAs **Start privately** and **See how it works**. Trust row: No name · No install · Free · বাংলা | Image 72svh, text bottom-left, full-width CTAs | Image 88svh, CTAs inline; image scales 1.04 to 1.0 on load |
| 3 | **Get the highlights** | Carousel of 7 cards (photo or custom UI illustration, title, two lines, "Learn more" anchor): Seal now, decide later (6.3) · Signals, not a verdict (15.3) · Map the spread (6.8) · The right legal route (9, R10) · Before it is shared (6.5) · Follow-up that does not drop you (10.4) · You stay in control (6.7) | Scroll-snap, 85vw cards, dots | 3.5 cards, arrow buttons, drag, `lift` on hover |
| 4 | **Numbers band** (`--night`) | One giant figure in `--accent` with `countUp`: **48.5%** of women know where to report violence [1]. Three smaller: **12%** know the 109 helpline [1] · **213 verdicts in 2,141** Dhaka Cyber Tribunal cases, 2014 to 2022 (verdicts, not convictions) [14] · **60,808** women approached PCSW [13]. A fourth line: **0** intimate images stored by DeepTrace (our design rule, 14.1). Each shows its source | Giant 96 px, others stacked | Giant 200 px left, three figures in a column |
| 5 | **How it works** | Safe entry → What is happening → Seal on your phone → Signals → Your plan → Pack and hand-over → Follow-up (6.2), with the **real screens** as phone mock-ups (screenshots of our own app on seed S1 in `modules/home/assets/screens/`) | Vertical timeline, small phone per step | Sticky stepper: phone pinned right, screen cross-fades as steps scroll |
| 6 | **Watch the spread** | Animated SVG map (not xyflow): origin post, two forwards, two matching copies, one survivor-reported link, `edgeDraw` in first-seen order, label chips, badge "Fictional example"; text from 6.8 with the honest limits ("no crawling, no bulk collection") | Full width, legend below | Map 60 percent left, text right |
| 7 | **If it comes back** | The re-spread loop of section 1.3 as six small steps with the survivor-control line: monitoring is off by default (6.7) | Stacked | Six columns |
| 8 | **Built on Bangladesh law** | Four cards: **CSA 2026 s.25** (publishing or *threatening* to publish; AI content included) · **CSA s.40** (if police refuse, complaint to the Cyber Tribunal) · **PCA 2012 s.4 and s.8(2)** (why we never store images; extortion) · **Evidence Act s.65B(4)** (the certificate page in our pack). Each: "What it means for you" and "Legal information, not legal advice" (9.1, 9.5) | Stacked | 2 by 2 |
| 9 | **Our promises** | The seven promises of 6.1 with icons | One column | 4 + 3 |
| 10 | **Who it serves** | Tabs: Survivors (the four personas' before and after, 6.10) · Families · PCSW and police · Legal aid · Universities · Factories · NGOs; "what they gain" from 13.1 | Scrollable chips | Tabs left, panel right with an image |
| 11 | **For institutions** | Free for survivors, paid by institutions (17.1); 90-day free pilot for universities; price hypotheses from 13.1 (university Tk 1.5 lakh/year, NGO Tk 1.0 lakh/year, RMG sponsor Tk 10 lakh/year), each marked "hypothesis"; break-even line (18.7). CTA **Request a pilot** is a `mailto:` to the team (no form, no backend) | Cards | Three columns |
| 12 | **FAQ and final CTA** | Accordion of 8 answers from section 24: Is it free? · Do you store my photos? (Q-A1) · Does it matter if it is fake? (9.2) · Can you remove content? (Q-A6) · What about Telegram? (Q-N5) · I am under 18 (Q-A9) · Who can see my case? (9.6) · Who built this? (21). Then a calm band "You do not have to do this alone": **Start privately** · **Get help now** (`/help`) | Full width | Two columns |
| 13 | **Footer** | Helplines **999 · 109 · 1098 · PCSW 01320000888 · NLASO 16699**; links `/help`, small "Presenter" to `/demo`; "Prototype with fictional data, built for the AI & TGBV Hackathon (Share-Net, Dhaka, 14 Dec 2026)"; the four names; **photo credits** from `credits.json` | Stacked | Four columns |

`/help`: helplines as large tap-to-call cards, "If you are in danger now, call 999" first, then what to do in the first hour (6.5 B5, 8.4) and a link to `/app`. `robots` is `noindex` on `/app`, `/partner`, `/dashboard`, `/demo`.

### 7.1 Photograph sourcing (P1, Salwa; budget 90 minutes, hard stop Tuesday 14:00)

**Slots:** hero, 7 highlight cards (a card may use an interface illustration instead), 2 story sections, the CTA band: at most 11 images. The target is 8 and the minimum is 0, because the SVG fallback is complete and ships first. Every image is self-hosted in `apps/web/public/home/` (the demo runs offline), WebP, long edge at most 1600 px, at most 250 KB, with explicit width and height.

**Shot list** (obeys the imagery rule of 6.5: no identifiable person, no distress): a Dhaka street at dusk; rickshaw art; a boat on a river at dawn; a hand holding a phone seen from above or behind, no face; a tea stall; a university corridor or gate; rain on a window with a lit room behind; a notebook and pen on a desk; green leaves after rain (matches the palette); *nakshi kantha* fabric close-up.

**Three sources, in this order:**
1. **The team's own photographs** (fastest, no licence risk). Anyone takes them on a phone on Monday or Tuesday; the photographer is the author and gives them to the project. Credit line: `Photo: <name>, given to the project (CC0)`.
2. **Wikimedia Commons**, through its public API, which returns the licence and author with each file: `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch=<terms>&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1600&format=json`. Read `extmetadata.LicenseShortName`, `Artist` and `AttributionRequired`. **Accept only** CC0, public domain, CC BY (any version), CC BY-SA (any version). **Reject** anything NonCommercial, NoDerivatives, "fair use", or without a named author or a licence field.
3. **Unsplash or Pexels**, downloaded by a person in a browser (their licences allow free use; credit anyway). Not scripted.

**Checks.** Claude Code opens every candidate image with the Read tool and rejects any that break the imagery rule. `apps/web/src/modules/home/tools/prep_photos.py` (Pillow) resizes, strips EXIF including GPS, converts to WebP and prints width, height and size. `credits.json` has one entry per file: `file, title, author, source_url, licence, retrieved` (an own photo uses the repository page as `source_url`). **T-CREDITS** (Vitest in `modules/home`): every file in `public/home/` has an entry; every entry's file exists; `licence` is in the accepted list above; `source_url` starts with `https://`; size at most 250 KB; the footer renders every credit.

**Gate.** At Tuesday 14:00 every slot without an approved photograph uses the SVG fallback, and that is what ships. A better photograph can land later (Salwa refreshes the homepage in P4), never as a blocker.

**Quality bar** (P1 checks once with Lighthouse on the built app, mobile profile, and records the numbers; it does not block the merge): Performance 80 or more, Accessibility 95 or more, Best Practices 90 or more; the hero H1 is the LCP element; hero image preloaded; images below the fold lazy; no layout shift from fonts (`font-display: swap` with size-adjusted fallbacks).

---

## 8. Slice briefs

Every brief gives: **Read** (proposal sections, besides your `concept.md`), **Owns** (the authoritative list is `ownership.yaml`), what to **build**, the requirements it is accepted for (**FR**), the **tests** (named in section 9), a **cut line** (apply it at the 13:00 checkpoint if behind), and **accept** (checked at 390x844 and 1440x900, in `bn` and `en`). Each module also fills its i18n namespace (`modules/<id>/i18n/{en,bn}.json`), sets its `hubTiles`, and replaces its placeholder pages. Where a slice owns two modules, plan mode runs twice (0.2).

### 8.0 Phase 0: foundations (Monday 7 December)

**Cut line for the whole phase (needed to start P1):** scaffold and contracts; store, session, crypto, hash; router, shells, QuickExit, lock guard, all placeholders; tokens, fonts, i18n and the primitives Button, Card, ChoiceChips, BottomActionBar, PageHeader, Sheet, Field, StatusBadge, SimulatedBadge, PrototypeRibbon, LanguageToggle, PinPad, Toast; the `deeptrace-ui` skill; API core with the guard; `scenarios.ts` with the triage records of **all six** scenarios (data only, so every P1 plan test has its input) and the full seeds of S1 and S5. **After the cut ("late P0"):** each P0 owner finishes their own items on Tuesday on a second branch of the same name (`git switch -C p0/<person> origin/main`, the same slice `p0-<person>`, so the paths are theirs and the frozen check does not apply); one PR each; Taeen merges them together at about 12:30, runs `npm run check:all` and tags `phase-0b`. These are **not** contract patches and do not count against the budget of 3.4. The list and its owners: **Taeen** PWA manifest and service worker (needed by the offline build, NFR-5, from P5; the check that `npm run demo` works with Wi-Fi off runs on Friday); **Raisa** the primitives outside the cut list (IconButton, Dialog, Stepper, EvidenceLabel, EmptyState, Skeleton, Reveal, Accordion, Tabs, TextArea, Toggle, `format.ts`), due Tuesday 11:00 as her first act, and Gallery polish (P1 slices use only cut-line primitives until `phase-0b`; anyone else who needs another one waits for 11:00 and then runs `git merge origin/main`); **Salwa** the seed records (evidence items, pictures, registry, ladder) of S2, S3, S4 and S6, due Tuesday 12:00 (first needed on Wednesday by p2-raisa, and by the P4 scenarios); **Taeen** `setup:check` niceties.

**p0-taeen: Spine**
- Read: proposal 14, 20, 8.2; this spec 3 and 4. FR-1.2.
- Order of work:
  1. `git init -b main`; root `package.json` with `"workspaces": ["apps/web"]`; `npm create vite@latest apps/web -- --template react-ts`. Install **every** dependency of 3.1 in `apps/web` (runtime: react-router-dom, zustand, i18next, react-i18next, framer-motion, dexie, nsfwjs, @tensorflow/tfjs, exifr, yaml, @xyflow/react, lucide-react, @radix-ui/react-dialog, -tabs, -accordion, -switch, the four fontsource packages; dev: tailwindcss@3, postcss, autoprefixer, vite-plugin-pwa, vitest, jsdom, @testing-library/react, fake-indexeddb, @playwright/test, @axe-core/playwright, eslint with typescript-eslint and react plugins, prettier, concurrently), then `npx playwright install chromium`. Create `apps/api/requirements.txt` (fastapi, uvicorn, pydantic, pyyaml, python-dotenv, pytest, httpx, pillow for the photo prep script of 7.1) and the venv `apps/api/.venv`.
  2. **Push the `scaffold` commit to `main` (tag `scaffold`) within about 90 minutes:** all package files, configs, `core/contracts.ts` (4.1), `.gitattributes`, `.gitignore`, `ownership.yaml`, `scripts/ownership_check.py`, `scripts/py.mjs`, this spec and `CLAUDE.md`, `docs/proposal/*` (copy the Markdown **and** the PDF). Others branch from this tag.
  3. Configs: `vite.config.ts` (alias `@` to `src`; dev proxy `/api` to :8000; Vitest with jsdom and `fake-indexeddb/auto`; PWA with `maximumFileSizeToCacheInBytes` raised so `models/**` and fonts are precached); `tailwind.config.ts` maps the section 6.1 variable names to colours (`paper`, `surface`, `ink`, `muted`, `edge`, `primary`, `primary-soft`, `night`, `accent`, `accent-ink`, `danger`), radii, fonts and the 5 breakpoints; `index.html` neutral (title **Notes**, `lang`, viewport-fit=cover, no brand, no Open Graph); eslint config with `react/jsx-no-literals` for `src/modules/**` (tests excluded) and a rule forbidding `#rrggbb` string literals there.
  4. `core/routes.ts` (only the 43 route strings of 4.4, as one typed array with module and shell, and **no other string starting with "/"** so the lint can read it), `events.ts`, `module.ts` (discovery, `getModuleApi`), `router.tsx` (builds the routes from manifests, asserts single ownership, lazy loads, redirects, dev-only `/__gallery`), `main.tsx`.
  5. `scripts/make_placeholders.mjs`: from the table of 4.4 and `ownership.yaml`, generate for every module a `module.ts`, one placeholder page per route ("Coming in phase N" in bn and en, a Back button) and stub i18n files. Run it once; commit the output.
  6. `core/shells/`: the four shells of 4.3, `QuickExit`, the idle-lock redirect, tab title and favicon switching.
  7. Scripts and repo files: `check.py` (derives the slice from the branch; runs, in order: ownership, ESLint on the slice's owned web paths, `tsc --noEmit` for the web app, Vitest for owned modules, pytest for owned API modules, Playwright for the slice's specs on both projects; for P0 slices also the core tests; for P4 and P5 the person's specs), `setup_check.py` (Node 20 or newer, Python 3.11 or newer, venv with FastAPI importable, Playwright browser, branch name, `lint:spec`), `demo.py` (build the web app, run uvicorn on :8000 with `DEEPTRACE_SERVE_WEB=1`). Root scripts: `dev`, `dev:web`, `dev:api`, `setup:check`, `check`, `check:all`, `own`, `lint:spec`, `demo`, `format`, `test:e2e`, each Python call going through `scripts/py.mjs`.
  8. `e2e/helpers.ts` (6 helpers in section 9.3), `playwright.config.ts` with two projects, `.github/pull_request_template.md` (Appendix D), `docs/contract-patches.md`, README (setup in 5 lines).
  9. Merge Sara, Raisa and Salwa when their PRs arrive, wire the spine to their code, then tag `phase-0`.
- Tests: T-ROUTES; Playwright `p0-taeen.spec.ts`: `/` and `/app` load at both viewports, the `/app` title is "Notes", QuickExit navigates away and clears `sessionStorage`, **Back after QuickExit from `/app/start` and from `/app/pin` lands on `/app/unlock` (S2) or `/app`, never an intake screen**, every placeholder route renders.
- Accept: on all four laptops `npm ci && npm run setup:check` passes (each person runs it first thing Tuesday); `npm run dev` shows every placeholder; `npm run lint:spec` prints `lint OK`.

**p0-sara: Vault**
- Read: proposal 14.1, 8.2, 12 (NFR-2). FR-3.4, FR-3.6.
- Build `core/crypto` (`sha256Hex` on `crypto.subtle`; PBKDF2 key derivation; AES-GCM seal and open with a fresh 12-byte IV per row), `core/hash` (pHash exactly as 4.2, `hamming`, `constants.ts`), `core/store` (`db.ts` with every table, `session.ts`, `caseStore.ts`, `custody.ts` with the hash chain, `summary.ts` with `buildPackSummary`), `core/api.ts` (JSON-only fetch wrapper: **throws on Blob, File, ArrayBuffer or FormData bodies**, refuses bodies over 64 KB, 8 s timeout, returns `{ok:false}` on network failure instead of throwing into the UI).
- Tests (Vitest): T-CRYPTO, T-CUSTODY (Appendix E vector), SHA-256 of "abc" = `ba7816bf...15ad`, `wipeAll` leaves no table, `buildPackSummary` output contains no `blobId` and no `data:` string, `api.ts` refuses a Blob.
- Cut: `buildPackSummary` is late P0 (Tuesday; P3 needs it, not P1).
- Accept: a Vitest "store smoke" creates a case, adds evidence with a Blob, locks, fails to read, unlocks, reads, and verifies custody.

**p0-raisa: Look and feel**
- Read: spec 6; proposal 7.3, 8.1 (Hope, Safety), Appendix C. FR-1.3.
- Build `core/theme` (`tokens.css` with every 6.1 variable, `fonts.ts` importing the four fontsource packages, `motion.ts` with the 8 variants), `core/ui` (Button, IconButton, Card, Sheet, Dialog, Stepper, ChoiceChips, BottomActionBar, PageHeader, StatusBadge, EvidenceLabel, SimulatedBadge, PrototypeRibbon, EmptyState, Toast, LanguageToggle, PinPad, Skeleton, Reveal, Accordion, Tabs, Field, TextArea, Toggle, `format.ts`, `Gallery.tsx` showing each in both languages), `core/i18n` (init, `core.en.json`, `core.bn.json` for shared words: Next, Back, Skip, Not now, Exit, Delete, Cancel, Prototype, Simulated, Locked; lazy namespaces; language persisted in `localStorage['dt.lang']`; default `bn` inside `/app`, `en` on `/`), `core/state/ui.ts` (zustand: lang, toasts, in-memory `danger` and `under18`).
- Write `.claude/skills/deeptrace-ui/SKILL.md` (use `skill-creator`): section 6 verbatim plus the do and do-not list of CLAUDE.md. Done before Tuesday 09:00, because every P1 frontend task loads it first.
- Tests: T-I18N (a Vitest that globs every `modules/*/i18n` and compares the key sets of `en` and `bn`), render tests for PinPad, ChoiceChips, Sheet, EvidenceLabel; Playwright `p0-raisa.spec.ts`: Gallery at 360 and 1440 shows no horizontal scroll in both languages; the toggle flips `html[lang]`.
- **Time budget (estimates, hours after the scaffold):** tokens, fonts, motion 1.0; i18n core and T-I18N 0.75; the 13 cut-line primitives with render tests 2.25; `deeptrace-ui` skill 0.5; Playwright spec 0.5. About 5 hours. The other 12 primitives, `format.ts` and the finished Gallery are late P0, due Tuesday 11:00 (8.0).
- Accept: the Gallery looks finished on a phone; QuickExit, BottomActionBar and PinPad are perfect at 360 px.

**p0-salwa: Server and seed**
- Read: proposal 14.1, 14.3, 20.1, 12 (NFR-1); this spec 4.5 and 5. FR-11.2.
- Build `apps/api`: `app/main.py` (`create_app()`), `core/settings.py`, `core/db.py` (sqlite3 helper; each module's `db.py` exposes `init(conn)`), **`core/guard.py`** (pure ASGI middleware: content type, then a streaming 64 KB count), `core/audit.py`, `core/discovery.py`, `core/contracts.py` (pydantic mirrors with `extra='forbid'`), a placeholder package per API module with an empty `APIRouter`, `tests/conftest.py` (a `client` fixture on a temporary database), `GET /api/health`, optional static serving of `apps/web/dist` with SPA fallback, `.env.example`.
- Build `shared/demo-hashes.json` (the recipe of 5.3); `core/demo/` (`seed.ts`, `scenarios.ts`, six tiny neutral pictures in `core/demo/img/` **with structure** (several shapes and gradients, so the pHash has no ties), `window.__dt.loadScenario` in dev); `apps/web/e2e/p0-salwa.spec.ts` with the `gen hashes` and T-HASHLOCK tests (they run on Tuesday, after Sara's hash is merged). Homepage photographs are **not** a P0 task: the homepage owner sources them in P1 (section 7.1).
- **Time budget (estimates for Claude Code at medium effort, hours of work after the scaffold lands):** API core with guard, audit, discovery and mirrors 2.5; placeholder packages and `conftest` 0.5; `scenarios.ts` triage of all six plus the S1 and S5 seeds and the six pictures 1.5; recipe, loader and spec 0.5. About 5 hours, inside the 7 hours between the scaffold (about 90 minutes in) and 20:00. If at 17:00 less than 3 hours are done, ship the guard, the `scenarios.ts` triage data and S1 only; S5 and the rest become late P0 (Tuesday 12:00).
- Tests (pytest, Vitest): T-GUARD, T-AUDIT, the seed test (each scenario loads; S3 creates no case), T-HASHLOCK (5.3).
- Cut: `core/outcomes.py` (table and the 240 fictional seeded rows, one group of 7; first needed in P3), the seed records of S2, S3, S4 and S6, and the lock file of 5.3 are late P0 (Tuesday 12:00); the triage data of all six scenarios is not.
- Accept: `npm run dev` serves `/api/health`; `window.__dt.loadScenario('s1-fake-page')` fills the store.

### 8.1 Phase 1: enter, seal, know the law, front door (Tuesday 8 December)

**p1-taeen: Safe entry and intake** (module `entry`)
- Read: proposal 6.1, 6.2, 8.1, 8.2, 8.4, 7.3, Appendix C. FR-1.1, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4.
- Build: `/app` S0 looks like a plain notes app ("Notes", empty list, small "Open"); `/app/start` S1 ("আপনি এখানে নিরাপদ", language chips, a tip on private browsing and clearing history (8.2), "Is someone in danger right now?"; Yes goes to `/app/danger`); `/app/danger` (999 and 109 tap-to-call, offer a caseworker call, simulated; no red background); `/app/age` S2 (Yes / No / Not sure; Yes or Not sure goes to the child path; the answer is kept **in memory only**); `/app/child` (calm explanation, 1098, 109, 999, PCSW, Take It Down, a trusted-adult prompt, "we are not saving anything"; no upload or describe prompt anywhere; **writes nothing**); `/app/pin` (4 to 8 digits, 6 recommended; shows case code; optional contact channel, default none); `/app/unlock` (wrong PIN shakes and shows nothing; "forgot PIN" opens a confirmation sheet that deletes everything); `/app/situation` S3 (five situations as chips, optional setting, optional gender with "prefer not to say" default, "I am helping someone", "do you still have the original photo?", optional text with "no names or addresses"); `/app/wish` S4 (five wishes, order kept; plus "I am not ready to decide"); `/app/home` hub (case code, "Your next step" from the plan or "Seal evidence", tiles from every manifest, delete-all in the overflow menu, self-rated control 1 to 5 once, saved as `controlBefore`).
- Motion: `stepSlide` between S1 and S4; chips `stagger`; PIN dots pulse.
- Tests: T-CHILD, T-LOCK, triage mapping; Playwright `p1-taeen.spec.ts`: S0 to hub journey at both viewports, wrong PIN shows nothing, child path, QuickExit from S3.
- Cut: the caseworker-call offer on `/app/danger`; the contact-channel chooser (default none only).
- Accept: every screen perfect at 360, 390, 1440 in both languages; auto-lock after 2 min returns to `/app/unlock`; hub shows every module's placeholder tile.

**p1-sara: Sealing** (module `seal`; API `receipts`)
- Read: proposal 6.3, 6.4, 8.2, 15.1, 15.3, 9.5, Appendix A item 20. FR-3.1, 3.2, 3.3, 3.5.
- Build `/app/seal` S5: pick a file or screenshot (`accept="image/*"`) or "add a link only"; on-device check (skeleton while the model loads the first time); image shown **blurred** unless classified `safe`, with a content warning; context fields (link, platform chips, account, first seen, caption); Seal triggers `sealLock`, shows "Sealed · time · fingerprint <first 8 hex>...", then offers "Get a time receipt (sends only the fingerprint)". `/app/evidence` (list; thumbnails blurred unless safe; receipt tick) and `/app/evidence/:id` (fingerprints with copy buttons, context, **custody log** timeline with "Chain intact" from `verifyCustody`, receipt, "Run signal check" linking to `/app/signals/:id`). `?source=threat` as in 4.4. API `POST /api/receipts` and `/verify`.
- Classifier (fail-closed): load nsfwjs lazily from `public/models/nsfw/` only; **starting thresholds** `Porn + Hentai + Sexy` at least 0.25 is `explicit`, at least 0.10 is `unsure`, else `safe`; error or 8 s timeout is `unsure`. Calibrate on the fixture pictures and record the final numbers in `docs/work/p1-sara/decisions.md`. If the model cannot be bundled offline by 13:00, ship "every image is `unsure`" (always blurred): still fail-closed, still demoable.
- Fixtures: `modules/seal/fixtures/` holds 4 families of the same neutral picture (original, crop, re-encode at quality 60, screenshot of a screenshot) plus 4 unrelated pictures and `pairs.json`; used by T-PHASH and by P2's clustering tests. Record the measured Hamming distances in `docs/work/p1-sara/calibration.md`. **This is the whole calibration of FR-5.1:** if the real re-encodes stay at or below 10, the constants stay; if one is above 10, Sara asks for one contract patch (to `HAMMING_LIKELY`, at most 11 so the 12-bit "possible" fixture stays "possible", before Wednesday 09:00). The recipe of 5.3 still holds, because its distances are bit counts (2 to 6 and 12). After Wednesday 09:00 the constants are frozen.
- Tests: T-PHASH, T-FAILCLOSED (including a corrupt file: "We could not read this file. Try a screenshot instead.", nothing sealed, nothing sent), pytest receipts (happy path, invalid hex 422, signature verifies, tampered fails); Playwright `p1-sara.spec.ts`: seal a fixture at both viewports, sealed chip visible, custody log has 2 or more entries, **T-NOUPLOAD**.
- Cut: crop and screenshot-of-screenshot families (keep original and re-encode); the verify endpoint.
- Accept: sealing a 2 MB screenshot takes under 3 s on a mid-range phone excluding first model load.

**p1-raisa: Legal routing and plan** (module `legal`)
- Read: proposal 9 (all), 10.1 to 10.3, 10.6, 8.5, 7.3, Appendix C. FR-6.1 to 6.4, 8.1, 8.5, 11.1.
- Data in `modules/legal/data/`: `rules.yaml` (`version`, `last_verified`, `signed_off_by: "pending counsel review"`, R1 to R16 as in 5.2 with `if`, `then`, `why`, `ref`); `cards.yaml` (ten cards, ids `csa-2 csa-25 csa-30-46 csa-40 pca-4 pca-8 evidence-65b no-mediation child pdpo`; each has bn and en title, "what it means for you", "what to do", citation, `last_verified`, and "Legal information, not legal advice"); `services.yaml` (999, 109, 1098, PCSW 01320000888 with its email, NLASO 16699, Bangladesh Bank 16236, StopNCII, Take It Down, university committee, Amader Kotha; entries whose number is not in the proposal are listed **by name only**, each with owner, hours, cost, `last_verified`, and a phone-verified tick). **Staleness:** any card or service whose `last_verified` is over 90 days old shows a "Needs re-checking" chip (NFR-9).
- Engine `lib/route.ts`: pure `route(triage, extras)` returning `{firedRules, steps, more, legalCardIds, mediationAllowed: false}` by 5.2; exported as `legal.api.route`. Regenerate the plan on `triage:updated`.
- Screens: `/app/plan` S7 (2 to 5 numbered step cards with who, what, when; each "Do it for me" deep link or "I will do it" mark done; "Why am I seeing this?" sheet with rule ids, citations and the rules version; plum-free banner "Mediation is not used for image abuse cases" linking to card `no-mediation`; "not ready?" path for R11); `/app/law`, `/app/law/:cardId`; `/app/family-card` (large Bangla, one printable page, "real or fake, it is an offence and not their fault" from Appendix C); `/app/services`; `/app/authorisation` (s.40 template, no real names, print view).
- Tests: T-RULES, T-SCEN (the table of 5.1, literally), T-R10, T-STALE; Playwright `p1-raisa.spec.ts`: seed S1 → plan shows 4 steps and the R10 banner, "why" sheet opens, a fresh case with every intake question skipped shows `seal_evidence` and `helplines` (never a blank plan), family card has a print button, services at both viewports.
- Cut: cards beyond `csa-25 csa-40 pca-4 evidence-65b no-mediation child`; the print view of the authorisation.
- Accept: all six scenarios, and a case with every question skipped, give a sensible plan in both languages; Raisa reads each Bangla card aloud once.

**p1-salwa: Public homepage** (module `home`; also `/help`)
- Read: spec 6 and 7; proposal 1, 3.1, 6.1 to 6.10, 9.1, 13.1, 17.1, 18.7, 24, 26 (reference list). FR: none (it serves the jury and NFR-8).
- Build all 13 sections of section 7 as components inside the module (`HeroImageCard`, `HighlightsCarousel` with scroll-snap and keyboard support, `NumbersBand`, `HowItWorks`, `SpreadMiniMap` as SVG, `LoopSteps`, `LawCards`, `Promises`, `ValueTabs`, `InstitutionOffer`, `Faq`, `CtaBand`, `Footer`) and `/help`. Screens inside phone mock-ups come from seed S1 screenshots taken on Wednesday evening and replaced in P4.
- Tests: Playwright `p1-salwa.spec.ts` at both viewports: all 13 sections present, no horizontal scroll, the toggle changes the H1, **Start privately** lands on `/app` with title "Notes"; one Lighthouse run recorded in `docs/work/p1-salwa/progress.md`.
- Cut: sticky stepper (use the vertical timeline everywhere), the tabs panel image, carousel arrows (keep swipe).
- Photographs: section 7.1 (SVG fallback first, photographs as they are approved; T-CREDITS). Accept: looks finished on a real phone; every figure has its source; every photo is credited.

### 8.2 Phase 2: signals, spread, threats, monitoring (Wednesday 9 December)

**p2-taeen: Signals and account registry** (modules `signals`, `registry`)
- Read: proposal 15 (all), 6.6, 22 (risks 4, 18), Q-A2, Q-N1, Q-N4. FR-4.1 to 4.4, 4.6, 14.1 to 14.5.
- `signals`, `/app/signals/:id` S6: reads the item from `caseStore`, runs on-device heuristics, saves `SignalResult`. **Rules:** unsupported format or decode failure is `cannot_assess` (band null). Otherwise count two reasons, and only for JPEG files: `exif_stripped` (no EXIF block) and `recompressed` (quality estimated from the quantisation table is below 85); a decodable PNG, WebP or other non-JPEG file has no countable reason. 0 is `no_indicators` (band null), 1 is `indicators_found` band low, 2 is band medium. **Provenance marker (FR-4.2, tagged P):** for every decodable file, a byte scan for a C2PA/JUMBF block (the ASCII labels `jumb` and `c2pa`) adds exactly one informational reason, `provenance_marker_found` or `no_provenance_marker`. It is shown in the reasons list but **never counted toward the band**, so beat 4 stays `no_indicators`. The manifest is **not read or verified** in the prototype (full Content Credentials reading is FR-4.5, tagged R), and the screen says so in one line. **Seed format:** the S1 screenshot item is a PNG (5.4), so beat 4 is deterministic: `no_indicators`. The `reasons` in the result carry plain wording "This file was re-saved or had its camera data removed. That happens to most pictures forwarded on messaging apps, real or not." so a juror who feeds in a forwarded real photo sees an honest hint, not a verdict. Show the headline in one of three states, "No indicators found. This does not mean the picture is real", the reasons, the mandatory disclaimer linking to the law card (FR-4.3), a toggle "Include this in my pack" **off by default**, and "Ask an expert to review" opening a sheet badged Simulated (FR-4.6). Never a percentage; never a detector score. State that these are weak hints and publish no accuracy number (proposal 15.4).
- `registry`: `/app/registry` (entries grouped by platform, label chips, incident type, evidence count, report status, include-in-pack toggles, a permanent note "Private to this case. Never shared, never matched against other people's cases") and `/app/registry/edit/:id?` (username, profile link, post link, platform, time, incident type; **label as a radio group with exactly one choice**; "Officially verified" needs an authority reference and says "only from an authority's written response"; link sealed evidence; **no free-text notes about the person**; a PCA s.13 false-case warning). Export `registry.api.validateEntry`.
- Tests: T-SIGNALS (fixtures `modules/signals/__fixtures__/stripped-q60.jpg` and `exif-q92.jpg`, each under 20 KB, made once from any neutral landscape with an image editor and committed), T-REG1, T-NOXCASE; Playwright `p2-taeen.spec.ts`: S1 item → signals headline, band chip, toggle default off; add a registry entry with exactly one label.
- Cut: the expert-review sheet text beyond one paragraph; registry grouping (flat list).
- Accept: a juror cannot get the signals screen to say "real" or "fake" by any input.

**p2-sara: Re-posts and distribution map** (module `spread`; API `telegram`)
- Read: proposal 6.8 (all), 6.4, 14.1, 22 (risks 22, 23, 24), Q-N2, Q-N5, Q-N6. FR-5.1, 5.2, 5.3, 5.5, 5.6, 5.7, 5.9.
- `/app/spread`: clusters of the survivor's own items within `HAMMING_LIKELY`, labelled "likely the same image" (a user can ungroup), timeline of first and last seen with platform, and the note "We never crawl the web or search faces". `/app/spread/link`: paste `t.me/<channel>/<post>` → `POST /api/telegram/resolve` → a card (channel, post, time, views, forwarded from) → "Seal this link" (a link-only item, no pixels) → "Find related posts in the channels linked to this case" → `POST /api/telegram/related` with **only this case's pHashes and the channels already linked** → new nodes. Badge "Simulated · fictional channels". `/app/spread/map`: `@xyflow/react`, lazy; **nodes are posts and pages only** (a channel is the subtitle of its post nodes; `kind: 'channel'` is not created in the prototype); the earliest **observed** post carries an "Earliest seen" ribbon (never "origin"); edges per 4.1 with the line styles of 6.1; legend always visible; on mobile fit-to-view, pinch zoom, tap a node for a bottom sheet with details and registry status; the note "never claims who created the image". `/app/reports`: report text for Telegram (message, channel, bot; in-app report or `abuse@telegram.org` only if that address is in the proposal, otherwise "use Telegram's in-app report"), Facebook, Instagram and a generic one, pre-filled from the map and registry; "Copy text" and "Mark as submitted" update `ReportStatus` (simulated). New channels are added to the registry as `observed` through `caseStore`.
- **Child-content stop (FR-5.9):** if the case is under-18 or unsure, or the survivor ticks "this involves someone under 18" anywhere here, all processing stops and the app routes to `/app/child`.
- API: fixtures of 5.3; every response `simulated: true`; **no pixels exist on the server, even for fixtures**.
- Tests: T-CLUSTER, T-EDGES, T-CHILDSTOP, pytest T-ANCHOR (also: `demo_night_feed/58` is never returned in the beat-3 flow; a body containing `image` is rejected); Playwright `p2-sara.spec.ts`: seed S5, paste the three links, find related, add the Facebook link by hand; the map shows exactly **5 nodes** (`data-testid=map-node`), **4 edges** (`map-edge`) and **3 distinct labels** (`observed_forward` twice, `matching_copy` once, `survivor_reported` once), `demo_city_updates/1311` among them and `demo_night_feed/58` absent, at both viewports.
- Cut: `/app/reports` beyond Telegram and Facebook; timeline polish.
- Accept: the five-node map of beat 3 (4 edges, legend visible) is readable on a 390 px phone without zooming.

**p2-raisa: Threat response** (module `threat`)
- Read: proposal 6.5, 8.4, 10.3 (R5, R15), 22 (risk 21), Q-N3, Q-A12, Appendix A items 28, 29. FR-13.1 to 13.6.
- `/app/threat` B1 (tap-only: threatens to share · wants money · wants more pictures · I already paid or sent; "already paid" shows the Bangladesh Bank 16236 card and "it is not your fault"); `/app/threat/safety` B2 (danger first; "does this person live with you or use your phone?"; if yes the plan hides steps that could alert them, moves them last with a warning and promotes QuickExit); B3 seals through `/app/seal?source=threat`, and on return offers "add this account to your registry as Survivor-reported"; `/app/threat/accounts` B4 (checklist for Facebook, Messenger, WhatsApp, Instagram, Gmail, Telegram, imo: change password, two-factor, sign out unknown sessions, check recovery email and phone, check who can see friends; progress saved in `case.ext.threat`; each item links to the platform's official help page, with URLs in `data/platforms.yaml` **verified by hand on Thursday 10 Dec**, until then marked "to verify"); `/app/threat/prevent` B5 and B6 (the rule-based plan from `legal.api.route`: do not pay or send more; keep the chat but stop replying; **block but do not delete**; report in the platform; **StopNCII hash before anything is shared** for adults with the original, or Take It Down and 1098 for under-18; legal routes CSA s.25, PCA s.8(2), PCSW, NLASO 16699; prepared report text with simulated status).
- Tests: T-THREAT; Playwright `p2-raisa.spec.ts`: seed S2 → threat → seal threats → registry entry; seed S4 → "already paid" shows 16236; checklist progress persists after reload (PIN 2468).
- Cut: platforms beyond Facebook, WhatsApp, Telegram, Instagram; report-text variants.
- Accept: S2 and S4 run end to end in under 60 s at 390 px.

**p2-salwa: Survivor-controlled monitoring** (module `monitor`; API `monitoring`)
- Read: proposal 6.7 (all), 9.6 (monitoring row), 14.3, 22 (risks 19, 20), Q-N2. FR-15.1 to 15.5.
- `/app/monitor`: three mode cards (**Manual, default** · Opt-in monitoring · Evidence only); opt-in needs sources (Link watch · Simulated public feed, badged), duration 7, 30 or 90 days, notifications (Off by default · In-app only, "nothing on the lock screen"); Pause, Resume, Stop (Stop calls `DELETE /api/monitoring/watch/{id}`); the line "Stopping never deletes your sealed evidence"; the defaults table of 6.7 as "Your controls"; link-watch list with live, removed or unknown and a checked-at time. `/app/monitor/review/:alertId`: potential match with URL, channel, time, similarity band (`likely_same` for Hamming up to 10, `possibly_same` for 11 to 14), never "identical" or "proof"; **Add to my case** (link-only evidence item, registry entry labelled Observed, map node and `matching_copy` edge, custody `match_approved`, rule R16) or **Not mine**. In-app notice "You have an update in Notes", content-free.
- API: `feed.json` of about 10 public-style posts including `feed_A_match` and `feed_B_possible`; alerts only for the hashes the client sent; watchlist stored while monitoring is on and deleted when it stops.
- Tests: T-MON-OFF, T-MON-KEEP, T-MON-APPROVE, pytest (`until` over 90 days 422; alerts only for sent hashes; linkwatch over 50 urls 422; delete then alerts 404); Playwright `p2-salwa.spec.ts`: seed S1 → opt in → alert → approve → map shows the new node.
- Cut: link-watch list (keep the settings screen and the alert flow); duration choices beyond 30 days.
- Accept: monitoring is off for every new case; the review screen cannot be reached without opt-in.

### 8.3 Phase 3: pack, hand-over, follow-up, control, presenter tools (Thursday 10 December)

**p3-taeen: Evidence pack** (module `pack`)
- Read: proposal 9.5, 9.1 (Evidence Act rows), 8.2 (watermark), 6.10, Q-A3. FR-7.1 to 7.4.
- `/app/pack`: choose variant (PCSW or police · lawyer; committee and platform shown as "coming"), tick evidence, registry entries (by `includeIn`) and signals (only those with `includeInPack`), optional recipient name, Preview. `/app/pack/print` (PrintShell, A4 `@page`, Bangla through the self-hosted fonts): (1) cover with case code, date, recipient and the watermark "Prepared by the survivor with DeepTrace · For <recipient> only · Case <code> · Not an official document"; (2) what happened (situations; free text only if the survivor opts in); (3) evidence table: SHA-256, pHash, sealed time, receipt time, context, **no images**; (4) custody log with chain status; (5) registry entries **with labels printed**; (6) distribution summary (nodes, edges, labels, "earliest observed", never "origin"); (7) signals only if included, with the disclaimer; (8) legal summary from `firedRules` (lawyer variant lists sections and the lower CSA tier for R13; PCSW variant a complaint-ready list); (9) **blank Evidence Act s.65B(4) certificate page** with fields and signature lines for a responsible official, and the honest sentence "the custody log supports s.85B; s.88A does not presume who sent a message; this pack supports, and does not replace, the certificate". "Save as PDF" calls `window.print()`.
- Tests: T-PACK; Playwright `p3-taeen.spec.ts`: seed S1 → print page has the s.65B(4) heading and no `<img>` with a blob or data source; read the saved PDF back with the `pdf` skill once.
- Cut: the lawyer variant's section list (reuse PCSW layout); the distribution table.
- Accept: the PDF saved from Chrome looks professional in `bn` and `en`.

**p3-sara: Hand-over and partner inbox** (module `partner`; API `referral`)
- Read: proposal 10.2, 10.5, 10.6, 14.4 (fake link row), 9.6 (consent row), Q-A7, Q-N7. FR-8.2, 8.3, 8.4, 10.1.
- `/app/handover`: **consent screen** with recipient chips (PCSW, NLASO, University committee, NGO; all fictional in the demo), the list "They will receive: ..." and "They will NOT receive: your images, your PIN, ...", expiry 24, 48 or 72 h, no pre-ticked box; Send calls `POST /api/referral/handovers` with `buildPackSummary`, shows the one-time link and "Waiting for partner", polls the acknowledgement (badge Simulated, shows the partner's **first name or role only**); a "Simulate no reply" demo button shows the app offering the next best route; **Withdraw** deletes the server copy and says that what a recipient already holds cannot be recalled. `/partner` (dark shell, inbox: code, recipient, received, expires, status), `/partner/h/:token` (summary without pixels, "Acknowledge" with a note, "Pack not usable" with a reason (10.6), "Record outcome" posting an `OutcomeRow`).
- Tests: T-HANDOVER; Playwright `p3-sara.spec.ts`: hand over, open the partner page in a second tab, acknowledge, the survivor sees it; T-NOUPLOAD again on this flow.
- Cut: "Pack not usable"; the 24 and 48 h options.
- Accept: the round trip works on one laptop with two tabs in under 30 s.

**p3-raisa: Escalation ladder and privacy controls** (modules `ladder`, `privacy`)
- Read: proposal 10.4, 10.1, 10.5, 9.6, 8.1, 19.5, Q-A6, Q-A8, Q-A9. FR-9.1, 9.2, 9.4, 12.1.
- `/app/ladder`: timeline of the four steps of 10.4 with status chips and check times (24 h, 48 to 72 h, 7 d), the sentence "these time checks are our design, not legal deadlines", "Police refused?" marks R7 and opens `/app/authorisation`, check-ins at 24 h, 72 h, 7 d, 14 d shown as scheduled, content-free and **Simulated** (FR-9.2), "Simulate partner reply" demo button, and "How in control do you feel now?" 1 to 5 saved as `controlAfter` and shown beside `controlBefore`. `/app/privacy`: layered consent (what is on the phone; what is on the server: hash receipts, hand-over summaries, watch hashes; what is never collected), withdraw each server item where an endpoint exists, **Delete everything** with a typed confirmation ("DELETE" or "মুছুন") calling `wipeAll()` and returning to the neutral `/app`; a short honest note that a short PIN can be guessed if someone holds the unlocked phone's data.
- Tests: T-LADDER, T-WIPE; Playwright `p3-raisa.spec.ts`: seed S5 → ladder shows step 3 refused and offers step 4; delete-all returns to `/app` with an empty store.
- Cut: check-in channel detail; withdraw per item (keep delete-all).
- Accept: delete-all leaves nothing in IndexedDB (DevTools, Application).

**p3-salwa: Presenter launcher and dashboard** (modules `demo`, `dashboard`; API `stats`)
- Read: proposal 20.1, 20.3, 10.5, 12 (NFR-12), Appendix B, Q-A5, Q-A8. FR-10.2.
- `/demo` (public shell, `noindex`): six scenario cards (persona, one-line story, what to show), each with **Load** calling `loadScenario` and navigating to the scenario's first route; **Reset demo**; the demo PIN shown; the **7-beat strip** of 10.3, each beat a deep link, keyboard shortcuts 1 to 7; a presenter checklist (offline, ribbon, network panel). `/dashboard` (partner shell, "Mock data" and "Simulated" badges): counts by case type and outcome from `GET /api/stats/anonymised`, the banner "Groups under 10 are hidden to protect privacy (k at least 10)", two simple CSS or SVG bar charts, `countUp` on the numbers.
- Tests: T-K10 (insert 9 of one kind, it must be absent), seed test that each beat link resolves to a built route; Playwright `p3-salwa.spec.ts`: `/demo` → load S1 → beat links land on the right screens.
- Cut: keyboard shortcuts; the second chart.
- Accept: the presenter can run all 7 beats from `/demo` in under 2 minutes typing only the PIN.

### 8.4 Phase 4: join-up (Friday 11 December). No new features.

All slices extend their person's modules (`extends: person_modules`); new files are only scenario specs and docs. A bug in someone else's module becomes an issue to its owner (`bug(<module>): ...`), fixed by that owner the same day.

| Slice | Work |
|---|---|
| p4-taeen | Write `scenario-s1.spec.ts` (the Mitu table of 1.2, step by step) and `scenario-s3.spec.ts` (child path leaves IndexedDB empty); fix own modules; first full run of `npm run check:all` on `main` at 09:30 and post the bug list per owner |
| p4-sara | `scenario-s5.spec.ts` (beat 3 as data, 5.3, plus s.40 and authorisation); fix own modules; check that the bands are unchanged and the clustering still agrees with 5.3 (no tuning in P4); sealing speed |
| p4-raisa | `scenario-s2.spec.ts` (shared phone: QuickExit, threat, seal, registry) and `scenario-s4.spec.ts` (man, money demand, R13); **11:00 usability session with 5 reviewers who are not survivors** (NFR-6: first-time user completes S0 to S7 in 10 minutes or less; time each; record in `docs/qa/usability.md`); start the Q and A cards in `docs/qa/` (one card per row of 10.2) |
| p4-salwa | `scenario-s6.spec.ts` (university committee route, hand-over to the committee, monitoring); replace homepage screenshots with the real screens in `modules/home/assets/screens/`; Lighthouse again; fix own modules |

### 8.5 Phase 5: prove and polish (Saturday 12 December). No new features.

| Slice | Work |
|---|---|
| p5-taeen | `demo.spec.ts`: all six scenarios and the seven beats at both viewports; `docs/demo/` (script cards with timings, the printed one-page architecture of proposal 14.1, checklist for Monday); run the **safe-exit stopwatch** (5 random screens under 2 s); `npm run demo` offline with Wi-Fi off; write the video shot list with timings but **do not record yet**: the backup video is recorded on Sunday from the `demo-final` tag, so it shows the shipped build (10.3) |
| p5-sara | `zero-image.spec.ts`: full run of S1, S2 and S5 with `assertNoImageUpload` and `assertOnlyLocalhost`; show IndexedDB holding ciphertext only and `sqlite3 apps/api/deeptrace.db` with no BLOB column; **real-phone pass** (3.1: `adb reverse` or tunnel; seal one image on the cheapest phone); `security-review` on the API |
| p5-raisa | `safety.spec.ts`: no pre-ticked box on `/app/handover`, `/app/privacy`, `/app/monitor`, `/app/signals/:id`; Skip or Not now on every question; blurred previews; plurality (scenarios include a man, a minor, a gender-diverse person, a shared phone); the **Bangla review** of every screen aloud with a second native reader; finish the Q and A cards (`docs/qa/**` is hers in P4 and P5); raise every finding in other people's modules as an issue with the corrected string pair, per the Saturday sweep protocol (2.2) |
| p5-salwa | `responsive.spec.ts`: every route at 360, 390, 430, 768, 1440 in both languages, no horizontal scroll, `@axe-core/playwright` with no serious or critical violations on each module's main screen; final visual pass; optional 5-slide backup deck with the `pptx` skill |

Two merge rounds on Saturday (13:00 and 18:00). Sunday 13: fix only what rehearsal shows, freeze at 18:00, tag `demo-final`, prepare the Monday sprint branches (10.5).

### 8.6 Phase 6: the selected concept (Saturday 12 to Sunday 13 December, freeze 18:00)

**Why.** The jury shortlisted the application in proposal 6.0: AI-assisted detection, discovery of related copies, a source graph, an AI-guided response assistant and survivor-controlled, redacted export. Mentors asked for an emergency window and emergency keywords. P0-P5 built the safety, legal and referral layers; P6 adds the selected concept on top without removing anything. One slice, **`p6-taeen`**, branch `p6/taeen`, built by Taeen with Claude Code; teammates' redesign branches stay unmerged until Taeen decides.

**Contract patch CP-14 (one commit, first on the branch):** the type additions of 4.1; `core/routes.ts` + three routes; `BodyGuard` exception for `POST /api/analysis/image` (5 MB, consent header) with tests; `apps/api/requirements-ai.txt` (torch CPU, transformers, safetensors, opencv-python-headless, numpy; optional: without it the API runs and the AI layer says "cannot assess"); `.gitignore` adds `apps/api/models/`; AppShell header gains the emergency button; `dev:api` and `demo` start uvicorn with `--no-access-log` (proposal 15.6: no IP addresses logged); `ownership.yaml` and `scripts/ownership_check.py` learn phase 6; `CLAUDE.md` hard rule reworded (Appendix A). Logged in `docs/contract-patches.md`.

**The model.** `prithivMLmods/Deep-Fake-Detector-v2-Model` (Hugging Face; ViT-Base/16 image classifier, 224 px, Apache-2.0; 343 MB `model.safetensors` + `config.json` + `preprocessor_config.json`), stored in `apps/api/models/deepfake-v2/` (git-ignored; `npm run setup:ai` or the README line downloads it). Its labels (`Realism`, `Deepfake`) are **never shown**; they map to our three states. The same network's 768-d CLS vector is the image embedding, so one model serves steps 2 and 3. Licence and card are recorded in `docs/work/p6-taeen/model-card.md` (proposal Appendix A item 33). **No training or fine-tuning code exists in the repository**, and nothing a survivor analyses is kept, so nothing can be trained on (proposal 15.6).

**Mapping the model output to our words (T-AI-STATES).** `p` = softmax probability of the model's manipulation class. Shorter side under 64 px → `cannot_assess` + `too_small`. `p ≥ 0.85` → `indicators_found`, band `high`; `0.65 ≤ p < 0.85` → `indicators_found`, `medium`; `0.35 < p < 0.65` → `cannot_assess` + `model_uncertain`; `0.15 < p ≤ 0.35` → `no_indicators`, `medium`; `p ≤ 0.15` → `no_indicators`, `high` (band = how clear the indicator is, never a probability). Every screen shows "An indicator, not a verdict. It cannot tell who made it, whether you consented, or what a court will decide."

**Build order (each step ends green; if time runs out, stop after a step, never in the middle):**

| # | Step | Files | Done when |
|---|---|---|---|
| 1 | CP-14 and the AI service: lazy model load (once, in a thread), OpenCV decode from bytes, preprocessing (resize 224, normalise 0.5/0.5), inference, CLS embedding, state mapping; `GET /analysis/model` | `apps/api/app/modules/analysis/**`, `apps/api/tests/analysis/**`, guard patch | T-AI-STATES, T-AI-NOSTORE, T-AI-FALLBACK, T-GUARD-AI pass; `cannot_assess` when the model folder is absent |
| 2 | AI layer on `/app/signals/:id`: consent card ("Check this picture with AI on this computer. It is checked in memory and not kept.", unticked), runs only on tap; shows state, band, reasons, model name and licence; "About this check" sheet; stores `ai` on the result and `embedding` on the item; custody `ai_run` | `apps/web/src/modules/signals/**` | e2e: S1 picture → a state and band are shown; no image request without consent |
| 3 | Authorised collection + Find copies: build script, `collection.json`, calibration of `EDIT_COSINE`, `POST /discover/search` and `/discover/by-url`; `/app/discover` page: pick an evidence item (or paste a URL), results with match type, similarity words, platform, handle, time, "Earliest observed"; "Add to my case" (only on tap) creates `DistNode` + `DistEdge` (`matching_copy` or `edited_copy`) + registry entry labelled Observed + custody `match_approved` | `apps/api/app/modules/discover/**`, `apps/api/tests/discover/**`, `apps/web/src/modules/discover/**` | T-DISCOVER, T-BYURL; all planted variants found, no decoy |
| 4 | Source graph: `edited_copy` edge style (dash-dot, label "possibly an edited copy"), "Earliest observed" chip on the earliest node, legend updated; graph summary into the pack | `apps/web/src/modules/spread/**` | T-EARLIEST |
| 5 | Emergency window: `/app/danger` rebuilt as the window ("এখন বিপদে? ৯৯৯ নম্বরে ফোন করুন।" / "In danger now? Call 999." + 999, 109, PCSW 01320000888, 1098 when the child path is active); header button "জরুরি / Emergency" on every `/app` screen; nothing stored | `apps/web/src/modules/entry/**`, AppShell (CP-14) | T-EMERGENCY (button on 5 random screens) |
| 6 | Response assistant `/app/assist`: knowledge base `data/kb.json` (each entry: id, topic, bn/en title and steps, source, lastVerified, tags, situations); retrieval = keyword scoring over tags and text, boosted by the case's situations and platforms; emergency keyword list `data/emergency.json` (bn and en, reviewed by Raisa) checked **before** retrieval and on every message → opens the emergency window; unmatched → "I don't have a verified answer" + helplines; questions never leave the device and are not stored | `apps/web/src/modules/assist/**` | T-ASSIST, T-EMERGENCY-KW |
| 7 | Redaction review in `/app/pack`: suggestions from regex over notes, captions and free text (Bangladeshi phone numbers, emails, street-address cues, the survivor's own profile links) and image previews (always off); each toggle unticked = keep, ticked = hide; preview; the summary and print use the redacted values; custody `redaction_applied`; explicit "Share or save" step (nothing automatic) | `apps/web/src/modules/pack/**` | T-REDACT |
| 8 | Prevention `/app/prevent` (StopNCII for adults, Take It Down for images taken under 18, what each does and does not do, external links); identity-exposure: situation chip, threat-path option, rule R17 and its plan steps; **remove the optional gender question from `/app/situation`** (proposal v3: never asks or infers gender); R13 no longer reads gender and fires for every adult case (the lawyer summary always lists both CSA s.25 tiers and PCA s.8(2)); `survivorGender` stays in the type (additive-only rule) but is always `prefer_not`; update T-RULES and T-SCEN expectations; homepage A-F and six-step section; `/demo` "Selected workflow" button; docs/demo cards; **`/app/privacy` gains a configurable deletion policy** ("Delete this case automatically after: never · 30 days · 90 days without opening it", default never, checked at unlock, FR-12.1) | `apps/web/src/modules/{prevent,entry,threat,legal,home,demo,privacy}/**`, `docs/demo/**` | T-PREVENT, T-R17, home test |
| 9 | Prove: full suite, zero-image and wording specs, mobile and desktop, `npm run demo` offline, `security-review` on analysis and discover | `apps/web/e2e/p6-taeen.spec.ts` | `check:all` green; DoD of 11.1 |

**Honesty on screen.** Find copies: "Searches only a small authorised collection of fictional posts. It does not search the internet, faces or private groups." Source graph: "Earliest observed is not necessarily the first post or the creator." Assistant: "Verified answers only. This is information, not legal advice. Takedown is never guaranteed." AI check: model name, licence, "an indicator, not a verdict", band, never a percentage, never "fake", "real", "authentic" or "abusive".

---

## 9. Testing: just enough to keep the demo from breaking

We test only what would embarrass us live, or what a juror may ask us to prove. No coverage targets, no snapshot images, no load tests, no cross-browser matrix: Chrome (desktop and Android) is the demo browser.

### 9.1 The named tests (about 30; a slice owns the ones in its row)

| Id | What it proves | Tool | Slice |
|---|---|---|---|
| T-GUARD | `image/png`, `multipart/form-data`, `application/octet-stream` bodies get 415; a 65,537-byte JSON body gets 413; `GET` and body-less `DELETE` pass; a stray `image` field gets 422 | pytest | p0-salwa |
| T-AUDIT | an audit row holds method, path template, status, time and nothing else | pytest | p0-salwa |
| T-ROUTES | every route of `routes.ts` is claimed by exactly one manifest; `routes.ts` equals `required_routes` | Vitest | p0-taeen |
| T-CRYPTO, T-CUSTODY | PIN round trip, wrong PIN returns false, ciphertext differs from plaintext; custody chain matches the Appendix E vector and detects a tampered entry | Vitest | p0-sara |
| T-I18N | every module's `en` and `bn` files have identical, non-empty key sets | Vitest | p0-raisa |
| T-LOCK, T-CHILD | idle timer locks at 120 s and the guard redirects; the child path writes nothing to IndexedDB or storage | Vitest | p1-taeen |
| T-PHASH, T-FAILCLOSED | re-encode families stay within Hamming 10, unrelated above 18; classifier error or timeout blurs, a corrupt file seals nothing; receipts sign and verify | Vitest, pytest | p1-sara |
| T-RULES, T-SCEN, T-R10, T-STALE | each of R1 to R17 fires for its minimal triage; **the empty triage and `helping_someone` with `not_sure` give at least `seal_evidence` and `helplines`**; the six scenarios give the exact rules and steps of 5.1; for every subset of the five situations R10 holds exactly when an abuse situation is present, no step is a mediation and `mediationAllowed` is `false`; a 91-day-old card shows the chip | Vitest | p1-raisa |
| T-SIGNALS | each reason set maps to the state and band of 8.2; unsupported is `cannot_assess`; **the S1 seed screenshot (PNG) gives `no_indicators`**; every decodable file carries exactly one of `provenance_marker_found` / `no_provenance_marker`, and adding a fake `c2pa` byte block to a fixture flips it to found without changing the band; a committed JPEG without EXIF at quality 60 gives `indicators_found`, band medium, and a JPEG with EXIF at quality 92 gives `no_indicators`; no percentage anywhere | Vitest | p2-taeen |
| T-REG1, T-NOXCASE | exactly one label; case A with `@x`, wipe, case B with `@x` lists only B's entry, and the module exports no cross-case function | Vitest | p2-taeen |
| T-CLUSTER, T-EDGES, T-CHILDSTOP, T-ANCHOR | families cluster and unrelated pictures do not; `forwardedFrom` gives Observed forward, Hamming up to 10 Matching copy, manual Survivor-reported; a child sign halts processing; `related` returns only posts in the requested channels | Vitest, pytest | p2-sara |
| T-THREAT | "lives with me" reorders and hides alerting steps; "already paid" shows 16236 | Vitest | p2-raisa |
| T-MON-OFF, T-MON-KEEP, T-MON-APPROVE | off by default; pause and stop keep 3 seeded items; approval adds exactly one evidence item, one registry entry, one edge and a `match_approved` custody entry; dismissal adds nothing | Vitest | p2-salwa |
| T-PACK | pack model has no blob and no `data:image` string; only selected items; the s.65B(4) heading exists | Vitest + e2e | p3-taeen |
| T-HANDOVER | create, inbox, ack, status shows ack; expired 410; second ack 409; withdraw then read 404 | pytest | p3-sara |
| T-LADDER, T-WIPE | default ladder state; "police refused" sets step 4; delete-all leaves no IndexedDB table | Vitest, e2e | p3-raisa |
| T-K10 | a group of 9 rows is absent from `/stats/anonymised` | pytest | p3-salwa |
| T-HASHLOCK | the S1 and S5 origin hashes recomputed in the browser equal the lock file; every distance of 5.3 is exact; unrelated hashes are more than 14 bits from both origins | Playwright | p0-salwa |
| T-CREDITS | every homepage photograph has a credit with an accepted licence and an https source; at most 250 KB | Vitest | p1-salwa |
| T-NOUPLOAD | during seal and hand-over no request has an image content type or a body over 64 KB, and every request goes to localhost | e2e | p1-sara, p3-sara, p5-sara |
| T-AI-STATES | each `p` threshold maps to the state and band of 8.6; too-small and undecodable inputs give `cannot_assess` with the right reason; no response contains a probability, "fake", "real", "authentic" or "abusive" | pytest | p6-taeen |
| T-AI-NOSTORE | after an analysis: no new file under the API folder or the temp dir, no BLOB or image bytes in SQLite, the audit row holds only method, path template, status, time | pytest | p6-taeen |
| T-AI-FALLBACK, T-GUARD-AI | model folder absent → `cannot_assess` + `model_unavailable`; no consent header → 428; 5,000,001 bytes → 413; `image/png` to any **other** path still 415 (T-GUARD unchanged) | pytest | p6-taeen |
| T-DISCOVER, T-BYURL | every planted variant of families A and B is returned with the expected match type; no decoy is returned; results are only from the collection; the earliest matched post is flagged; `by-url` finds a collection URL and gives 404 for any other URL without a network call | pytest | p6-taeen |
| T-EARLIEST | the map marks exactly one "Earliest observed" node and never shows "original", "creator" or "source" | Vitest | p6-taeen |
| T-ASSIST, T-EMERGENCY-KW | each kb entry has bn and en, a source and a date; a platform question returns that platform's entry first; every phrase of the emergency test list (bn and en) opens the window before any answer; an unknown question returns the fallback with helplines; nothing is written to IndexedDB or sent over the network | Vitest | p6-taeen |
| T-EMERGENCY | the header button is on every `/app` screen and opens the window with 999, 109, PCSW in under 2 s | e2e | p6-taeen |
| T-REDACT | a note with a phone number, an email and the survivor's own profile URL gets three suggestions; hiding them removes them from `PackSummary` and the print view; image previews are never included | Vitest + e2e | p6-taeen |
| T-NONAME | no `/app` screen has an input or choice for legal name, ID, gender or precise location (the contact method at hand-over is optional and may be none) | e2e | p6-taeen |
| T-DELPOLICY | a case unopened longer than its chosen policy is wiped at the next unlock (fake clock); "never" keeps it | Vitest | p6-taeen |
| T-PREVENT, T-R17 | prevention screen shows StopNCII for adults and Take It Down for under-18 only; `identity_exposure` fires R17 with a "support first" step and no police step first | Vitest | p6-taeen |
| T-WORDING | no screen, export or API response contains the banned AI words ("fake", "real", "authentic", "abusive", "creator", "original source") outside the sentences that negate them | e2e + pytest | p6-taeen |
| E2E per slice | one Playwright spec per slice (the file named in `ownership.yaml`), on both projects, under 60 s | Playwright | all |
| E2E scenarios | `scenario-s1..s6.spec.ts` (P4), `demo.spec.ts` with the seven beats (P5), `safety.spec.ts`, `responsive.spec.ts`, `zero-image.spec.ts` (P5) | Playwright | p4, p5 |

### 9.2 Conventions (`e2e/helpers.ts`, P0 Taeen)

Two Playwright projects: `mobile` (390x844, `isMobile`, touch) and `desktop` (1440x900); `responsive.spec.ts` adds 360, 430, 768. Helpers: `loadScenario(page, id)` (via `window.__dt`), `unlock(page)` (types 2468), `assertNoImageUpload(page)`, `assertOnlyLocalhost(page)`, `assertNoHorizontalScroll(page)`, `setLang(page, lang)`. Select by role and accessible name; `data-testid` only where a role is ambiguous. Fixtures use the lock file of 5.3.

### 9.3 Commands

| Command | Does | Who |
|---|---|---|
| `npm run dev` | web on :5173 (proxy `/api`) and API on :8000 with reload | everyone |
| `npm run check` | for your branch's slice: ownership → ESLint on owned web paths → `tsc --noEmit` → Vitest for owned modules → pytest for owned API modules → your Playwright specs | builder, before the PR |
| `npm run own` | `ownership_check.py` with the slice read from the branch name | builder, Taeen |
| `npm run lint:spec` | `ownership_check.py --lint` (overlaps, requirement and route coverage, `routes.ts` drift) | Taeen after any yaml change |
| `npm run check:all` | everything, all specs | Taeen after each merge |
| `npm run demo` | build, serve everything on :8000, offline | demo laptop |

### 9.4 Survivor-safety acceptance (proposal 8.1, run in `safety.spec.ts` and by hand in P5)

| Principle | Check |
|---|---|
| Safety | QuickExit from 5 random screens, under 2 s each (e2e plus stopwatch) |
| Agency | no pre-ticked consent box on handover, privacy, monitor, signals; delete-all works |
| Equity | runs on the cheapest Android phone in the team (Chrome, via `adb reverse` or tunnel) |
| Privacy | server **stores** zero image bytes: T-GUARD, T-NOUPLOAD (except the consented analysis request), T-AI-NOSTORE, no BLOB column in the SQLite file |
| Accountability | every hand-over has a status in `/partner` |
| Plurality | scenarios include a man (S4), a minor (S3), a gender-diverse person (S5), a shared phone (S2) |
| Hope | Raisa's aloud review of the Bangla copy; no blame wording anywhere (grep for the banned words list in `deeptrace-ui`) |
| Power-sharing | roadmap (advisory group), stated honestly in the Q and A card for NFR-13 |

---

## 10. Demo and jury defence

### 10.1 Traceability of every in-scope requirement (64 from P0-P3 + 18 from P6 = 82, every P and S item of proposal v3.0 section 11.2; `lint:spec` proves each is assigned once)

| FR | Requirement (short) | Slice | Where shown · proof |
|---|---|---|---|
| 1.1 | Neutral landing, title "Notes", no logo flash | p1-taeen | `/app` · e2e |
| 1.2 | Quick exit on every screen, clears state | p0-taeen | AppShell · e2e |
| 1.3 | Bangla and English, Bangla default, instant toggle | p0-raisa | toggle · T-I18N |
| 1.4 | Case code and PIN, no real name | p1-taeen | `/app/pin` · e2e |
| 1.5 | Auto-lock 2 min; delete-all | p1-taeen | `/app/unlock`, hub · T-LOCK |
| 2.1 | Danger first (999, 109) | p1-taeen | `/app/danger` · e2e |
| 2.2 | Under-18 check; child path stores nothing | p1-taeen | `/app/age`, `/app/child` · T-CHILD |
| 2.3 | Tap-only situation; optional free text | p1-taeen | `/app/situation` · e2e |
| 2.4 | "What do you want first?" | p1-taeen | `/app/wish` · e2e |
| 3.1 | SHA-256 and pHash on device; no pixel upload | p1-sara | `/app/seal` · T-PHASH, T-NOUPLOAD |
| 3.2 | On-device nudity blur, fail-closed | p1-sara | `/app/seal` · T-FAILCLOSED |
| 3.3 | Context capture | p1-sara | `/app/seal` · e2e |
| 3.4 | Local encrypted store (PIN key) | p0-sara | IndexedDB ciphertext · T-CRYPTO |
| 3.5 | Hash-only receipt with server time | p1-sara | `/app/evidence/:id` · pytest |
| 3.6 | Append-only hash-chained custody log | p0-sara | `/app/evidence/:id` · T-CUSTODY |
| 4.1, 4.2 | Three-state output; reasons incl. provenance marker found or not; band, never % | p2-taeen | `/app/signals/:id` · T-SIGNALS |
| 4.3, 4.4 | Disclaimer; survivor chooses pack inclusion | p2-taeen | same · e2e, T-PACK |
| 4.6 | Expert-review request (simulated) | p2-taeen | sheet badged Simulated |
| 5.1, 5.2 | pHash clusters; first and last seen | p2-sara | `/app/spread` · T-CLUSTER |
| 5.3 | No crawling, no face search | p2-sara | on-screen note · T-ANCHOR |
| 5.5 | Public-link intake, no pixels | p2-sara | `/app/spread/link` · pytest |
| 5.6 | Map with labelled edges, first-seen order | p2-sara | `/app/spread/map` · T-EDGES |
| 5.7 | Platform report preparation | p2-sara | `/app/reports` · e2e |
| 5.9 | Child-content stop | p2-sara | hook to `/app/child` · T-CHILDSTOP |
| 6.1 | Plain-Bangla legal cards, citation, date | p1-raisa | `/app/law` · e2e |
| 6.2 | Routing R1 to R17 (R17 added in P6) with "why" link | p1-raisa | `/app/plan` · T-RULES, T-SCEN |
| 6.3 | Mediation guard R10 | p1-raisa | plan banner · T-R10 |
| 6.4 | Family card, printable | p1-raisa | `/app/family-card` · e2e |
| 7.1 to 7.4 | Pack contents; blank s.65B(4) page; no pixels; two variants | p3-taeen | `/app/pack/print` · T-PACK |
| 8.1 | Directory with owner, date, hours | p1-raisa | `/app/services` · T-STALE |
| 8.2 | Consent screen: who receives what | p3-sara | `/app/handover` · e2e |
| 8.3, 8.4 | Expiring one-time link; acknowledgement shown | p3-sara | `/partner/h/:token` · T-HANDOVER |
| 8.5 | s.40 written-authorisation template | p1-raisa | `/app/authorisation` · e2e |
| 9.1, 9.2 | Ladder timeline with status; check-ins (simulated) | p3-raisa | `/app/ladder` · T-LADDER |
| 9.4 | Control rating before and after | p3-raisa | hub and ladder · e2e |
| 10.1 | Partner inbox with status | p3-sara | `/partner` · T-HANDOVER |
| 10.2 | Anonymised dashboard, group size 10 or more | p3-salwa | `/dashboard` · T-K10 |
| 11.1 | Versioned rule table with sign-off field | p1-raisa | `rules.yaml` header in the "why" sheet · T-RULES |
| 11.2 | Audit log without case content | p0-salwa | `audit` table · T-AUDIT |
| 12.1 | Layered consent; withdraw; delete | p3-raisa | `/app/privacy` · T-WIPE |
| 13.1 to 13.6 | Threat intake incl. "already paid"; safety check; seal threats; account checklist; rule-based plan; report text | p2-raisa | `/app/threat/*` · T-THREAT |
| 14.1 to 14.5 | Registry fields; one label; link evidence; pack choice; no cross-case matching | p2-taeen | `/app/registry*` · T-REG1, T-NOXCASE |
| 15.1 to 15.5 | Monitoring off by default; pause and stop; link watch; review on approval; content-free notice | p2-salwa | `/app/monitor*` · T-MON-* |
| **Phase 6 (proposal v3.0)** | | | |
| 1.7 | Emergency window one tap from every screen; about six words; 999, 109, PCSW (1098 on the child path); nothing stored | p6-taeen | header button, `/app/danger` · T-EMERGENCY |
| 2.6 | Case from a file or a suspicious URL; never name, ID, gender or location | p6-taeen | `/app/seal`, `/app/discover` · T-NONAME, T-BYURL |
| 2.7 | Incident type "threat to reveal my gender identity or sexuality" | p6-taeen | `/app/situation`, `/app/threat` · T-R17 |
| 4.7 | Pretrained PyTorch classifier + OpenCV; consent; in memory; fused with file signals | p6-taeen | `/app/signals/:id` · T-AI-STATES, T-AI-NOSTORE |
| 4.8 | Uncertainty handling: "cannot assess"; never fake, real or abusive | p6-taeen | same · T-AI-STATES, T-WORDING |
| 5.4 | Image embeddings with pHash, in memory with consent; vectors kept in the case only | p6-taeen | `/app/discover` · T-DISCOVER |
| 5.8 | Find copies in the authorised collection: match type and band; no open-web index | p6-taeen | `/app/discover` · T-DISCOVER |
| 5.10 | Source graph: matches, URLs, handles, times, similarity; "earliest observed"; survivor confirms | p6-taeen | `/app/spread/map` · T-EARLIEST |
| 6.5 | Retrieval-only law questions inside the assistant | p6-taeen | `/app/assist` · T-ASSIST |
| 7.5 | Redaction review with suggestions; survivor approves each; preview | p6-taeen | `/app/pack` · T-REDACT |
| 7.6 | Structured report: URLs, times, hashes, notes, source graph, AI indicators only if included | p6-taeen | `/app/pack/print` · T-PACK, T-REDACT |
| 12.1 (P6 part) | Configurable deletion policy; session expiry (idle lock, FR-1.5) | p3-raisa, extended in p6-taeen | `/app/privacy` · T-WIPE, T-DELPOLICY |
| 7.7 | Explicit share step; nothing automatic | p6-taeen | `/app/pack`, `/app/handover` · e2e |
| 16.1 to 16.5 | Assistant: verified KB with source and date; ranked by case; emergency keywords first; never advice or takedown promises; questions stay on the device | p6-taeen | `/app/assist` · T-ASSIST, T-EMERGENCY-KW |
| 17.1 | Prevention screen: StopNCII and Take It Down; external links only | p6-taeen | `/app/prevent` · T-PREVENT |

**NFRs (proposal 12):** NFR-1 T-GUARD, T-NOUPLOAD · NFR-2 PBKDF2 and AES-GCM in P0, secret in `.env` · NFR-3 roadmap, "pending counsel review" on `rules.yaml` · NFR-4 lazy model and map, precached build · NFR-5 service worker, `npm run demo` with Wi-Fi off · NFR-6 usability session in P4 · NFR-7 axe in P5, tokens of 6.1 · NFR-8 fonts self-hosted, so the printed PDF shapes Bangla · NFR-9 T-STALE · NFR-10 T-FAILCLOSED · NFR-11 open repository, this spec, per-slice docs; licence file chosen in P0 · NFR-12 T-NOUPLOAD localhost check · NFR-13 roadmap.

### 10.2 Jury attack to live proof (proposal section 24; each opens in under 10 seconds from `/demo` or a bookmark; Raisa prints one card per row in P4 and P5)

| Question | Live proof | Backing test |
|---|---|---|
| Q-A1 Storing images is illegal (PCA s.4) | DevTools Network during sealing: small JSON only; Application tab shows ciphertext | T-GUARD, T-NOUPLOAD |
| Q-A2, Q-N4 Detectors do not work; where is the AI; pixels on a server? | `/app/signals/:id`: file layer + AI layer after consent, three states, band, model name and licence, "an indicator, not a verdict"; DevTools shows one consented request to localhost; `apps/api` folder and SQLite unchanged after it (AD-1 revised) | T-SIGNALS, T-AI-STATES, T-AI-NOSTORE |
| Q-N9 Does "earliest observed" mean the creator? | `/app/spread/map` chip text: "not necessarily the first or the creator" | T-EARLIEST |
| Q-N10 Can the assistant give wrong legal advice? | `/app/assist`: every answer shows its source and date; unknown question → fallback + helplines; type a danger phrase → emergency window first | T-ASSIST, T-EMERGENCY-KW |
| Q-N11 Do you search the whole internet? | `/app/discover`: "authorised collection of fictional posts" note; Network tab shows no external host; `by-url` 404 for any outside URL | T-DISCOVER, T-BYURL |
| Q-A3 Will a court accept the pack? | `/app/pack/print`: custody chain, receipt, blank s.65B(4) page, "supports, does not replace" | T-PACK |
| Q-A4 Student apps die | Homepage institutions section; proposal 18.5 exit plan; open repository | none |
| Q-A5, Q-N8 Who pays; business or charity | Homepage section 11 (hypotheses labelled, break-even line); `/dashboard` | none |
| Q-A6 Platforms ignore reports | `/app/ladder`: platform, StopNCII, PCSW, s.40 | T-LADDER |
| Q-A7 Misuse by a perpetrator or false accuser | Registry: public information only, four labels, PCA s.13 warning; pack watermark; consent screen | T-REG1 |
| Q-A8, Q19 Data protection; phone seized | `/app/privacy` delete-all live; encrypted IndexedDB; no forced-unlock claim | T-WIPE, T-CRYPTO |
| Q-A9 Under-18s | `/demo` S3: child path, IndexedDB stays empty | T-CHILD |
| Q-A10 Rural, men, LGBTQ+ | S4 (man, R13) and S5 (gender-diverse); Bangla default; no install | T-SCEN |
| Q-A11 Mediation | `/app/plan` R10 banner and "why" sheet | T-R10 |
| Q-A12 Versus StopNCII | Threat path B5 sends the adult to StopNCII first, then adds sealing, account security, routing, follow-up | none |
| Q-A13 Eight days? | `/demo` seven beats live; repository history with four contributors and phase PRs | `check:all` |
| Q-N1 Registry is a blacklist | `/app/registry`: per-case note, four labels, no cross-case function | T-NOXCASE |
| Q-N2 Monitor Telegram and Facebook? | `/app/monitor`: off by default, simulated sources badged, honest limits | T-MON-OFF |
| Q-N3 Before publication | `/app/threat` → checklist → StopNCII | T-THREAT |
| Q-N5 Telegram, really? | `/app/spread/link` → map; `demo_night_feed/58` is not returned: nothing is crawled | T-ANCHOR |
| Q-N6 Paid takedown services | Free map and legal route; no takedown is sold | none |
| Q-N7 How does a survivor benefit? | `/demo` S1 end to end in about 60 s; the table of 1.2 | `scenario-s1.spec.ts` |
| Q14 Trust a student team | Homepage promises, team, limits | none |
| Q15, Q16 Legal advice; controversial law | Every card: "information, not advice", citation, date; only in-force text | T-STALE |
| Q17 Evidence of demand | Homepage numbers band with sources | none |
| Q18 Police are the problem | Ladder step 4 and `/app/authorisation` | T-RULES (R7) |
| Q20 Why a PWA | Opens in a phone browser; "Add to home screen" shows "Notes" | e2e title |
| Q21 What is the AI | Four uses: blur classifier on the device; manipulation classifier (consented, in memory); embeddings for Find copies; retrieval assistant. "Rules, not AI" line on the plan | T-AI-STATES, T-DISCOVER, T-ASSIST |
| "The proposal says ReportLab and PostgreSQL" | Decisions D-1, D-2 (11.3): same design, simpler runtime; pilot architecture unchanged | none |

### 10.3 Demo script (proposal v3.0 Appendix B: the six selected steps, about 20 s each, then 15 s of follow-through)

| Beat | Scenario and route | Show | Land the point |
|---|---|---|---|
| 1 | S1 `/app` → header "Emergency" | "Notes" disguise; the emergency window (999, 109, PCSW); back; unlock 2468; case code, no name | Safe, pseudonymous, help one tap away |
| 2 | S1 `/app/signals/:id` | Consent card → AI layer: state, band, reasons, model and licence; "an indicator, not a verdict" | Detect with AI, honestly |
| 3 | S1 `/app/discover` | Find copies: resized, cropped, edited copies from the authorised collection with match types; "Add to my case" | Finds edited copies, not only identical ones |
| 4 | S1 `/app/spread/map` | Source graph grows; "Earliest observed (not the creator)" | Where it spread, without accusing anyone |
| 5 | S1 `/app/assist` | "How do I report on Facebook?" → verified steps with source; type "he is coming to my house" → emergency window | Grounded guidance; danger first |
| 6 | S1 `/app/pack` → print | Redaction suggestions (phone, own profile) hidden; preview; blank s.65B(4) page; share step | Survivor decides what leaves |
| 7 | S1/S5 `/app/plan`, `/app/ladder` | R10 banner; s.40 route; hand-over and simulated partner reply | It does not end at the report |

**Earlier seven-beat script (P5), kept for the threat and Telegram questions:**

Run from `/demo` on the presenter laptop (Chrome, 1440 px, zoom 110 percent); mirror a phone for beat 1 if possible.

| Beat | Scenario and route | Show | Land the point |
|---|---|---|---|
| 1 | S2 `/app` | "Notes" landing, QuickExit (lands on a weather search), return, unlock 2468 | Safe on a shared phone |
| 2 | S2 `/app/threat` | Seal a threatening message; the registry entry as Survivor-reported | Help before publication |
| 3 | S5 `/app/spread/link` | Paste the three fixture links, find related, the map grows | Map of the spread, nothing crawled |
| 4 | S1 `/app/signals/:id` | "No indicators found. This does not mean it is real" | Signals, not verdicts |
| 5 | S1 then S5 `/app/plan` | R10 banner; the s.40 route | Never mediation; a way past a refusing thana |
| 6 | S1 `/app/pack/print` | Scroll to the blank s.65B(4) page | Court-oriented, honest |
| 7 | S1 `/app/ladder`, then `/app/monitor` | Simulated partner reply; the monitoring alert "three months later"; approve; the map updates | It does not end at the first takedown |

**Fallbacks (in this order):** the offline `npm run demo` build; the backup video (about 2:30, recorded by Taeen on Sunday from the `demo-final` tag with the offline build, so it matches what is shipped; re-record if any hotfix lands after it; kept on the laptop and two USB sticks, not committed if over 50 MB); the printed one-page architecture; the Q and A cards.

### 10.4 Honesty markers (part of the defence)

"Prototype · fictional data" ribbon on every `/app`, `/partner`, `/dashboard` screen. A "Simulated" badge on Telegram lookups, partner acknowledgements, check-ins, monitoring alerts and link-watch statuses, report statuses, expert review and dashboard data. "Legal information, not legal advice", the citation and the last-verified date on every legal card. "Hypothesis" on every price. "Draft for expert review" on counselling and Bangla copy.

### 10.5 Monday's 3-hour sprint (proposal 20.3)

Pre-agreed menu, each a branch from `demo-final` with an approved plan already in `docs/work/`: (a) a new scenario suggested by mentors (Salwa; seeds are a contract patch); (b) a dashboard statistic (Salwa); (c) audio read-aloud of S1 with `speechSynthesis` if a Bangla voice exists (Taeen, `entry`); (d) the helper-authorisation template, already built in P1 (Raisa polishes). Schedule: 0:00 to 0:20 environment check and all six scenarios; 0:20 to 1:30 the chosen feature; 1:30 to 2:15 freeze, tests, backup video; 2:15 to 3:00 pitch rehearsal and Q and A drill.

---

## 11. Definition of done, assumptions, decisions

### 11.1 Definition of done (Sunday 13 December, 18:00)

- [ ] P6: every row of 8.6 done or explicitly dropped by the slip order; T-AI-*, T-DISCOVER, T-BYURL, T-EARLIEST, T-ASSIST, T-EMERGENCY*, T-REDACT, T-PREVENT, T-R17, T-NONAME, T-WORDING green; the new demo script (10.3) rehearsed; the model folder present on the demo laptop and its absence tested (falls back to "cannot assess").

- [ ] P0 to P5 merged; tag `demo-final`; `npm run check:all` green on `main`.
- [ ] Every route correct at 360, 390, 430, 768, 1440 px in `bn` and `en`: no overflow, no missing key, no English inside a Bangla screen.
- [ ] A full demo run with DevTools open shows no request carrying image bytes **except the consented `POST /api/analysis/image` to localhost**, only `localhost` hosts, and no image bytes stored anywhere on the server; IndexedDB holds ciphertext only.
- [ ] `npm run demo` works with Wi-Fi off; a real phone sealed one image over `adb reverse` or a tunnel.
- [ ] Every figure, law section and helpline traces to the proposal; every photo is credited; the honesty markers of 10.4 are present.
- [ ] The safety checks of 9.4 are ticked; the usability session is recorded in `docs/qa/usability.md`.
- [ ] Six scenarios and seven beats rehearsed three times; backup video recorded from the `demo-final` tag (and re-recorded after any later change); Q and A cards printed.

### 11.2 Assumptions (where the task was ambiguous)

1. **"Each person builds each phase"** is read as: every phase has four parallel slices, one per person, rotating through different kinds of work, with a separate branch per slice and Taeen merging. Module ownership stays fixed so bugs have an address.
2. P0 is built this afternoon and evening; the realistic target is tag `phase-0` by Tuesday 08:30 with a hard limit of 10:00.
3. Laptops run Windows, macOS or Linux; every script is Node or Python, no Makefile or shell dependency.
4. Bangla copy is drafted by Claude and reviewed by the team's native speakers; it is marked draft until reviewed (proposal Appendix A item 24).
5. No public deployment is planned; the demo is the offline laptop build. A tunnel is for real-phone tests only and carries fictional data.
6. Platform help-page URLs for the account checklist are verified by hand on 10 Dec; until then they show "to verify". Telegram's reporting address is used only if the proposal names it.
7. The sample homepage was not machine-readable in this session; its structure is taken from the task description (hero, carousel, numbers band, story sections, CTA band, footer; deep green, off-white, black; serif display).
8. Nothing is written to the repo that is not fictional; no real person, case, page or channel appears.

### 11.3 Decisions that differ from the proposal's pilot architecture (say so before a juror does)

| Id | Decision | Why | Revisit |
|---|---|---|---|
| D-1 | Evidence pack is a print route saved with "Save as PDF", not ReportLab (proposal 14.2) | Bangla shaping is right in Chrome; nothing is uploaded; no server work | WeasyPrint or ReportLab on a partner server |
| D-2 | SQLite via `sqlite3`, not PostgreSQL | Fictional data; one file; no install on four laptops | PostgreSQL in the pilot |
| D-3 | The rules engine and directory run in the browser from YAML, not as server services (proposal 14.1) | Works offline; the same table a lawyer can read and sign | Server services in the pilot |
| D-4 | Own 64-bit DCT pHash, not a library | Explainable in one minute, testable | none |
| D-5 | nsfwjs for blur only; signals are heuristics (EXIF presence and recompression on JPEG only, counted; C2PA marker presence by byte scan, shown but not counted; reading the manifest is roadmap) | AD-1 and section 15: no deep-learning detector as the core | Local calibration (roadmap) |
| D-6 | Telegram flow runs on server fixtures marked `simulated: true` | Telegram's terms (6.8); time | Live lookups after counsel review |
| D-7 | Age answer kept in memory only; the child path writes nothing | Proposal 8.4, PDPO | none |
| D-8 | Phases are days, slices are people; modules keep one owner | The user's "phase wise, not role wise" with conflict-free merges | none |
| D-9 | AI analysis runs in a FastAPI worker on the same laptop (localhost), in memory, after consent; not on-device in the browser | PyTorch and OpenCV as in the selected concept; pixels never cross a network; AD-1 revised (proposal 14.1) | On-device export or partner-hosted node in the pilot |
| D-10 | One pretrained model (ViT, Apache-2.0) gives both the manipulation indicator and the 768-d embedding | One download (343 MB) on a 6 GB laptop; explainable | A dedicated embedding model (DINOv2-class) and FAISS at scale |
| D-11 | The authorised collection is a committed fixture of fictional posts (5.5), not a live source | No scraping, no real people; the concept's "limited, authorised collection" | Partner or platform sources under agreement |
| D-12 | The assistant is retrieval over a bundled, versioned knowledge base with keyword ranking; no generative model | No invented advice; works offline; questions never leave the phone | Semantic ranking (sentence embeddings) over the same entries |
| D-13 | The gender question is removed; R13 fires for every adult case | Proposal v3.0 promises the app never asks or infers gender | none |

### 11.4 What changed from draft 1.0

**v2.2 (12 Dec):** Phase 6 and CP-14 for the selected concept (8.6); 18 more requirements (82 in scope); three new routes (46); four API endpoints and the single consented binary exception to the guard; tests T-AI-*, T-DISCOVER, T-BYURL, T-EARLIEST, T-ASSIST, T-EMERGENCY*, T-REDACT, T-PREVENT, T-R17, T-NONAME, T-WORDING; decisions D-9 to D-13; new demo script; CLAUDE.md hard rule reworded.


Slices rotate through kinds of work (the draft gave each person a fixed block of modules); P0 uses all four people (the draft had three people idle on Monday); the companion files are included in full; the pack and hand-over screens moved with their data (hand-over lives with the partner inbox); the real-phone test no longer relies on a plain-http LAN address, which cannot use Web Crypto or service workers; re-spreading has its own section (1.3) and homepage section; the document is shorter and every requirement, route and module is assigned by a script that was run. Version 2.1 (after review): the survivor walk-through uses a computed fingerprint, so a live seal of the bundled picture really clusters with the seeded copies (5.3, T-HASHLOCK); Monday's work is budgeted in hours and the late-P0 list is longer; photographs are sourced in P1 by a defined path with a licence list and a test (7.1); the Saturday sweeps hand findings to the module owners by a protocol (2.2) and Raisa keeps `docs/qa/**` in P5; the backup video moved to Sunday after the freeze; the Hamming bands are calibrated once in P1 and then frozen.

---

## Appendices

### Appendix A. `CLAUDE.md` (P0 Taeen copies it to the repository root; Claude Code loads it every session)

````markdown
# DeepTrace prototype: instructions for Claude Code

DeepTrace is a Bangla-first, free, no-install web app (PWA) for survivors of image-based abuse in Bangladesh.
"Seal it. Prove it. Get help." Demo and pitch: Mon 14 Dec 2026. Four builders, one slice each per phase, each on
their own branch `pN/<person>` (for example `p2/sara`). Only Taeen merges to `main`.

## Start of every session
1. Read this file, then `DEEPTRACE_BUILD_SPEC.md` sections 0 to 5 and your slice brief in section 8
   (use `grep -n` and read ranges; do not load the whole spec).
2. First session of the project only: read all of `docs/proposal/DeepTrace_Proposal.md` and write a 12-bullet
   summary to `docs/work/p0-<person>/concept.md`. Later sessions read that summary plus the proposal sections your brief names.
3. `git fetch origin`, check `git branch --show-current` is `pN/<person>`, run `npm run setup:check`.

## Plan mode first, every time
- Enter plan mode at the start of the slice and again before each extra module in it. Write the plan to
  `docs/work/<slice>/plan.md` (skills loaded, files, contracts used, screens at 390 and 1440 px, strings, tests,
  risks, order) and wait for the person's approval before writing code.
- Deviations: one line in `docs/work/<slice>/decisions.md`. Progress and screenshots: `docs/work/<slice>/progress.md`.
- Finish: `npm run check`, `npm run own`, then open a PR with the template. Nothing else counts as done.

## Skills
- Frontend: load `deeptrace-ui` first, then `frontend-design`. `deeptrace-ui` wins any conflict.
- All code: `ponytail` at full level (smallest complete change; a test only for logic that could embarrass us live).
- Before the PR: `code-review` (low) and `simplify`. API slices also `security-review`. Visual checks: browser tools at 390x844 and 1440x900.

## Hard rules
- No image pixels are stored outside the device. The API takes JSON only, 64 KB at most, with one exception (CP-14): `POST /api/analysis/image` takes an image only with the consent header, at most 5 MB, analyses it in memory and stores nothing. Never weaken the guard further.
- AI output is an indicator, never a verdict: three states, a band, reasons; never a percentage, "fake", "real", "authentic", "abusive", "creator" or "original source". Earliest observed is never the creator.
- Fail closed: classifier unsure or erroring means blur. Wrong PIN shows nothing. Rule cannot run means show helplines.
- Never invent a statistic, law section or phone number. Use only the proposal and keep its [n] reference.
- Demo data is fictional and non-explicit. Simulated things carry the Simulated badge.
- Never say an image is "real" or "fake". Never "your fault", "victim", "perpetrator" or "dangerous". Never ask for or infer legal name, ID, gender or precise location.
- Every visible string goes through i18n in both `bn` and `en`. Bangla is the default in `/app`. Digits via `core/ui/format`.
- Every question has Skip or Not now. No pre-ticked consent. Images blurred by default. No autoplay, no push notifications.
- No analytics, trackers, CDNs or remote fonts. In the demo the network panel shows only localhost.
- Age answer is never stored; the child path writes nothing.
- Mobile first: design at 360 to 430 px, 44 px targets, no horizontal scroll, QuickExit always visible.

## Stay in your lane (this is what keeps merges conflict-free)
- Touch only the paths of your slice in `ownership.yaml`. `npm run own` must say OK.
- `apps/web/src/core/**`, `apps/api/app/core/**`, `shared/**`, `scripts/**`, root configs and lockfiles are frozen.
- Never edit another module. Share data through `caseStore`, `case.ext[<yourModule>]`, events, or another module's
  `api` export (`getModuleApi`). Routes are fixed in `core/routes.ts`: replace your placeholder pages, add no routes.
- No new dependencies. If something is missing, stop and ask the person to request a contract patch from Taeen (additive only).
- Found a bug in someone else's module (in a P5 sweep too): open an issue titled `bug(<module>): ...` (for Bangla copy, with the corrected `bn` and `en` strings); do not fix it. Its owner fixes it the same day.

## Commands
- `npm run dev` web :5173 + API :8000. `npm run check` your slice. `npm run own` ownership. `npm run lint:spec` yaml lint.
- `npm run demo` build and serve everything on :8000 (offline). Demo PIN `2468`; in dev,
  `window.__dt.loadScenario('s1-fake-page')` loads a fictional scenario.

## Code style
- TypeScript strict, React function components, Tailwind with tokens (no raw hex in modules). Use `core/ui` primitives;
  build variants inside your module. Short docstring on every export, comments for the why. The person must be able to
  explain every line to the jury. Commit as `pN: <what>`, push daily.
````

### Appendix B. `ownership.yaml` (repository root; authoritative for paths, routes, modules and requirements)

````yaml
# DeepTrace prototype: who may touch which paths, phase by phase.
# Read by scripts/ownership_check.py. Run `npm run lint:spec` after any edit (it must print "lint OK").
#
# Model: 6 phases (p0..p5). In every phase each of the four people has exactly one slice, on their own
# branch `pN/<person>`. Within a phase no two slices may own the same path (checked mechanically).
# Phases 1-3 build the feature modules; each module has exactly ONE building slice and keeps its owner
# afterwards. Phases 4-5 never add features: a slice there may touch only its person's modules plus its
# own new test and doc files (`extends: person_modules`).
# Globs: ** = any depth, * = one path segment. Paths are repo-relative with forward slashes.
# Frozen after phase 0 (change only by contract patch: a one-commit PR by Taeen; late-P0 work by its P0 owner is the other exception, 8.0): everything in the p0 slices
# except apps/web/src/modules/** and the e2e/doc files.

people:
  taeen: Mashfikuzzaman Taeen
  sara: Sara Binte Shafayet
  raisa: Raisa Tabassum
  salwa: Salwa Baki

# Every in-scope functional requirement of proposal 11.2 (tag P or S): 64 ids, plus 18 in phase 6 = 82. Each must appear in
# exactly one slice's `frs` list below, and only in phases 0-3 (no new FRs in phases 4-5).
required_frs: [
  FR-1.1, FR-1.2, FR-1.3, FR-1.4, FR-1.5,
  FR-2.1, FR-2.2, FR-2.3, FR-2.4,
  FR-3.1, FR-3.2, FR-3.3, FR-3.4, FR-3.5, FR-3.6,
  FR-4.1, FR-4.2, FR-4.3, FR-4.4, FR-4.6,
  FR-5.1, FR-5.2, FR-5.3, FR-5.5, FR-5.6, FR-5.7, FR-5.9,
  FR-6.1, FR-6.2, FR-6.3, FR-6.4,
  FR-7.1, FR-7.2, FR-7.3, FR-7.4,
  FR-8.1, FR-8.2, FR-8.3, FR-8.4, FR-8.5,
  FR-9.1, FR-9.2, FR-9.4,
  FR-10.1, FR-10.2,
  FR-11.1, FR-11.2,
  FR-12.1,
  FR-13.1, FR-13.2, FR-13.3, FR-13.4, FR-13.5, FR-13.6,
  FR-14.1, FR-14.2, FR-14.3, FR-14.4, FR-14.5,
  FR-15.1, FR-15.2, FR-15.3, FR-15.4, FR-15.5,
  # Phase 6 (proposal v3.0, CP-14): the selected concept
  FR-1.7, FR-2.6, FR-2.7, FR-4.7, FR-4.8, FR-5.4, FR-5.8, FR-5.10, FR-6.5,
  FR-7.5, FR-7.6, FR-7.7, FR-16.1, FR-16.2, FR-16.3, FR-16.4, FR-16.5, FR-17.1,
]

# Every route of the app (43). Each must be built by exactly one slice (`routes:` below) and be listed in
# apps/web/src/core/routes.ts. Placeholder pages from phase 0 do not count as building a route.
required_routes: [
  "/app", "/app/start", "/app/danger", "/app/age",
  "/app/child", "/app/pin", "/app/unlock", "/app/situation",
  "/app/wish", "/app/home", "/app/seal", "/app/evidence",
  "/app/evidence/:id", "/app/plan", "/app/law", "/app/law/:cardId",
  "/app/family-card", "/app/services", "/app/authorisation", "/",
  "/help", "/app/signals/:id", "/app/registry", "/app/registry/edit/:id?",
  "/app/spread", "/app/spread/link", "/app/spread/map", "/app/reports",
  "/app/threat", "/app/threat/safety", "/app/threat/accounts", "/app/threat/prevent",
  "/app/monitor", "/app/monitor/review/:alertId", "/app/pack", "/app/pack/print",
  "/app/handover", "/partner", "/partner/h/:token", "/app/ladder",
  "/app/privacy", "/demo", "/dashboard",
  "/app/discover", "/app/assist", "/app/prevent",
]

# Files that are frozen once phase 0 is tagged. A builder who touches one gets a "frozen" message.
frozen:
  - package.json
  - package-lock.json
  - apps/web/package.json
  - apps/web/vite.config.ts
  - apps/web/tailwind.config.ts
  - apps/web/eslint.config.js
  - apps/web/vitest.setup.ts
  - apps/web/index.html
  - apps/web/src/main.tsx
  - apps/web/src/core/**
  - apps/web/e2e/helpers.ts
  - apps/api/requirements.txt
  - apps/api/app/main.py
  - apps/api/app/core/**
  - apps/api/tests/conftest.py
  - shared/**
  - scripts/**
  - ownership.yaml
  - CLAUDE.md
  - DEEPTRACE_BUILD_SPEC.md

slices:

  # ---------------------------------------------------------------- phase 0: foundations (Mon 7 Dec)
  p0-taeen:   # "Spine": repo, contracts, routing, shells, placeholders, scripts
    phase: 0
    person: taeen
    title: Spine
    frs: [FR-1.2]
    paths:
      - package.json
      - package-lock.json
      - .gitignore
      - .gitattributes
      - .editorconfig
      - .prettierrc.json
      - apps/web/eslint.config.js
      - apps/web/vitest.setup.ts
      - LICENSE
      - README.md
      - CLAUDE.md
      - DEEPTRACE_BUILD_SPEC.md
      - ownership.yaml
      - .github/**
      - scripts/**
      - docs/proposal/**
      - docs/contract-patches.md
      - docs/work/p0-taeen/**
      - apps/web/package.json
      - apps/web/index.html
      - apps/web/vite.config.ts
      - apps/web/tsconfig*.json
      - apps/web/tailwind.config.ts
      - apps/web/postcss.config.js
      - apps/web/playwright.config.ts
      - apps/web/public/icons/**
      - apps/web/src/main.tsx
      - apps/web/src/vite-env.d.ts
      - apps/web/src/core/contracts.ts
      - apps/web/src/core/routes.ts
      - apps/web/src/core/module.ts
      - apps/web/src/core/router.tsx
      - apps/web/src/core/events.ts
      - apps/web/src/core/shells/**
      - apps/web/src/modules/**          # one placeholder folder per module (module.ts, pages/, i18n/)
      - apps/web/e2e/helpers.ts
      - apps/web/e2e/p0-taeen.spec.ts

  p0-sara:    # "Vault": hashing, crypto, encrypted store, session, API client
    phase: 0
    person: sara
    title: Vault
    frs: [FR-3.4, FR-3.6]
    paths:
      - apps/web/src/core/crypto/**
      - apps/web/src/core/hash/**
      - apps/web/src/core/store/**
      - apps/web/src/core/api.ts
      - apps/web/src/core/api.test.ts
      - docs/work/p0-sara/**

  p0-raisa:   # "Look and feel": tokens, fonts, primitives, i18n, UI state, deeptrace-ui skill
    phase: 0
    person: raisa
    title: Look and feel
    frs: [FR-1.3]
    paths:
      - apps/web/src/core/theme/**
      - apps/web/src/core/ui/**
      - apps/web/src/core/i18n/**
      - apps/web/src/core/state/**
      - .claude/skills/**
      - apps/web/e2e/p0-raisa.spec.ts
      - docs/work/p0-raisa/**

  p0-salwa:   # "Server and seed": API core, demo hash recipe, demo seed
    phase: 0
    person: salwa
    title: Server and seed
    frs: [FR-11.2]
    paths:
      - apps/api/**
      - shared/**
      - apps/web/src/core/demo/**
      - apps/web/e2e/p0-salwa.spec.ts
      - docs/work/p0-salwa/**

  # ---------------------------------------------------------------- phase 1: enter, seal, know the law, front door (Tue 8 Dec)
  p1-taeen:
    phase: 1
    person: taeen
    title: Safe entry and intake
    web_modules: [entry]
    frs: [FR-1.1, FR-1.4, FR-1.5, FR-2.1, FR-2.2, FR-2.3, FR-2.4]
    routes: ["/app", "/app/start", "/app/danger", "/app/age", "/app/child", "/app/pin", "/app/unlock", "/app/situation", "/app/wish", "/app/home"]
    paths:
      - apps/web/src/modules/entry/**
      - apps/web/e2e/p1-taeen.spec.ts
      - docs/work/p1-taeen/**

  p1-sara:
    phase: 1
    person: sara
    title: Sealing
    web_modules: [seal]
    api_modules: [receipts]
    frs: [FR-3.1, FR-3.2, FR-3.3, FR-3.5]
    routes: ["/app/seal", "/app/evidence", "/app/evidence/:id"]
    paths:
      - apps/web/src/modules/seal/**
      - apps/web/public/models/**
      - apps/api/app/modules/receipts/**
      - apps/api/tests/receipts/**
      - apps/web/e2e/p1-sara.spec.ts
      - docs/work/p1-sara/**

  p1-raisa:
    phase: 1
    person: raisa
    title: Legal routing and plan
    web_modules: [legal]
    frs: [FR-6.1, FR-6.2, FR-6.3, FR-6.4, FR-8.1, FR-8.5, FR-11.1]
    routes: ["/app/plan", "/app/law", "/app/law/:cardId", "/app/family-card", "/app/services", "/app/authorisation"]
    paths:
      - apps/web/src/modules/legal/**
      - apps/web/e2e/p1-raisa.spec.ts
      - docs/work/p1-raisa/**

  p1-salwa:
    phase: 1
    person: salwa
    title: Public homepage
    web_modules: [home]
    frs: []
    routes: ["/", "/help"]
    paths:
      - apps/web/src/modules/home/**
      - apps/web/public/home/**
      - apps/web/e2e/p1-salwa.spec.ts
      - docs/work/p1-salwa/**

  # ---------------------------------------------------------------- phase 2: signals, spread, threats, monitoring (Wed 9 Dec)
  p2-taeen:
    phase: 2
    person: taeen
    title: Signals and account registry
    web_modules: [signals, registry]
    frs: [FR-4.1, FR-4.2, FR-4.3, FR-4.4, FR-4.6, FR-14.1, FR-14.2, FR-14.3, FR-14.4, FR-14.5]
    routes: ["/app/signals/:id", "/app/registry", "/app/registry/edit/:id?"]
    paths:
      - apps/web/src/modules/signals/**
      - apps/web/src/modules/registry/**
      - apps/web/e2e/p2-taeen.spec.ts
      - docs/work/p2-taeen/**

  p2-sara:
    phase: 2
    person: sara
    title: Re-posts and distribution map
    web_modules: [spread]
    api_modules: [telegram]
    frs: [FR-5.1, FR-5.2, FR-5.3, FR-5.5, FR-5.6, FR-5.7, FR-5.9]
    routes: ["/app/spread", "/app/spread/link", "/app/spread/map", "/app/reports"]
    paths:
      - apps/web/src/modules/spread/**
      - apps/api/app/modules/telegram/**
      - apps/api/tests/telegram/**
      - apps/web/e2e/p2-sara.spec.ts
      - docs/work/p2-sara/**

  p2-raisa:
    phase: 2
    person: raisa
    title: Threat response
    web_modules: [threat]
    frs: [FR-13.1, FR-13.2, FR-13.3, FR-13.4, FR-13.5, FR-13.6]
    routes: ["/app/threat", "/app/threat/safety", "/app/threat/accounts", "/app/threat/prevent"]
    paths:
      - apps/web/src/modules/threat/**
      - apps/web/e2e/p2-raisa.spec.ts
      - docs/work/p2-raisa/**

  p2-salwa:
    phase: 2
    person: salwa
    title: Survivor-controlled monitoring
    web_modules: [monitor]
    api_modules: [monitoring]
    frs: [FR-15.1, FR-15.2, FR-15.3, FR-15.4, FR-15.5]
    routes: ["/app/monitor", "/app/monitor/review/:alertId"]
    paths:
      - apps/web/src/modules/monitor/**
      - apps/api/app/modules/monitoring/**
      - apps/api/tests/monitoring/**
      - apps/web/e2e/p2-salwa.spec.ts
      - docs/work/p2-salwa/**

  # ---------------------------------------------------------------- phase 3: pack, hand-over, follow-up, control, demo (Thu 10 Dec)
  p3-taeen:
    phase: 3
    person: taeen
    title: Evidence pack
    web_modules: [pack]
    frs: [FR-7.1, FR-7.2, FR-7.3, FR-7.4]
    routes: ["/app/pack", "/app/pack/print"]
    paths:
      - apps/web/src/modules/pack/**
      - apps/web/e2e/p3-taeen.spec.ts
      - docs/work/p3-taeen/**

  p3-sara:
    phase: 3
    person: sara
    title: Hand-over and partner inbox
    web_modules: [partner]
    api_modules: [referral]
    frs: [FR-8.2, FR-8.3, FR-8.4, FR-10.1]
    routes: ["/app/handover", "/partner", "/partner/h/:token"]
    paths:
      - apps/web/src/modules/partner/**
      - apps/api/app/modules/referral/**
      - apps/api/tests/referral/**
      - apps/web/e2e/p3-sara.spec.ts
      - docs/work/p3-sara/**

  p3-raisa:
    phase: 3
    person: raisa
    title: Escalation ladder and privacy controls
    web_modules: [ladder, privacy]
    frs: [FR-9.1, FR-9.2, FR-9.4, FR-12.1]
    routes: ["/app/ladder", "/app/privacy"]
    paths:
      - apps/web/src/modules/ladder/**
      - apps/web/src/modules/privacy/**
      - apps/web/e2e/p3-raisa.spec.ts
      - docs/work/p3-raisa/**

  p3-salwa:
    phase: 3
    person: salwa
    title: Presenter launcher and institution dashboard
    web_modules: [demo, dashboard]
    api_modules: [stats]
    frs: [FR-10.2]
    routes: ["/demo", "/dashboard"]
    paths:
      - apps/web/src/modules/demo/**
      - apps/web/src/modules/dashboard/**
      - apps/api/app/modules/stats/**
      - apps/api/tests/stats/**
      - apps/web/e2e/p3-salwa.spec.ts
      - docs/work/p3-salwa/**

  # ---------------------------------------------------------------- phase 4: join-up (Fri 11 Dec). No new features.
  # Each slice: its person's modules (all of phases 1-3) + new scenario specs + own docs.
  p4-taeen:
    phase: 4
    person: taeen
    title: Journeys S1 and S3, fixes
    extends: person_modules
    paths:
      - apps/web/e2e/scenario-s1.spec.ts
      - apps/web/e2e/scenario-s3.spec.ts
      - docs/work/p4-taeen/**
  p4-sara:
    phase: 4
    person: sara
    title: Journey S5, fixes
    extends: person_modules
    paths:
      - apps/web/e2e/scenario-s5.spec.ts
      - docs/work/p4-sara/**
  p4-raisa:
    phase: 4
    person: raisa
    title: Journeys S2 and S4, usability session, Q and A cards
    extends: person_modules
    paths:
      - apps/web/e2e/scenario-s2.spec.ts
      - apps/web/e2e/scenario-s4.spec.ts
      - docs/qa/**
      - docs/work/p4-raisa/**
  p4-salwa:
    phase: 4
    person: salwa
    title: Journey S6, homepage refresh, fixes
    extends: person_modules
    paths:
      - apps/web/e2e/scenario-s6.spec.ts
      - docs/work/p4-salwa/**

  # ---------------------------------------------------------------- phase 5: prove and polish (Sat 12 Dec). No new features.
  p5-taeen:
    phase: 5
    person: taeen
    title: Full demo spec, rehearsal kit
    extends: person_modules
    paths:
      - apps/web/e2e/demo.spec.ts
      - docs/demo/**
      - docs/work/p5-taeen/**
  p5-sara:
    phase: 5
    person: sara
    title: Zero-image proof, real-phone pass
    extends: person_modules
    paths:
      - apps/web/e2e/zero-image.spec.ts
      - docs/work/p5-sara/**
  p5-raisa:
    phase: 5
    person: raisa
    title: Safety checks, Bangla review
    extends: person_modules
    paths:
      - apps/web/e2e/safety.spec.ts
      - docs/qa/**
      - docs/work/p5-raisa/**
  p5-salwa:
    phase: 5
    person: salwa
    title: Responsive and accessibility sweep
    extends: person_modules
    paths:
      - apps/web/e2e/responsive.spec.ts
      - docs/work/p5-salwa/**

  # ---------------------------------------------------------------- phase 6: the selected concept (Sat 12 - Sun 13 Dec)
  # One slice, built by Taeen with Claude Code. It may touch the existing modules it extends (listed); the
  # one-person-per-phase rule of the lint applies to phases 0-5 only (CP-14).
  p6-taeen:
    phase: 6
    person: taeen
    title: Selected concept (AI assessment, Find copies, source graph, assistant, emergency window, redaction, prevention)
    web_modules: [discover, assist, prevent]
    api_modules: [analysis, discover]
    frs: [FR-1.7, FR-2.6, FR-2.7, FR-4.7, FR-4.8, FR-5.4, FR-5.8, FR-5.10, FR-6.5,
          FR-7.5, FR-7.6, FR-7.7, FR-16.1, FR-16.2, FR-16.3, FR-16.4, FR-16.5, FR-17.1]
    routes: ["/app/discover", "/app/assist", "/app/prevent"]
    paths:
      - apps/web/src/modules/discover/**
      - apps/web/src/modules/assist/**
      - apps/web/src/modules/prevent/**
      - apps/web/src/modules/signals/**
      - apps/web/src/modules/spread/**
      - apps/web/src/modules/pack/**
      - apps/web/src/modules/entry/**
      - apps/web/src/modules/threat/**
      - apps/web/src/modules/legal/**
      - apps/web/src/modules/home/**
      - apps/web/src/modules/demo/**
      - apps/web/src/modules/privacy/**
      - apps/web/src/modules/partner/**
      - apps/web/src/modules/dashboard/i18n/**
      - apps/api/app/modules/analysis/**
      - apps/api/app/modules/discover/**
      - apps/api/tests/analysis/**
      - apps/api/tests/discover/**
      - apps/api/requirements-ai.txt
      - apps/web/e2e/**
      - docs/demo/**
      - docs/work/p6-taeen/**
````

### Appendix C. `scripts/ownership_check.py`

**CP-14 change (Phase 6):** check 1 (one slice per person) runs for phases 0-5 only; check 3 refuses new FRs only in phases 4 and 5 (phase 6 adds features). Everything else is unchanged.

Needs PyYAML (in `apps/api/requirements.txt`). It was run against the yaml above: `--lint` prints `lint OK` (the carry-over paths of phases 2 and 3 are included in the overlap check); `slice_paths('p2-taeen')` matches `apps/web/src/modules/entry/pages/Pin.tsx` (his P1 module) and not Raisa's `modules/legal`; injected faults (an overlapping path, a doubled requirement, a dropped route, a wildcard that swallows a neighbour's file) are each reported; a throwaway git repository confirmed that a branch `p2/sara` passes while a stray edit to `core/ui` is flagged "FROZEN" and a branch not named `pN/<person>` is refused.

```python
"""Ownership guard: turns "no merge conflicts" into a mechanical check.

  python scripts/ownership_check.py            # slice taken from the branch name pN/<person>
  python scripts/ownership_check.py p2-sara    # or name the slice
  python scripts/ownership_check.py --lint     # check ownership.yaml itself
Exit code 0 = OK, 1 = violation. Needs PyYAML (installed with apps/api/requirements.txt).
"""
import fnmatch
import re
import subprocess
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
CFG = yaml.safe_load((ROOT / "ownership.yaml").read_text(encoding="utf-8"))
SLICES = CFG["slices"]


def seg_match(pat: str, text: str) -> bool:
    return fnmatch.fnmatchcase(text, pat)


def glob_match(glob: str, path: str) -> bool:
    """Does a repo glob (** = any depth, * = one segment) match a concrete path?"""
    g, p = glob.split("/"), path.split("/")

    def rec(i: int, j: int) -> bool:
        if i == len(g):
            return j == len(p)
        if g[i] == "**":
            return any(rec(i + 1, k) for k in range(j, len(p) + 1))
        return j < len(p) and seg_match(g[i], p[j]) and rec(i + 1, j + 1)

    return rec(0, 0)


def seg_overlap(a: str, b: str) -> bool:
    """Can two single-segment patterns match a common string? Exact when one is literal, else assume yes."""
    wa, wb = any(c in a for c in "*?["), any(c in b for c in "*?[")
    if not wa and not wb:
        return a == b
    if not wa:
        return seg_match(b, a)
    if not wb:
        return seg_match(a, b)
    return True  # both have wildcards: be conservative


def globs_overlap(a: str, b: str) -> bool:
    """Conservative test: True if some path could match both globs (never misses a real overlap)."""
    x, y = a.split("/"), b.split("/")
    seen: set = set()

    def rec(i: int, j: int) -> bool:
        if (i, j) in seen:
            return False
        seen.add((i, j))
        if i == len(x) and j == len(y):
            return True
        if i < len(x) and x[i] == "**":
            return rec(i + 1, j) or (j < len(y) and rec(i, j + 1))
        if j < len(y) and y[j] == "**":
            return rec(i, j + 1) or (i < len(x) and rec(i + 1, j))
        if i < len(x) and j < len(y) and seg_overlap(x[i], y[j]):
            return rec(i + 1, j + 1)
        return False

    return rec(0, 0)


def slice_paths(sid: str) -> list[str]:
    s = SLICES[sid]
    paths = list(s["paths"])
    for other in SLICES.values():
        if other["person"] != s["person"] or other is s:
            continue
        if s.get("extends") == "person_modules" and other["phase"] in (1, 2, 3):
            # phases 4-5: the person's modules and API modules, but no old specs (new scenario specs are their own)
            paths += [p for p in other["paths"] if not p.startswith(("docs/work/", "apps/web/e2e/"))]
        elif s["phase"] in (2, 3) and 1 <= other["phase"] < s["phase"]:
            # carry-over: unfinished work and bug fixes in the person's own earlier modules, their specs included
            paths += [p for p in other["paths"] if not p.startswith("docs/work/")]
    return paths


def lint() -> int:
    bad: list[str] = []
    # 1. four slices per phase, one per person
    for ph in range(6):
        people = sorted(s["person"] for s in SLICES.values() if s["phase"] == ph)
        if people != sorted(CFG["people"]):
            bad.append(f"phase {ph}: slices belong to {people}, expected one per person")
    # 2. no overlap between slices of the same phase
    ids = list(SLICES)
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if SLICES[a]["phase"] != SLICES[b]["phase"]:
                continue
            for ga in slice_paths(a):
                for gb in slice_paths(b):
                    if globs_overlap(ga, gb):
                        bad.append(f"OVERLAP phase {SLICES[a]['phase']}: {a} {ga}  <->  {b} {gb}")
    # 3. each required FR in exactly one slice of phases 0-3; nothing else
    count: dict = {}
    for sid, s in SLICES.items():
        for fr in s.get("frs", []):
            count.setdefault(fr, []).append(sid)
            if s["phase"] > 3:
                bad.append(f"{sid} lists {fr}: phases 4-5 add no features")
    for fr in CFG["required_frs"]:
        if len(count.get(fr, [])) != 1:
            bad.append(f"{fr} assigned to {count.get(fr, [])}")
    for fr in count:
        if fr not in CFG["required_frs"]:
            bad.append(f"{fr} is not a required FR")
    # 4. each route and each module has exactly one building slice
    declared_routes = {r for s in SLICES.values() for r in s.get("routes", [])}
    if declared_routes != set(CFG["required_routes"]):
        bad.append(f"routes differ from required_routes: {sorted(declared_routes ^ set(CFG['required_routes']))}")
    for key in ("routes", "web_modules", "api_modules"):
        owners: dict = {}
        for sid, s in SLICES.items():
            for r in s.get(key, []):
                owners.setdefault(r, []).append(sid)
        for r, o in owners.items():
            if len(o) != 1:
                bad.append(f"{key[:-1]} {r} owned by {o}")
    # 5. module folders are inside the owner's paths
    for sid, s in SLICES.items():
        for m in s.get("web_modules", []):
            if f"apps/web/src/modules/{m}/**" not in s["paths"]:
                bad.append(f"{sid}: module {m} not in paths")
        for m in s.get("api_modules", []):
            if f"apps/api/app/modules/{m}/**" not in s["paths"]:
                bad.append(f"{sid}: api module {m} not in paths")
    # 6. routes.ts (once it exists) must list exactly the routes declared here
    rts = ROOT / "apps/web/src/core/routes.ts"
    if rts.exists():
        in_code = set(re.findall(r"'(/[A-Za-z0-9_/:?.\-]*)'", rts.read_text(encoding="utf-8")))
        if in_code != set(CFG["required_routes"]):
            bad.append(f"routes.ts differs from required_routes: {sorted(in_code ^ set(CFG['required_routes']))}")
    print("\n".join(bad) if bad else "lint OK")
    return 1 if bad else 0


def git(*args: str) -> list[str]:
    out = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return [f for f in out.split("\0") if f]


def changed_files() -> list[str]:
    base = subprocess.run(["git", "merge-base", "HEAD", "origin/main"], cwd=ROOT, capture_output=True,
                          text=True, check=True).stdout.strip()
    files = set(git("diff", "--name-only", "--no-renames", "-z", base, "HEAD"))
    files |= set(git("diff", "--name-only", "--no-renames", "-z"))
    files |= set(git("diff", "--name-only", "--no-renames", "-z", "--cached"))
    files |= set(git("ls-files", "--others", "--exclude-standard", "-z"))
    return sorted(files)


def slice_from_branch() -> str:
    br = subprocess.run(["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=ROOT, capture_output=True,
                        text=True, check=True).stdout.strip()
    m = re.fullmatch(r"p(\d)/([a-z]+)", br)
    if not m:
        sys.exit(f"Branch '{br}' is not pN/<person>. Rename it or pass the slice id (for example p2-sara).")
    return f"p{m.group(1)}-{m.group(2)}"


def main() -> int:
    args = sys.argv[1:]
    if args[:1] == ["--lint"]:
        return lint()
    sid = args[0] if args else slice_from_branch()
    if sid not in SLICES:
        sys.exit(f"Unknown slice '{sid}'. Known: {', '.join(SLICES)}")
    mine = slice_paths(sid)
    outside = [f for f in changed_files() if not any(glob_match(g, f) for g in mine)]
    if outside:
        print(f"Slice {sid} touched files it does not own:")
        for f in outside:
            frozen = any(glob_match(g, f) for g in CFG["frozen"])
            print(f"  - {f}" + ("   (FROZEN: needs a contract patch)" if frozen else ""))
        print("Revert them, or ask Taeen (contract patch) or the owning person (an issue). See spec section 3.")
        return 1
    print(f"ownership OK for {sid}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

`scripts/py.mjs` (runs the project's Python on any operating system):

```js
// Runs the project's Python (the API venv first, then the system Python) with the given arguments.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const venv = process.platform === 'win32'
  ? join(root, 'apps/api/.venv/Scripts/python.exe')
  : join(root, 'apps/api/.venv/bin/python');
const candidates = existsSync(venv) ? [venv] : ['python3', 'python', 'py'];
for (const py of candidates) {
  const r = spawnSync(py, process.argv.slice(2), { stdio: 'inherit', cwd: root });
  if (!r.error) process.exit(r.status ?? 1);
}
console.error('No Python found. Install Python 3.11+ and create apps/api/.venv (see Appendix D).');
process.exit(1);
```

### Appendix D. Pull request template and setup

`.github/pull_request_template.md`:

```markdown
## Phase N · slice pN-<person> · <title>

**What a survivor or juror can do now**
- ...

**Requirements delivered** (ids from ownership.yaml): FR-x.y, ...
**Screens** (390 px and 1440 px screenshots in docs/work/<slice>/img/): ...
**Endpoints**: ...

### Checks (paste the last lines)
- [ ] `npm run check` ->
- [ ] `npm run own` -> `ownership OK for pN-<person>`
- [ ] Acceptance list of the brief ticked, in bn and en
- [ ] No literal strings, no raw hex, no new dependency, no edit outside owned paths
- [ ] Simulated things carry the Simulated badge; no image bytes in any request

**Deviations** (docs/work/<slice>/decisions.md): none / ...
**Hand-off note for the next phase**: ...
```

Setup (each person, first thing Tuesday; about 20 minutes; Taeen does steps 1 to 3 on Monday):

| Step | Windows 10 or 11 (PowerShell or Git Bash) | macOS | Ubuntu |
|---|---|---|---|
| Tools | `winget install Git.Git OpenJS.NodeJS.LTS Python.Python.3.12` | `brew install git node python@3.12` | `sudo apt install git nodejs npm python3 python3-venv` (Node 20 or newer) |
| Clone | `git clone <repo> deeptrace && cd deeptrace` | same | same |
| Web | `npm ci` then `npx playwright install chromium` | same | `npx playwright install --with-deps chromium` |
| API | `py -m venv apps\api\.venv && apps\api\.venv\Scripts\pip install -r apps\api\requirements.txt` | `python3 -m venv apps/api/.venv && apps/api/.venv/bin/pip install -r apps/api/requirements.txt` | same as macOS |
| Check | `npm run setup:check` | same | same |
| Run | `npm run dev` then open http://localhost:5173 | same | same |

Claude Code: log in; install the plugins of 0.4; on the first session follow 0.1.

### Appendix E. Test vectors and fixture rules

**SHA-256 of the ASCII string `abc`:** `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`.

**Custody chain** (`entryHash = sha256hex(prevHash + "|" + [id, caseId, evidenceId, at, action, detail].join("|"))`, first `prevHash` is 64 zeros):

| Entry | id, caseId, evidenceId | at | action | detail | entryHash |
|---|---|---|---|---|---|
| 1 | `c1`, `case-1`, `ev-1` | `2026-12-09T10:00:00.000Z` | `sealed` | `sha256 of file recorded` | `edd2200cdbff629af5fba036c778aa8f2c8977dddf9340bb896b83553e14c2fd` |
| 2 | `c2`, `case-1`, `ev-1` | `2026-12-09T10:00:05.000Z` | `context_added` | `link and platform added` | `8a12a6d7c9862383a7d3cf99056dae41e1b9fd6a01c740f36b3e79f6fde50731` |

Changing any field of entry 1 must make `verifyCustody` report `brokenAt: c1`.

**Receipt signature:** secret `demo-only-secret`, `sha256` = the SHA-256 of `abc` above, `serverTime` = `2026-12-09T10:00:07.000Z`; `sig` = HMAC-SHA-256 of `sha256 + "|" + serverTime` = `e882e68cfde2b8261744a7e9dcccfae5f0104c22acee961cab923413e0e6fbfa`.

**Perceptual hashes:** the demo hash recipe and exact distances are in 5.3. Real re-encodes of Sara's fixture families are measured in P1 and must stay at or below 10; record the numbers.

**Fixture rules:** fictional and non-explicit, always (landscapes, objects, synthetic faces with no nudity, no minors depicted; never a real person, page or case). Names only from section 5.1; accounts and links obviously fake; check once by hand that no fake link resolves to real content. Phone numbers only the proposal's helplines, or `01XXXXXXXXX`. Each fixture picture at most 300 KB; the seed pictures at most 30 KB.

*End of specification.*
