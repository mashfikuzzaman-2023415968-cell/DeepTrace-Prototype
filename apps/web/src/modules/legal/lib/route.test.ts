// T-RULES, T-SCEN, T-R10 (spec 9.1): the routing engine against the 5.2 table and the six scenarios of 5.1.
import { describe, expect, it } from 'vitest';
import type { RouteExtras, RuleId, Situation, TriageAnswers } from '@/core/contracts';
import { SCENARIOS } from '@/core/demo/scenarios';
import { EMPTY_TRIAGE, route } from './route';

const tri = (p: Partial<TriageAnswers>): TriageAnswers => ({ ...EMPTY_TRIAGE, ...p });
const ids = (r: ReturnType<typeof route>) => r.steps.map((s) => s.id);

describe('T-RULES: each rule fires for its minimal triage', () => {
  const cases: [RuleId, TriageAnswers, RouteExtras][] = [
    ['R1', EMPTY_TRIAGE, { danger: true }],
    ['R2', EMPTY_TRIAGE, { under18: 'unsure' }],
    ['R3', tri({ wishes: ['remove'] }), {}],
    ['R4', tri({ situations: ['fake_image'] }), {}],
    ['R5', tri({ situations: ['money_demand'] }), {}],
    ['R6', tri({ wishes: ['police'] }), {}],
    ['R7', tri({ policeRefused: true }), {}],
    ['R8', tri({ setting: 'university' }), {}],
    ['R9', tri({ setting: 'factory' }), {}],
    ['R10', tri({ situations: ['image_online'] }), {}],
    ['R11', tri({ notReady: true }), {}],
    ['R12', tri({ helper: true }), {}],
    ['R13', EMPTY_TRIAGE, {}], // D-13: every adult case, gender never asked
    ['R14', tri({ wantsCounselling: true }), {}],
    ['R15', tri({ situations: ['threat_to_share'] }), {}],
    ['R16', EMPTY_TRIAGE, { pendingMatch: true }],
    ['R17', tri({ situations: ['identity_exposure'] }), {}],
  ];
  it.each(cases)('%s', (rule, t, x) => {
    expect(route(t, x).firedRules).toContain(rule);
  });

  it('the empty triage fires only R13 (no step of its own) and still gives seal_evidence and helplines', () => {
    const r = route(EMPTY_TRIAGE);
    expect(r.firedRules).toEqual(['R13']);
    expect(ids(r)).toEqual(['seal_evidence', 'helplines']);
    expect(ids(route(null))).toEqual(['seal_evidence', 'helplines']);
  });

  it('helping_someone with not_sure gives at least seal_evidence and helplines', () => {
    const r = route(tri({ situations: ['helping_someone'], wishes: ['not_sure'] }));
    expect(ids(r)).toEqual(expect.arrayContaining(['seal_evidence', 'helplines']));
  });

  it('R2 returns only itself (and R1 in danger), with the child path as its single step', () => {
    const everything = tri({ situations: ['fake_image', 'money_demand'], wishes: ['remove', 'police'], helper: true });
    expect(route(everything, { under18: 'yes' }).firedRules).toEqual(['R2']);
    const r = route(everything, { under18: 'yes', danger: true });
    expect(r.firedRules).toEqual(['R1', 'R2']);
    expect(ids(r)).toEqual(['danger_call', 'child_path']);
  });

  it('stopncii only with the original; at most 5 steps, the rest in more', () => {
    expect(ids(route(tri({ wishes: ['remove'] })))).not.toContain('stopncii');
    const big = route(tri({ situations: ['fake_image', 'money_demand'], wishes: ['remove', 'keep_proof', 'talk', 'police'],
      hasOriginal: 'yes', policeRefused: true, helper: true, setting: 'university' }));
    expect(big.steps).toHaveLength(5);
    expect(big.more.length).toBeGreaterThan(0);
    expect(big.steps.map((s) => s.order)).toEqual([1, 2, 3, 4, 5]);
  });

  it('a tel or external step is "I will do it"; an app screen is "do it for me"', () => {
    const r = route(tri({ wishes: ['talk', 'remove'], hasOriginal: 'yes' }));
    expect(r.steps.find((s) => s.id === 'talk')).toMatchObject({ mode: 'ill_do_it', action: { kind: 'tel', number: '109' } });
    expect(r.steps.find((s) => s.id === 'stopncii')?.mode).toBe('ill_do_it');
    expect(r.steps.find((s) => s.id === 'platform_report')?.mode).toBe('do_it_for_me');
  });
});

describe('T-SCEN: the six scenarios give the exact rules and steps of spec 5.1', () => {
  it.each(Object.values(SCENARIOS))('$id', (s) => {
    const r = route(s.triage, { ...s.extras, hasEvidence: s.triage !== null });
    expect(r.firedRules).toEqual(s.expectedRules);
    expect(ids(r)).toEqual(s.expectedSteps);
    const seal = r.steps.find((x) => x.id === 'seal_evidence');
    if (seal) expect(seal.done).toBe(true); // "seal_evidence (done)" in every scenario that has it
  });
});

describe('T-R17: identity exposure', () => {
  it('offers "support first, no police" before anything else, then the threat path; no police step first', () => {
    const r = route(tri({ situations: ['identity_exposure'], wishes: ['police'] }));
    expect(r.firedRules).toContain('R17');
    expect(ids(r).slice(0, 2)).toEqual(['support_first', 'threat_path']);
    expect(r.steps[0].action).toEqual({ kind: 'route', to: '/app/services' });
    expect(r.steps[0].fromRules).toEqual(['R17']);
  });

  it('R13 never reads gender: every answer gives the same rules', () => {
    for (const g of ['woman', 'man', 'other', 'prefer_not'] as const) {
      expect(route(tri({ survivorGender: g, situations: ['fake_image'] })).firedRules).toEqual(route(tri({ situations: ['fake_image'] })).firedRules);
    }
  });
});

describe('T-R10: never mediation', () => {
  const ALL: Situation[] = ['image_online', 'fake_image', 'threat_to_share', 'money_demand', 'identity_exposure', 'helping_someone'];
  const ABUSE = ALL.slice(0, 5);
  const subsets = Array.from({ length: 1 << ALL.length }, (_, m) => ALL.filter((_, i) => m & (1 << i)));

  it('covers all 64 subsets of the six situations', () => {
    expect(subsets).toHaveLength(64);
    for (const situations of subsets) {
      const r = route(tri({ situations, wishes: ['remove', 'police'] }));
      expect(r.firedRules.includes('R10'), situations.join(',')).toBe(situations.some((s) => ABUSE.includes(s)));
      expect(r.mediationAllowed).toBe(false);
      for (const step of [...r.steps, ...r.more]) expect(step.id).not.toMatch(/mediat/);
    }
  });

  it('R10 brings the no-mediation card', () => {
    expect(route(tri({ situations: ['fake_image'] })).legalCardIds).toContain('no-mediation');
  });
});
