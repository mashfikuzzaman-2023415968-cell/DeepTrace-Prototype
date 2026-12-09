// A moment with its clock time ("2 Nov 2026, 18:20"), through core `date`: Bangla digits on Bangla screens, Dhaka time.
import type { Lang } from '@/core/contracts';
import { date } from '@/core/ui';

const WITH_TIME = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false } as const;

/** A date with its time, in the language's digits. */
export function when(d: string, lang: Lang): string {
  return date(d, lang, WITH_TIME);
}
