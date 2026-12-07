// pHash (pure part) and hamming. The canvas part runs in a real browser: T-HASHLOCK (p0-salwa) and T-PHASH (p1-sara).
import { describe, expect, it } from 'vitest';
import { HAMMING_LIKELY, HAMMING_POSSIBLE, hamming, phashFromLuma } from './index';

/** A 32x32 test scene: a diagonal gradient with a bright square; `flip` mirrors it left to right. */
function scene(flip = false): Float64Array {
  const g = new Float64Array(1024);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const xx = flip ? 31 - x : x;
      g[y * 32 + x] = (xx + y) * 3 + (xx > 4 && xx < 14 && y > 6 && y < 20 ? 120 : 0);
    }
  }
  return g;
}

describe('pHash', () => {
  it('gives 16 lowercase hex characters, the same every time', () => {
    const h = phashFromLuma(scene());
    expect(h).toMatch(/^[0-9a-f]{16}$/);
    expect(phashFromLuma(scene())).toBe(h);
  });

  it('ignores overall brightness and contrast (DC left out of the median)', () => {
    const brighter = scene().map((v) => v * 0.8 + 30);
    expect(hamming(phashFromLuma(brighter), phashFromLuma(scene()))).toBe(0);
  });

  it('a slightly noisy copy stays close; a different picture is far', () => {
    const noisy = scene().map((v, i) => v + ((i * 7919) % 5) - 2);
    expect(hamming(phashFromLuma(noisy), phashFromLuma(scene()))).toBeLessThanOrEqual(HAMMING_LIKELY);
    expect(hamming(phashFromLuma(scene(true)), phashFromLuma(scene()))).toBeGreaterThan(HAMMING_POSSIBLE);
  });

  it('refuses a grid that is not 32x32', () => {
    expect(() => phashFromLuma(new Float64Array(10))).toThrow();
  });
});

describe('hamming', () => {
  it('counts differing bits', () => {
    expect(hamming('0000000000000000', '0000000000000000')).toBe(0);
    expect(hamming('0000000000000000', 'ffffffffffffffff')).toBe(64);
    expect(hamming('8000000000000001', '0000000000000000')).toBe(2);
  });

  it('refuses anything that is not a 16-hex pHash', () => {
    expect(() => hamming('xyz', '0000000000000000')).toThrow();
  });

  it('keeps the bands of spec 4.2', () => {
    expect([HAMMING_LIKELY, HAMMING_POSSIBLE]).toEqual([10, 14]);
  });
});
