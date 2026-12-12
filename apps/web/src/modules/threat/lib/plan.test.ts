// T-THREAT (spec 9): the shared-phone answer hides and reorders the alerting steps; "already paid" shows 16236.
// The real legal engine runs through its public api, exactly as the pages call it.
import { describe, expect, it } from 'vitest';
import { getModuleApi } from '@/core/module';
import { SCENARIOS } from '@/core/demo/scenarios';
import { telLabel } from './format';
import { threatPlan, type LegalApi, type ThreatStep } from './plan';

const legal = getModuleApi<LegalApi>('legal');
const s2 = SCENARIOS['s2-threat-shared-phone'].triage!; // both scenarios always carry a triage
const s4 = SCENARIOS['s4-male-sextortion'].triage!;
const ids = (steps: ThreatStep[]) => steps.map((s) => s.id);

describe('T-THREAT', () => {
  it('the legal api is there', () => expect(legal).toBeDefined());

  it('S2, shared phone: block and secure leave "now" and come last in "later"', () => {
    const p = threatPlan({ triage: s2, ext: {} }, legal);
    expect(ids(p.now)).not.toContain('block');
    expect(ids(p.now)).not.toContain('secure');
    expect(ids(p.later)).toEqual(['block', 'secure']);
    expect(ids(p.now)).toEqual(['keep_chat', 'seal', 'report', 'stopncii']);
  });

  it('closeBy "yes" folds them away even when the triage did not say shared phone', () => {
    const p = threatPlan({ triage: { ...s2, sharedPhone: false }, ext: { closeBy: 'yes' } }, legal);
    expect(ids(p.later)).toEqual(['block', 'secure']);
  });

  it('closeBy "no" keeps every step in "now", in order', () => {
    const p = threatPlan({ triage: s2, ext: { closeBy: 'no' } }, legal);
    expect(p.later).toEqual([]);
    expect(ids(p.now)).toEqual(['keep_chat', 'seal', 'block', 'report', 'secure', 'stopncii']);
  });

  it('S4, already paid: R5 fires, "do not pay" comes first and the bank step calls 16236', () => {
    const p = threatPlan({ triage: s4, ext: { paid: true } }, legal);
    expect(p.firedRules).toContain('R5');
    expect(p.now[0].id).toBe('dont_pay');
    expect(p.now.find((s) => s.id === 'bank')?.action).toEqual({ kind: 'tel', number: '16236' });
    expect(p.legalCardIds).toEqual(expect.arrayContaining(['csa-25', 'pca-8']));
  });

  it('a B1 tap alone ("wants more pictures") is enough for sextortion mode', () => {
    const p = threatPlan({ triage: null, ext: { kinds: ['more'] } }, legal);
    expect(ids(p.now)).toContain('dont_pay');
    expect(ids(p.now)).not.toContain('bank');
  });

  it('under 18: Take It Down, 1098 and 109 only; no StopNCII, no legal list', () => {
    const p = threatPlan({ triage: s2, ext: { paid: true }, under18: true }, legal);
    expect(ids(p.now)).toEqual(['take_it_down', 'child_line', 'women_children']);
    expect(p.now.map((s) => s.action)).toContainEqual({ kind: 'tel', number: '1098' });
    expect(p.support).toEqual([]);
  });

  it('no original picture: no StopNCII step', () => {
    const p = threatPlan({ triage: { ...s2, hasOriginal: 'no' }, ext: {} }, legal);
    expect(ids([...p.now, ...p.later])).not.toContain('stopncii');
  });

  it('PCSW and legal aid come from the directory', () => {
    const p = threatPlan({ triage: s2, ext: {} }, legal);
    expect(p.support.map((s) => s.action)).toEqual([
      { kind: 'tel', number: '01320000888' },
      { kind: 'tel', number: '16699' },
    ]);
  });

  it('fails closed: no legal api, or an api that throws, gives the fallback', () => {
    expect(threatPlan({ triage: s2, ext: {} }, undefined).fallback).toBe(true);
    const broken: LegalApi = { route: () => { throw new Error('x'); }, service: () => undefined };
    expect(threatPlan({ triage: s2, ext: {} }, broken)).toMatchObject({ fallback: true, now: [] });
  });

  it('never guesses a number: a missing directory entry drops the step', () => {
    const p = threatPlan({ triage: s4, ext: { paid: true } }, { ...legal!, service: () => undefined });
    expect(ids(p.now)).not.toContain('bank');
    expect(p.support).toEqual([]);
  });
});

describe('telLabel', () => {
  it('keeps the leading 0 of the PCSW number in both scripts', () => {
    expect(telLabel('01320000888', 'en')).toBe('01320000888');
    expect(telLabel('01320000888', 'bn')).toBe('০১৩২০০০০৮৮৮');
    expect(telLabel('16236', 'bn')).toBe('১৬২৩৬');
  });

  it('identity exposure (R17): "support first, no police" comes first, before the threat path', () => {
    const p = threatPlan({ triage: { ...s2, situations: [] }, ext: { kinds: ['identity'], closeBy: 'no' } }, legal);
    expect(p.firedRules).toContain('R17');
    expect(p.now[0]).toMatchObject({ id: 'support_first', action: { kind: 'route', to: '/app/services' } });
    expect(ids(p.now)).toContain('keep_chat');
  });

  it('without the identity answer, R17 does not fire and support_first is absent', () => {
    const p = threatPlan({ triage: s2, ext: { closeBy: 'no' } }, legal);
    expect(p.firedRules).not.toContain('R17');
    expect(ids(p.now)).not.toContain('support_first');
  });
});
