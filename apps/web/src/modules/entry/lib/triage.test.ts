// Triage mapping (spec 8.1, p1-taeen).
import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT, fromTriage, toTriage } from './triage';

describe('triage mapping', () => {
  it('every question skipped gives safe defaults, never a missing field', () => {
    expect(toTriage(EMPTY_DRAFT)).toEqual({
      situations: [], wishes: [], setting: 'none', survivorGender: 'prefer_not', helper: false, notReady: false,
      wantsCounselling: false, policeRefused: false, sharedPhone: false, hasOriginal: 'unknown',
    });
  });
  it('keeps the wish order, derives helper and counselling, trims free text', () => {
    const t = toTriage({ ...EMPTY_DRAFT, situations: ['fake_image', 'helping_someone'], wishes: ['police', 'talk', 'remove'], freeText: '  hi  ' });
    expect(t.wishes).toEqual(['police', 'talk', 'remove']);
    expect(t.helper).toBe(true);
    expect(t.wantsCounselling).toBe(true);
    expect(t.freeText).toBe('hi');
  });
  it('keeps flags that intake never asks (set by seeds or the ladder)', () => {
    const prev = toTriage({ ...EMPTY_DRAFT });
    prev.policeRefused = true;
    prev.sharedPhone = true;
    expect(toTriage(EMPTY_DRAFT, prev)).toMatchObject({ policeRefused: true, sharedPhone: true });
  });
  it('round-trips through fromTriage', () => {
    const d = { ...EMPTY_DRAFT, situations: ['money_demand' as const], wishes: ['keep_proof' as const], notReady: true, freeText: 'x' };
    expect(fromTriage(toTriage(d))).toEqual(d);
  });
});
