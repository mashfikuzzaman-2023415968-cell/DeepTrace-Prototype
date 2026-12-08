// T-FAILCLOSED, part one (spec 9.1): the label follows the 0.25 and 0.10 limits, and the check answers `unsure` for
// anything it cannot trust: a bad answer, a model that fails or cannot load, no canvas, or a run out of time.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHECK_TIMEOUT_MS, checkImage, EXPLICIT_AT, label, MODEL_TIMEOUT_MS, UNSURE_AT } from './classify';
import type { NsfwModel, Prediction } from './model';

/** Five probabilities with `risk` spread over the risky classes (`split` shares it between Porn, Hentai, Sexy). */
function answer(risk: number, split: [number, number, number] = [1, 0, 0]): Prediction[] {
  const [porn, hentai, sexy] = split;
  return [
    { className: 'Drawing', probability: 0 },
    { className: 'Hentai', probability: risk * hentai },
    { className: 'Neutral', probability: 1 - risk },
    { className: 'Porn', probability: risk * porn },
    { className: 'Sexy', probability: risk * sexy },
  ];
}

/** A model that answers with `predictions`, or throws `error`. */
const model = (predictions: Prediction[] | Error): NsfwModel => ({
  classify: async () => {
    if (predictions instanceof Error) throw predictions;
    return predictions;
  },
});

/** A loader that returns a model, or fails to load. */
const loader = (m: NsfwModel | Error) => async (): Promise<NsfwModel> => {
  if (m instanceof Error) throw m;
  return m;
};

/** A model whose answer never comes. */
const never = (): NsfwModel => ({ classify: () => new Promise<Prediction[]>(() => {}) });

/** The picture to check. Only its size is read here; the context it is drawn on is a stand-in. */
const IMG: CanvasImageSource = document.createElement('canvas');

describe('label: the thresholds of spec 8.1', () => {
  it('is safe under 0.10, unsure from 0.10 and explicit from 0.25 (Porn + Hentai + Sexy)', () => {
    expect(label(answer(0))).toBe('safe');
    expect(label(answer(UNSURE_AT - 0.0001))).toBe('safe');
    expect(label(answer(UNSURE_AT))).toBe('unsure');
    expect(label(answer(EXPLICIT_AT - 0.0001))).toBe('unsure');
    expect(label(answer(EXPLICIT_AT))).toBe('explicit');
    expect(label(answer(1))).toBe('explicit');
  });

  it('adds the three classes: 0.1 Hentai and 0.1 Sexy together are unsure', () => {
    expect(label(answer(0.2, [0, 0.5, 0.5]))).toBe('unsure');
    expect(label(answer(0.0324, [0.2, 0.75, 0.05]))).toBe('safe'); // the highest score of the neutral demo pictures
  });

  it('does not count Neutral and Drawing', () => {
    expect(label([
      { className: 'Drawing', probability: 0.99 },
      { className: 'Hentai', probability: 0 },
      { className: 'Neutral', probability: 0.01 },
      { className: 'Porn', probability: 0 },
      { className: 'Sexy', probability: 0 },
    ])).toBe('safe');
  });

  it.each<[string, Prediction[]]>([
    ['no answer', []],
    ['four classes', answer(0).slice(1)],
    ['a repeated class', [...answer(0).slice(0, 4), { className: 'Neutral', probability: 0 }]],
    ['an unknown class', answer(0).map((p, i) => (i === 4 ? { ...p, className: 'Other' as Prediction['className'] } : p))],
    ['NaN', answer(0).map((p, i) => (i === 3 ? { ...p, probability: NaN } : p))],
    ['over 1', answer(0).map((p, i) => (i === 3 ? { ...p, probability: 1.5 } : p))],
    ['negative', answer(0).map((p, i) => (i === 3 ? { ...p, probability: -0.1 } : p))],
  ])('is unsure for an answer it cannot trust: %s', (_name, predictions) => {
    expect(label(predictions)).toBe('unsure');
  });
});

describe('checkImage (T-FAILCLOSED)', () => {
  let ctx: { fillStyle: string; fillRect(...a: number[]): void; drawImage(...a: unknown[]): void };

  beforeEach(() => {
    // jsdom has no canvas: stand in for the 2-D context so a model can be handed one.
    ctx = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('hands the model a 224 px canvas with the picture drawn on it, and answers with its label', async () => {
    const classify = vi.fn<NsfwModel['classify']>(async () => answer(0));
    expect(await checkImage(IMG, async () => ({ classify }))).toBe('safe');
    const canvas = classify.mock.calls[0][0];
    expect([canvas.width, canvas.height]).toEqual([224, 224]);
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 224, 224);
    expect(ctx.drawImage).toHaveBeenCalledTimes(1);
    expect(await checkImage(IMG,loader(model(answer(0.4))))).toBe('explicit');
  });

  it('answers unsure, and never throws, when the model cannot load or fails', async () => {
    expect(await checkImage(IMG,loader(new Error('no model')))).toBe('unsure');
    expect(await checkImage(IMG,loader(model(new Error('context lost'))))).toBe('unsure');
    expect(await checkImage(IMG,loader(model([{ className: 'Porn', probability: NaN } as Prediction])))).toBe('unsure');
  });

  it('answers unsure when there is no canvas at all', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const classify = vi.fn(async () => answer(0));
    expect(await checkImage(IMG, async () => ({ classify }))).toBe('unsure');
    expect(classify).not.toHaveBeenCalled();
  });

  it('answers unsure when the run passes its time limit, even if the model would have said safe', async () => {
    vi.useFakeTimers();
    const pending = checkImage(IMG, loader(never()), 100);
    await vi.advanceTimersByTimeAsync(CHECK_TIMEOUT_MS); // long after the limit
    expect(await pending).toBe('unsure');
  });

  it('gives the first model load its own, longer time limit (a person picks a picture before the model has arrived)', async () => {
    vi.useFakeTimers();
    let release!: (m: NsfwModel) => void;
    const slowLoad = new Promise<NsfwModel>((resolve) => { release = resolve; });
    const inTime = checkImage(IMG, () => slowLoad, 100, 1000);
    await vi.advanceTimersByTimeAsync(600); // past the check's limit, inside the load's
    release(model(answer(0)));
    expect(await inTime).toBe('safe'); // the check starts when the model is there, and finishes in time
    const tooSlow = checkImage(IMG, () => new Promise<NsfwModel>(() => {}), 100, 1000);
    await vi.advanceTimersByTimeAsync(1001);
    expect(await tooSlow).toBe('unsure'); // the model never came
  });

  it('the limits are ordered: the check is 8 s, the first model load 30 s', () => {
    expect(CHECK_TIMEOUT_MS).toBe(8_000);
    expect(MODEL_TIMEOUT_MS).toBe(30_000);
  });
});
