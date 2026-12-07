// T-PHASH, the pure half (spec 9.1): every distance recorded in pairs.json equals hamming() of the recorded hashes,
// and each pair is in its band: a family within 10, unrelated above 18. The hashes were measured in a real browser
// (`GEN_PAIRS=1 npx playwright test e2e/p1-sara.spec.ts -g "gen pairs"`); that spec re-checks them live on every run.
import { describe, expect, it } from 'vitest';
import { HAMMING_LIKELY, HAMMING_POSSIBLE, hamming } from '@/core/hash';
import json from './pairs.json';

/** One measured pair: which pictures, their distance, and what it must prove. */
interface Pair {
  a: string;
  b: string;
  hamming: number;
  expect: 'likely' | 'possible' | 'unrelated' | 'notRecognised';
}
// JSON types every `expect` as `string`; the file is ours and the cast names what it really holds.
const file = json as unknown as { pictures: Record<string, string>; pairs: Pair[] };

describe('T-PHASH: the fixtures calibrate FR-5.1', () => {
  it('records a 16-hex pHash for each of the nine pictures', () => {
    expect(Object.keys(file.pictures)).toHaveLength(9);
    for (const hash of Object.values(file.pictures)) expect(hash).toMatch(/^[0-9a-f]{16}$/);
  });

  it.each(file.pairs)('$a | $b is $expect ($hamming)', ({ a, b, hamming: measured, expect: band }) => {
    const d = hamming(file.pictures[a], file.pictures[b]);
    expect(d).toBe(measured); // the file tells the truth about its own hashes
    if (band === 'likely') expect(d).toBeLessThanOrEqual(HAMMING_LIKELY);
    else if (band === 'possible') {
      expect(d).toBeGreaterThan(HAMMING_LIKELY);
      expect(d).toBeLessThanOrEqual(HAMMING_POSSIBLE);
    } else {
      expect(d).toBeGreaterThan(18); // unrelated pictures, and the limit we state rather than hide
    }
  });

  it('keeps the constants honest: a re-encode is the same picture, and no unrelated pair falls inside the bands', () => {
    const p = file.pictures;
    expect(hamming(p['original.png'], p['reencode-q60.jpg'])).toBe(0);
    const unrelated = file.pairs.filter((x) => x.expect === 'unrelated');
    expect(unrelated).toHaveLength(10);
    for (const { a, b } of unrelated) expect(hamming(p[a], p[b]), `${a} | ${b}`).toBeGreaterThan(HAMMING_POSSIBLE);
  });

  it('states the limit instead of hiding it: the screenshot of a screenshot is not recognised', () => {
    const limit = file.pairs.find((x) => x.expect === 'notRecognised');
    expect(limit).toMatchObject({ a: 'original.png', b: 'screenshot-of-screenshot.png' });
    expect(limit!.hamming).toBeGreaterThan(18); // the same picture, outside what a 64-bit pHash can see
  });
});
