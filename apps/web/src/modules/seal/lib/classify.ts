/**
 * The on-device check (FR-3.2, spec 8.1): five class probabilities become the one label the app stores.
 * Fail closed: anything that is not a clean answer from a working model is `unsure`, and `unsure` and `explicit`
 * both keep the picture hidden.
 */
import type { EvidenceItem } from '@/core/contracts';
import type { ModelLoader, Prediction } from './model';

/** The label stored on an evidence item. */
export type Nsfw = EvidenceItem['nsfw'];
/** `Porn + Hentai + Sexy` at or above this is `explicit`. */
export const EXPLICIT_AT = 0.25;
/** At or above this (and under `EXPLICIT_AT`) it is `unsure`; under it, `safe`. */
export const UNSURE_AT = 0.1;
/** The classification itself may take this long once the model is in memory. Past it the answer is `unsure`. */
export const CHECK_TIMEOUT_MS = 8_000;
/**
 * The first load of the model (a few MB from our own server) may take this long. It has its own limit, longer than
 * the check's: a person picks a picture within seconds of opening the screen, and must not lose the answer because
 * the model was still on its way. Past it the answer is `unsure`.
 */
export const MODEL_TIMEOUT_MS = 30_000;

/** What a picture is scaled to before it goes in: the model's own input size, light on a phone. */
const SIZE = 224;
const CLASSES: ReadonlySet<string> = new Set(['Drawing', 'Hentai', 'Neutral', 'Porn', 'Sexy']);
const RISKY: ReadonlySet<string> = new Set(['Porn', 'Hentai', 'Sexy']);

/**
 * Maps the model's five probabilities to one label. A missing or repeated class, an unknown class, or a number that
 * is not a probability is `unsure`: a `safe` needs an answer the app can trust.
 */
export function label(predictions: Prediction[]): Nsfw {
  const seen = new Set<string>();
  let risk = 0;
  for (const { className, probability } of predictions) {
    if (!CLASSES.has(className) || seen.has(className)) return 'unsure';
    if (!Number.isFinite(probability) || probability < 0 || probability > 1) return 'unsure';
    seen.add(className);
    if (RISKY.has(className)) risk += probability;
  }
  if (seen.size !== CLASSES.size) return 'unsure';
  return risk >= EXPLICIT_AT ? 'explicit' : risk >= UNSURE_AT ? 'unsure' : 'safe';
}

/** Draws a picture on a small canvas: faster and lighter than letting the model read a full-size photo. */
function smallCanvas(img: CanvasImageSource): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no 2d canvas'); // fail closed: the caller answers `unsure`
  ctx.fillStyle = 'white'; // transparent areas count as white, the same as in the fingerprint
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(img, 0, 0, SIZE, SIZE);
  return canvas;
}

/** What `p` settles to within `ms`, or null when it is still pending then. */
function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([p, expired]).finally(() => clearTimeout(timer));
}

/**
 * Runs the check. Never throws: an error, a model that cannot load or is too slow, a run out of time, or an answer
 * that cannot be trusted all give `unsure`.
 */
export async function checkImage(
  img: CanvasImageSource,
  load: ModelLoader,
  timeoutMs = CHECK_TIMEOUT_MS,
  loadMs = MODEL_TIMEOUT_MS,
): Promise<Nsfw> {
  try {
    const model = await within(load(), loadMs);
    if (!model) return 'unsure'; // the model did not arrive in time
    const answer = await within(model.classify(smallCanvas(img)), timeoutMs);
    return answer ? label(answer) : 'unsure'; // a run out of time
  } catch {
    return 'unsure'; // no canvas, a failed load, a failed run: the picture stays hidden
  }
}
