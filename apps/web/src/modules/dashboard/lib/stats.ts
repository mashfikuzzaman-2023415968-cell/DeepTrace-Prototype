// The institution dashboard's data (FR-10.2): anonymised counts from GET /api/stats/anonymised. The server already
// leaves out every group under 10; this file only sums what it was given, so a hidden group can never reappear.
import { api } from '@/core/api';
import type { Situation } from '@/core/contracts';

/** The outcomes the server counts (apps/api/app/core/contracts.py `Outcome`). */
export const OUTCOMES = ['removed', 'complaint_registered', 'referred', 'closed_by_survivor', 'no_response'] as const;
export type Outcome = (typeof OUTCOMES)[number];
/** One visible group; `n` is always at least 10. */
export interface StatsRow { caseType: Situation; outcome: Outcome; n: number }

/** The visible groups, or null when the server cannot be reached. */
export async function fetchStats(): Promise<StatsRow[] | null> {
  const r = await api.get<StatsRow[]>('/stats/anonymised');
  return r.ok ? r.data : null;
}

/** Totals of the visible groups by one dimension, largest first (ties keep the server's order). */
export function totalsBy(rows: StatsRow[], by: 'caseType' | 'outcome'): { key: string; n: number }[] {
  const sums = new Map<string, number>();
  for (const r of rows) sums.set(r[by], (sums.get(r[by]) ?? 0) + r.n);
  return [...sums].map(([key, n]) => ({ key, n })).sort((a, b) => b.n - a.n);
}
