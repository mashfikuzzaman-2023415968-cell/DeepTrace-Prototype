// The shape of pairs.json and the one band limit the hash constants do not give, shared by the unit test
// (pairs.test.ts) and the e2e spec, so the two can never check different rules.
// A relative path, not '@/': the e2e spec imports this file too, and Playwright's loader does not know the alias.
import { HAMMING_LIKELY, HAMMING_POSSIBLE } from '../../../core/hash';

/** What a pair must prove. `notRecognised` is a stated limit: the same picture, outside what a pHash can see. */
export type Band = 'likely' | 'possible' | 'unrelated' | 'notRecognised';
/** One measured pair. */
export interface Pair { a: string; b: string; hamming: number; expect: Band }
/** pairs.json: every picture's pHash and the measured pairs. */
export interface PairsFile { pictures: Record<string, string>; pairs: Pair[] }

/** Unrelated pictures (and the stated limit) must be more than this many bits apart: well clear of both bands. */
export const UNRELATED_ABOVE = 18;

/** True when a distance is inside the band a pair claims. */
export function inBand(d: number, band: Band): boolean {
  if (band === 'likely') return d <= HAMMING_LIKELY;
  if (band === 'possible') return d > HAMMING_LIKELY && d <= HAMMING_POSSIBLE;
  return d > UNRELATED_ABOVE;
}
