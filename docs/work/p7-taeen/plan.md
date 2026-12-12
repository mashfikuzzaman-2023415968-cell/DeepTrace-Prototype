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
