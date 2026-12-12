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
