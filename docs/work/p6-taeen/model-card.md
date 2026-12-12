# Model card: the AI check (CP-14, spec 8.6 step 2)

**What it is.** `prithivMLmods/Deep-Fake-Detector-v2-Model`, a ViT-Base/16 image classifier published for deepfake
detection. Licence: **Apache-2.0**. Run with PyTorch (CPU) and OpenCV in
`apps/api/app/modules/analysis/`. Not committed (343 MB, git-ignored); `npm run setup:ai` downloads it.

**Pinned files (SHA-256, checked by `scripts/setup_ai.py`).**

| File | SHA-256 |
|---|---|
| `config.json` | `b2a87a8b9c4fedab5ba35c3cd4cb3b3ba927c595c356a4897c7bd7713ea25565` |
| `preprocessor_config.json` | `445c77049d082004aa07593344d5e1f521f1198228bf586196f70ce7ae021414` |
| `model.safetensors` | `88ac0939285009e3700cfc9b9a0912b14b092d200ef0df86efe4f2cf190ea4de` |

**Recalibration (P7).** `p` now comes from a small logistic-regression head (`analysis/probe.npz`) trained on the
frozen network's features with public research data only: HiDF [44] (CC BY-NC 4.0, non-commercial) and 140k Real and
Fake Faces [45]. Held-out AUC 0.785 (HiDF) and 0.921 (140k); real photographs flagged fell from 37% to 7%
(`docs/work/p7-taeen/progress.md`). Pictures far from that data answer *cannot assess*. Without the head file the
network's own softmax is used.

**How its answer becomes our words.** The model's own labels are never shown. `p` = the head's probability of the
manipulation class. Shorter side under 64 px → *cannot assess* (`too_small`). `p ≥ 0.85` → *indicators found*, band
high; `0.65 ≤ p < 0.85` → *indicators found*, medium; `0.35 < p < 0.65` → *cannot assess* (`model_uncertain`, we do
not guess); `0.15 < p ≤ 0.35` → *no indicators*, medium; `p ≤ 0.15` → *no indicators*, high. The band says how
clear the indicator is, never a probability. No percentage is ever shown or returned.

**Fails closed.** No model folder, a load error, an unreadable file or a timeout → *cannot assess*
(`model_unavailable` / `unsupported_format`). Everything else in the app keeps working.

**Privacy.** Runs only after the person ticks the consent box (never pre-ticked) and taps Run. The browser sends the
picture once to the local API with the consent header; it is decoded in memory and nothing is written (T-AI-NOSTORE:
no new files, no BLOBs, the audit row holds only method, path, status and time). The 768-d CLS embedding (rounded to
4 places) is returned and kept, encrypted, on the phone for Find copies.

**Limits we say on screen.** An indicator, not a verdict. It cannot tell who made a picture, whether the person
consented, or what a court will decide. Pictures unlike its training data (screenshots, for example) may land in
*cannot assess*. Never "fake", "real", "authentic" or "abusive".
