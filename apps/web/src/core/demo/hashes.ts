/**
 * Demo pHashes (spec 5.3). The values come only from `shared/demo-hashes.lock.json`, which the `gen hashes`
 * Playwright test computes in a real browser with the real `phash()`. Nothing here is typed in by hand.
 */
import type { Hex } from '../contracts';

/** Every key of the recipe in `shared/demo-hashes.json`. */
export type DemoHashKey = 'A_origin' | 'A_copy1' | 'A_copy2' | 'B_origin' | 'B_copy1' | 'B_copy2'
  | 'feed_A_match' | 'feed_B_possible' | 'U_unrelated1' | 'U_unrelated2';

// Optional on purpose: the lock file is generated in late P0 (Tuesday), after Sara's core/hash is merged.
const found = import.meta.glob<Record<string, Hex>>('../../../../../shared/demo-hashes.lock.json', { eager: true, import: 'default' });
const lock: Record<string, Hex> | undefined = Object.values(found)[0];

/** The 16-hex pHash for a recipe key, or undefined while the lock file does not exist yet (never a made-up value). */
export function demoHash(key: DemoHashKey): Hex | undefined {
  return lock?.[key];
}
