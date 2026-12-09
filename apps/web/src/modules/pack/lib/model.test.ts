// T-PACK (spec 9.1): the pack model carries no blob and no image data, holds only the chosen items, and the
// registry and signals appear only where the person marked them for the pack.
import { beforeEach, describe, expect, it } from 'vitest';
import type { RegistryEntry } from '@/core/contracts';
import { caseStore, session } from '@/core/store';
import { buildPackModel } from './model';

const entry = (username: string, includeIn: RegistryEntry['includeIn']) => ({ username, platform: 'facebook' as const,
  observedAt: '2026-12-05T19:40:00.000Z', incident: 'manipulated_image' as const, label: 'observed' as const, evidenceIds: [], includeIn });

describe('T-PACK', () => {
  beforeEach(async () => {
    await caseStore.wipeAll();
    await session.setPin('2468');
    await caseStore.createCase('bn');
  });

  it('only chosen items; registry by variant; signals only when marked; no pixels anywhere', async () => {
    const signals = { state: 'indicators_found' as const, band: 'low' as const, reasons: [{ key: 'exif_stripped' as const }], ranAt: '2026-12-06T10:00:00.000Z' };
    const picture = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])], { type: 'image/jpeg' });
    const a = await caseStore.addEvidence({ kind: 'image', source: 'survivor', nsfw: 'safe', sha256: 'a'.repeat(64), phash: '0f0f0f0f0f0f0f0f',
      mime: 'image/jpeg', context: { platform: 'facebook', url: 'https://facebook.com/fake.page.demo/posts/101', note: 'private note' },
      signals: { ...signals, includeInPack: true } }, picture);
    const b = await caseStore.addEvidence({ kind: 'image', source: 'survivor', nsfw: 'safe', sha256: 'b'.repeat(64), context: {},
      signals: { ...signals, includeInPack: false } }, picture);
    await caseStore.addEvidence({ kind: 'link', source: 'survivor', nsfw: 'not_run', context: { url: 'https://example.org/not-chosen' } });
    const forPcsw = await caseStore.upsertRegistry(entry('@for_pcsw', ['pcsw']));
    const forLawyer = await caseStore.upsertRegistry(entry('@for_lawyer', ['lawyer']));

    const m = await buildPackModel({ variant: 'pcsw', evidenceIds: [a.id, b.id, a.id], registryIds: [forPcsw.id, forLawyer.id],
      includeSignals: true, includeStory: false });

    expect(m.evidence.map((e) => e.sha256)).toEqual(['a'.repeat(64), 'b'.repeat(64)]); // chosen, once each, in seal order
    expect(m.registry.map((r) => r.who)).toEqual(['@for_pcsw']);
    expect(m.signals.map((s) => s.n)).toEqual([1]); // b's signal was not marked for the pack
    const json = JSON.stringify(m);
    expect(json).not.toMatch(/blob|data:image|private note|not-chosen/i);
  });

  it('no signals unless asked, and the story only when the person opts in', async () => {
    const m = await buildPackModel({ variant: 'lawyer', evidenceIds: [], registryIds: [], includeSignals: false, includeStory: true });
    expect(m).toMatchObject({ variant: 'lawyer', signals: [], evidence: [] });
    expect(m.story).toBeUndefined(); // there is no free text in this case
  });
});
