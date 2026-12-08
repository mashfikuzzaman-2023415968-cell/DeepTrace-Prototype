// T-STALE (spec 9.1, NFR-9) and the checks that keep the legal data honest (FR-11.1).
import { describe, expect, it } from 'vitest';
import { CARDS, isStale, legalCardTitle, RULES, SERVICES } from './data';

const DAY = 86_400_000;

describe('T-STALE', () => {
  const now = new Date('2026-12-08T12:00:00Z');
  const ago = (days: number) => new Date(now.getTime() - days * DAY).toISOString().slice(0, 10);

  it('a card verified 91 days ago needs re-checking; 89 days ago does not', () => {
    expect(isStale(ago(91), now)).toBe(true);
    expect(isStale(ago(89), now)).toBe(false);
  });
});

describe('legal data', () => {
  it('rules.yaml has R1 to R16 in order, a version and the pending sign-off', () => {
    expect(RULES.rules.map((r) => r.id)).toEqual(Array.from({ length: 16 }, (_, i) => `R${i + 1}`));
    expect(RULES.version).toBeTruthy();
    expect(RULES.signed_off_by).toBe('pending counsel review');
    for (const r of RULES.rules) expect(r.if && r.then.bn && r.then.en && r.why.bn && r.why.en && r.ref).toBeTruthy();
  });

  it('has exactly the ten cards, each complete in both languages, and every rule card exists', () => {
    expect(CARDS.map((c) => c.id)).toEqual(
      ['csa-2', 'csa-25', 'csa-30-46', 'csa-40', 'pca-4', 'pca-8', 'evidence-65b', 'no-mediation', 'child', 'pdpo']);
    for (const c of CARDS) {
      for (const f of [c.title, c.means, c.todo]) expect(f.bn && f.en).toBeTruthy();
      expect(c.citation).toMatch(/\[\d+\]/); // every card keeps its proposal reference
      expect(Number.isNaN(Date.parse(c.last_verified))).toBe(false);
    }
    const ids = new Set(CARDS.map((c) => c.id));
    for (const r of RULES.rules) for (const id of r.cards) expect(ids.has(id), `${r.id} -> ${id}`).toBe(true);
    expect(legalCardTitle('csa-40', 'en')).toMatch(/police station/);
  });

  it('every phone number is one the proposal gives; services without one are listed by name only', () => {
    const PROPOSAL_NUMBERS = ['999', '109', '1098', '01320000888', '16699', '16236'];
    for (const s of SERVICES) {
      if (s.number) expect(PROPOSAL_NUMBERS).toContain(s.number);
      expect(s.owner && s.hours.bn && s.cost.en && s.last_verified).toBeTruthy();
      expect(typeof s.phone_verified).toBe('boolean');
    }
    for (const id of ['take-it-down', 'university-committee', 'amader-kotha']) {
      expect(SERVICES.find((s) => s.id === id)?.number).toBeUndefined();
    }
  });
});
