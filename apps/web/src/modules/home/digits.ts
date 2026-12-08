// Phone numbers are strings, not quantities: `num()` would add thousands separators, so digits are mapped one by one.
import type { Lang } from '@/core/contracts';

const BN = '০১২৩৪৫৬৭৮৯';

/** A digit string shown in the reader's digits (Bangla digits for bn). Keep ASCII inside `tel:` links. */
export function digits(s: string, lang: Lang): string {
  return lang === 'bn' ? s.replace(/[0-9]/g, (d) => BN[Number(d)]) : s;
}
