// Every registry write from spread goes through the registry module's own guard (`registry.api.validateEntry`), so the
// rules that keep notes about a person out of the registry hold here too. Nothing is logged about a refused entry.
import type { RegistryEntry } from '@/core/contracts';
import { getModuleApi } from '@/core/module';
import { caseStore } from '@/core/store';

/** What spread hands to the store: an entry without the ids the store assigns. */
export type RegistryDraft = Omit<RegistryEntry, 'caseId' | 'id'> & { id?: string };
type RegistryApi = { validateEntry: (e: Record<string, unknown>) => unknown[] };

/**
 * Saves the entry only when the registry guard accepts it; otherwise returns null and writes nothing. Fails closed:
 * if the guard cannot be found, nothing is saved.
 */
export async function saveRegistryEntry(entry: RegistryDraft): Promise<RegistryEntry | null> {
  const validate = getModuleApi<RegistryApi>('registry')?.validateEntry;
  if (!validate || validate(entry as Record<string, unknown>).length > 0) return null;
  return caseStore.upsertRegistry(entry);
}
