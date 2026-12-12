# P7 (Taeen): detection that holds up, live tracing, a meaning-based assistant

Asked for by Taeen on 12 Dec 2026: use public deepfake datasets (HiDF and similar) for the AI check, answer questions
by meaning (model download and the team's Anthropic key allowed), and trace where a picture has spread, including
Telegram and Facebook.

1. **AI check.** Measure the pretrained ViT on HiDF [44] and 140k Real and Fake Faces [45]; recalibrate with a small
   head on the frozen network's features (`apps/api/tools/finetune.py probe`); ship the head (`analysis/probe.npz`).
   The embedding is unchanged, so Find copies keeps its calibration.
2. **Tracing** (`api/trace`, `discover/TraceSection`): open public links one at a time, compare fingerprints in memory,
   follow Telegram "forwarded from", scan public Telegram channels, report Facebook login walls; optional consented
   web search (Google Vision, CP-15).
3. **Assistant** (`api/assist`): multilingual-e5-small ranks the verified entries by meaning; an optional, consented
   Claude Haiku re-check may only choose among those entries. Emergency words are checked first and never sent.
4. Homepage and proposal v3.1 describe the above; PDF rebuilt.

Tests: `tests/{trace,assist,analysis}`, `discover/lib/trace.test.ts`, `assist.test.tsx`, `e2e/p6-taeen.spec.ts`.

## P7.5 Know the law (homepage), 12 Dec 2026
Asked for by Taeen after comparing with Pashe Thakbo's law page: a refined, detailed, animated law section, more
detailed than theirs, without copying it.
- Replaces the four static `LawCards` with `LawHub` in the same `#law` section (home module only; no route, no core edit).
- Content only from proposal section 9 (9.1 to 9.5) and references [3] to [14], [19]; every section shows its [n].
- Four tabs (core/ui `Tabs`): (1) What is happening? six situations from 9.2/9.3, each with the sections that apply,
  where to go first, what also helps, what to keep; (2) The laws: ten instruments, 35 sections, search and topic filter,
  each section with what it says, what it means for you, the penalty where the proposal gives one, official text link
  (bdlaws ids from [3][4][5]); (3) From complaint to verdict: CSA timeline (s.40, s.32, s.45, s.30), PCA s.5, the
  honest evidence steps of 9.5, what the law does not do; (4) Who does what (9.4), numbers only from services.
- Trust strip: primary texts read Dec 2026, every fact sourced, lawyer review pending, information not advice; note
  that CSA 2026 repealed the Cyber Security Ordinance 2025.
- Motion: sliding selection pill (layoutId), staggered cards, height-animated expand, timeline line draw; all through
  `useMotion`, reduced motion fades only.
- Tests: data integrity (every id has en and bn text, every situation points at real sections), situation switch, search.

## P7.6 Law-Mate, complaint draft, fingerprint demo, business points (12 Dec 2026, asked for by Taeen: "all of them")
1. Proposal 17: social-intermediary framing, value unit, partner filter and rules, new sponsor groups (banks, insurers,
   telcos, government programmes, development partners), white-label/API as a later tier, the two cautions (C190 is a
   reason not a duty; no partner signed). Law-Mate cost and the five cost controls.
2. Complaint draft (home, Get ready tab): every field optional; the draft is built on screen, copied only on tap,
   never sent or saved; "draft, not an official complaint"; safety question shows 999 first.
3. Fingerprint demo (home, How it works): pick a picture or type a word; SHA-256 computed in the browser
   (crypto.subtle); one change, a different fingerprint; nothing leaves the page.
4. Law-Mate (home Know the law tab + assist API `POST /api/assist/law`): search over the 33 sections, 13 answers and
   support places in bn and en (e5 on this computer, keyword fallback in the browser). Optional, consented Claude
   Haiku writes a short answer only from that text, citing section ids; the server drops any answer whose citations
   are not in the corpus or that uses a banned word, and falls back to the sections. Cost: corpus as a cached system
   prompt, answer cache keyed by a hash of the question (the question itself is never kept), a per-minute cap,
   max_tokens 600. The act structure moves to `home/data/law.json` so the API and the page read one source.
