// The model loader recovers: a classifier script that failed to load once (offline on first use) is tried again by
// the next picture, instead of every later picture staying `unsure` until a reload.
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.resetModules();
  delete (globalThis as Record<string, unknown>).__deeptraceClassifier;
  document.head.querySelectorAll('script').forEach((s) => s.remove());
});

/** Answers the next added <script> with a load error, or with a run that registers a classifier. */
function answerNextScript(ok: boolean) {
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      for (const node of r.addedNodes) {
        if (!(node instanceof HTMLScriptElement)) continue;
        observer.disconnect();
        if (ok) {
          (globalThis as Record<string, unknown>).__deeptraceClassifier = {
            load: async () => ({ classify: async () => [] }),
            MobileNetV2Model: {},
          };
          node.dispatchEvent(new Event('load'));
        } else {
          node.dispatchEvent(new Event('error'));
        }
      }
    }
  });
  observer.observe(document.head, { childList: true });
}

describe('loadModel', () => {
  it('tries the script again after a failed load, and removes the failed tag', async () => {
    const { loadModel } = await import('./model');
    answerNextScript(false);
    await expect(loadModel()).rejects.toThrow('could not load');
    expect(document.head.querySelectorAll('script')).toHaveLength(0); // the failed tag is gone

    answerNextScript(true);
    await expect(loadModel()).resolves.toHaveProperty('classify'); // the second picture gets a model
    expect(document.head.querySelectorAll('script')).toHaveLength(1);
  });

  it('adds the script once, however many pictures ask', async () => {
    const { loadModel } = await import('./model');
    answerNextScript(true);
    const [a, b] = await Promise.all([loadModel(), loadModel()]);
    expect(a).toBe(b);
    expect(document.head.querySelectorAll('script')).toHaveLength(1);
  });
});
