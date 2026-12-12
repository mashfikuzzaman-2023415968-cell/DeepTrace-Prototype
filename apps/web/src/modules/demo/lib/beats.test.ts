// Every beat link of /demo must land on a real route (spec 10.3 against core/routes.ts), or the pitch breaks live.
import { matchPath } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SCENARIOS } from '@/core/demo/scenarios';
import { ROUTES } from '@/core/routes';
import { BEATS, SELECTED } from './beats';

const resolves = (url: string) => ROUTES.some((r) => matchPath({ path: r.path, end: true }, url.split('#')[0])); // a #part scrolls, it is not a route

describe('demo beats', () => {
  it('has the seven beats of spec 10.3, in order', () => {
    expect(BEATS.map((b) => b.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('every step resolves to a route in core/routes.ts and loads a known scenario', () => {
    for (const step of [...BEATS.flatMap((b) => b.steps), ...SELECTED]) {
      expect(resolves(step.route.replace(':id', '0b1c2d3e-0000-4000-8000-000000000000')), step.route).toBe(true);
      if (step.scenario) expect(SCENARIOS[step.scenario]).toBeDefined();
    }
  });

  it('the selected workflow has six steps plus two live ones; only the first starts fresh', () => {
    expect(SELECTED).toHaveLength(8);
    expect(SELECTED.map((s) => Boolean(s.keep))).toEqual([false, true, true, true, true, true, true, true]);
  });

  it('every scenario opens at a route in core/routes.ts', () => {
    for (const s of Object.values(SCENARIOS)) expect(resolves(s.opensAt), s.opensAt).toBe(true);
  });

  it('only the "then" half of beat 7 keeps the case already loaded', () => {
    expect(BEATS.flatMap((b) => b.steps).filter((s) => !s.scenario)).toEqual([{ route: '/app/monitor', optIn: true }]);
  });
});
