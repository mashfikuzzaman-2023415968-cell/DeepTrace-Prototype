// What every threat screen reads: the case answers, the threat answers, the sealed threats and the registry.
import { useCallback, useEffect, useState } from 'react';
import type { EvidenceItem, RegistryEntry, TriageAnswers } from '@/core/contracts';
import { bus } from '@/core/events';
import { caseStore } from '@/core/store';
import { saveThreat, type ThreatExt } from './store';

/** The threat screens' data. `null` until the first load finishes. */
export interface ThreatData { triage: TriageAnswers | null; ext: ThreatExt; evidence: EvidenceItem[]; registry: RegistryEntry[] }

// No case or a locked vault reads as "nothing yet": the screens still work and save nothing.
const safe = <T,>(p: Promise<T>, empty: T) => p.catch(() => empty);

/** Reads everything the threat screens show. */
async function read(): Promise<ThreatData> {
  const [kase, evidence, registry] = await Promise.all([
    safe(caseStore.getActiveCase(), null),
    safe(caseStore.listEvidence(), []),
    safe(caseStore.listRegistry(), []),
  ]);
  const ext = (kase?.ext.threat ?? {}) as ThreatExt;
  return { triage: kase?.triage ?? null, ext, evidence: evidence.filter((e) => e.source === 'threat'), registry };
}

/** Loads the data, reloads it when evidence or the registry changes, and saves threat answers. */
export function useThreat() {
  const [data, setData] = useState<ThreatData | null>(null);

  useEffect(() => {
    let live = true;
    const load = () => void read().then((d) => live && setData(d));
    load();
    const offs = [bus.on('evidence:sealed', load), bus.on('registry:changed', load)];
    return () => {
      live = false;
      offs.forEach((off) => off());
    };
  }, []);

  /** Saves a change and shows it at once (the screen does not wait for the store). */
  const save = useCallback(async (patch: Partial<ThreatExt>) => {
    setData((d) => (d ? { ...d, ext: { ...d.ext, ...patch } } : d));
    await saveThreat(patch);
  }, []);

  return { data, save };
}
