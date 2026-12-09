import { describe, expect, it } from 'vitest';
import { totalsBy, type StatsRow } from './stats';

const rows: StatsRow[] = [
  { caseType: 'fake_image', outcome: 'removed', n: 18 },
  { caseType: 'image_online', outcome: 'removed', n: 22 },
  { caseType: 'image_online', outcome: 'referred', n: 12 },
];

describe('totalsBy', () => {
  it('sums only the groups it was given, largest first', () => {
    expect(totalsBy(rows, 'caseType')).toEqual([{ key: 'image_online', n: 34 }, { key: 'fake_image', n: 18 }]);
    expect(totalsBy(rows, 'outcome')).toEqual([{ key: 'removed', n: 40 }, { key: 'referred', n: 12 }]);
    expect(totalsBy([], 'outcome')).toEqual([]);
  });
});
