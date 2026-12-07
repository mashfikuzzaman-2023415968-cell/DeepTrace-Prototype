// Typed in-memory event bus (spec 4.3). Nothing is persisted; listeners die with the page.
import type { ScenarioId } from './contracts';

/** Every event and its payload. Add events only by contract patch. */
export type Events = {
  'case:created': { caseId: string }; 'triage:updated': { caseId: string };
  'evidence:sealed': { evidenceId: string }; 'evidence:updated': { evidenceId: string };
  'registry:changed': { id: string }; 'plan:updated': Record<string, never>; 'ladder:updated': Record<string, never>;
  'monitoring:changed': { enabled: boolean }; 'alert:approved': { alertId: string; evidenceId: string };
  'store:wiped': Record<string, never>; 'session:locked': Record<string, never>; 'demo:loaded': { scenario: ScenarioId };
};

const listeners = new Map<keyof Events, Set<(p: never) => void>>();

/** The app-wide bus. `on` returns an unsubscribe function (use it in a useEffect cleanup). */
export const bus = {
  on<K extends keyof Events>(k: K, f: (p: Events[K]) => void): () => void {
    if (!listeners.has(k)) listeners.set(k, new Set());
    listeners.get(k)!.add(f as (p: never) => void);
    return () => { listeners.get(k)!.delete(f as (p: never) => void); };
  },
  emit<K extends keyof Events>(k: K, p: Events[K]): void {
    listeners.get(k)?.forEach((f) => (f as (p: Events[K]) => void)(p));
  },
};
