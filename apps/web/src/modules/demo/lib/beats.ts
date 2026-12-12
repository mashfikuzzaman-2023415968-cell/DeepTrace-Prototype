// The seven beats of the demo script (spec 10.3, proposal Appendix B), as data. Each step either loads its scenario
// fresh (wipe, seed, unlock with the demo PIN) or keeps the case already loaded (the "then" half of beat 7).
import type { ScenarioId } from '@/core/contracts';

/** One click of the presenter: an optional scenario to load, then a route (a ROUTES pattern; `:id` is filled in).
 *  `optIn`: turn monitoring on first, as if the survivor had opted in months ago (beat 7's alert needs it). */
export interface Step { scenario?: ScenarioId; route: string; optIn?: boolean;
  /** Keep the case already open (so "Add to my case" on one step shows on the next); load the scenario only if none is. */
  keep?: boolean }
/** A beat: its number and its steps in order (its point is the i18n key `beat.<n>.point`). */
export interface Beat { n: number; steps: Step[] }

export const BEATS: readonly Beat[] = [
  { n: 1, steps: [{ scenario: 's2-threat-shared-phone', route: '/app' }] },
  { n: 2, steps: [{ scenario: 's2-threat-shared-phone', route: '/app/threat' }] },
  { n: 3, steps: [{ scenario: 's5-police-refuse', route: '/app/spread/link' }] },
  { n: 4, steps: [{ scenario: 's1-fake-page', route: '/app/signals/:id' }] },
  { n: 5, steps: [{ scenario: 's1-fake-page', route: '/app/plan' }, { scenario: 's5-police-refuse', route: '/app/plan' }] },
  { n: 6, steps: [{ scenario: 's1-fake-page', route: '/app/pack/print' }] },
  { n: 7, steps: [{ scenario: 's1-fake-page', route: '/app/ladder' }, { route: '/app/monitor', optIn: true }] },
];

/** The selected workflow (CP-14, proposal 6.0): its six steps on S1, one click each, then the two live steps (P7):
 *  tracing on the internet and "Was it taken down?". Step 1 starts fresh. */
export const SELECTED: readonly Step[] = [
  { scenario: 's1-fake-page', route: '/app/seal' },
  { scenario: 's1-fake-page', route: '/app/signals/:id', keep: true },
  { scenario: 's1-fake-page', route: '/app/discover', keep: true },
  { scenario: 's1-fake-page', route: '/app/spread/map', keep: true },
  { scenario: 's1-fake-page', route: '/app/assist', keep: true },
  { scenario: 's1-fake-page', route: '/app/pack', keep: true },
  { scenario: 's1-fake-page', route: '/app/discover#trace', keep: true },
  { scenario: 's1-fake-page', route: '/app/registry', keep: true },
];

/** The short code a presenter says aloud: "S1" for `s1-fake-page`. */
export const code = (id: ScenarioId) => id.slice(0, 2).toUpperCase();
