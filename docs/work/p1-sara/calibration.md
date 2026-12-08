# p1-sara calibration: the FR-5.1 measurement

**What this is.** Spec 8.1 makes this file the whole calibration of FR-5.1 ("threshold calibrated on the fictional
set"): measured Hamming distances between pictures that are, or are not, the same picture, with the app's own
`phash()` (spec 4.2). It also records the on-device classifier's scores on the neutral fixture pictures.

## How it was measured

- Pictures: generated, neutral, flat-colour, nobody in them (landscape, night mountains, tea garden, river delta,
  geometric pattern), in the style of the six demo pictures.
- Hashes: `phash()` from `apps/web/src/core/hash/index.ts`, the real canvas path a live seal uses, in Chromium through
  Playwright. Distances: `hamming()` from the same file.
- Machine: Sara's laptop (Windows 11, Node 24.18), Tuesday 8 December 2026, 02:30 to 02:45. A first run on the
  first generator draft and a sweep on crop and frame sizes.

## Results: distance from the original picture

Two versions of the same landscape were used, a flat one and one with photographic grain.

| Change made to the picture | Flat | With grain | Band (10 / 14) |
|---|---|---|---|
| Nothing (the original) | 0 | 0 | |
| JPEG re-encode at quality 75, 60 or 45 | 0 | 0 | likely the same |
| Downscaled to half and back up | 0 | 0 | likely the same |
| Rotated by 1 degree | 4 | 6 | likely the same |
| Crop keeping 98 % (1 % off each side) | 2 | 4 | likely the same |
| Crop keeping 95 % | 10 | 6 | at the limit / likely |
| Crop keeping 90 % | 12 | 12 | possibly the same |
| Crop keeping 85 % | 16 | 16 | not the same |
| Crop keeping 80 % | 24 | 22 | not the same |
| Picture shown on a phone screen, 90 % of the screen | 26 | 26 | not the same |
| Picture shown on a phone screen, 70 % | 24 | 26 | not the same |
| Picture shown on a phone screen, 50 % | 24 | 22 | not the same |
| Picture shown on a phone screen, 30 % (a post in a feed) | 22 | 22 | not the same |

The first draft, a screenshot of a post containing the picture (status bar, header, text, reactions, bottom bar):
**26**. Four unrelated pictures against the original: **34, 34, 30, 32**. Against each other: 26 to 42. The smallest
distance between any two unrelated pictures was **26**.

## What it means

1. **The constants stay: `HAMMING_LIKELY = 10`, `HAMMING_POSSIBLE = 14`.** No contract patch is asked for.
2. **What "likely the same image" catches:** a copy that was re-encoded, resized, lightly rotated or lightly trimmed.
3. **What it does not catch:** a crop of more than about 5 % per side, and a picture inside a screenshot of a post.
   Those land at 22 to 26, the same range as unrelated pictures (26 and more). Raising the threshold to catch them
   would also group unrelated pictures, and the brief's limit for a patch is 11. This is a limit of the 64-bit DCT
   pHash fixed in spec 4.2, not of the constants. It must be said on screen in Phase 2 ("likely the same image",
   never "same") and is an honest-limit line for the jury.
4. **The brief asked to be told before Wednesday 09:00 if a family is above 10.** Two are: crop (24 at 80 %) and
   screenshot of a screenshot (26). Told on Tuesday 8 December, in the plan.

## Classifier scores on neutral pictures

`Porn + Hentai + Sexy` summed, MobileNetV2 (nsfwjs 4.4.0), each picture drawn on a 224x224 canvas first.

| Picture | Sum | Neutral | Drawing |
|---|---|---|---|
| demo `s1-screenshot.png` | 0.0006 | 0.5373 | 0.4621 |
| demo `s2-threat-1.png` | 0.0063 | 0.9261 | 0.0676 |
| demo `s2-threat-2.png` | 0.0324 | 0.8233 | 0.1443 |
| demo `s4-threat.png` | 0.0087 | 0.7359 | 0.2554 |
| demo `s5-screenshot.png` | 0.0007 | 0.9664 | 0.0328 |
| demo `s6-post.png` | 0.0009 | 0.0565 | 0.9426 |

The committed fixtures, through the app's own loader (`modules/seal/lib/model.ts`), Tuesday 09:30:

| Fixture | Sum | Neutral | Drawing |
|---|---|---|---|
| `original.png` | 0.0003 | 0.4427 | 0.5570 |
| `reencode-q60.jpg` | 0.0005 | 0.3856 | 0.6139 |
| `crop.png` | 0.0003 | 0.4385 | 0.5611 |
| `crop-90.png` | 0.0002 | 0.4170 | 0.5828 |
| `screenshot-of-screenshot.png` | 0.0006 | 0.8727 | 0.1267 |
| `unrelated-1.png` | 0.0014 | 0.1604 | 0.8382 |
| `unrelated-2.png` | 0.0011 | 0.8265 | 0.1723 |
| `unrelated-3.png` | 0.0001 | 0.0598 | 0.9401 |
| `unrelated-4.png` | 0.0010 | 0.8261 | 0.1729 |

Across all 15 pictures the highest sum is 0.032, three times under the 0.10 "unsure" line, so the thresholds stay
(`decisions.md` D-S3). **What was not measured:** a missed explicit picture. The fixtures are neutral by rule, so no
false-negative number exists or is claimed (proposal 25.6; Appendix A item 20 stays open for the team).

## Final table of the committed fixtures

From `apps/web/src/modules/seal/fixtures/pairs.json`, measured in Chromium by the app's `phash()`
(`GEN_PAIRS=1 npx playwright test e2e/p1-sara.spec.ts -g "gen pairs" --project=desktop`), re-checked live by the
default e2e run and by `fixtures/pairs.test.ts` (T-PHASH).

| Pair | Hamming | Band it proves |
|---|---|---|
| original / re-encode q60 | 0 | likely the same (≤ 10) |
| original / crop 98 % | 2 | likely the same |
| original / crop 90 % | 12 | possibly the same (11 to 14) |
| original / screenshot of a screenshot | 26 | **not recognised**: a stated limit |
| original / unrelated 1, 2, 3, 4 | 32, 34, 30, 32 | unrelated (> 18) |
| unrelated pairs (6) | 26 to 42 | unrelated |

The live seal of `original.png` in the app gives pHash `bbe9c016ed9344ac`, the value in the file.

## Timing (spec 8.1 acceptance)

From picking the picture to the Seal button being ready, headless Chromium on Sara's laptop, software rendering:
a 1.83 MB, 1080 × 1920 screenshot with the model in memory: **620 to 784 ms** over 6 runs. The very first picture,
picked the moment the screen opens (model not yet loaded, empty cache): 2.7 to 6.3 s. The "under 3 s on a mid-range
phone" check is for the Phase 5 real-phone pass.
