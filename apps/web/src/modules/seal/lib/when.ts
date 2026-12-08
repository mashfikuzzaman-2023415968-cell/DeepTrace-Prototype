// One format for a moment with its clock time ("8 Dec 2026, 03:52"), used by the seal screen, the detail page and the
// custody timeline. It calls core `date`, so Bangla screens get Bangla digits and every time is in Dhaka time.
import type { Lang } from '@/core/contracts';
import { date } from '@/core/ui';

const WITH_TIME = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false } as const;

/** A date with its time, in the language's digits. */
export function when(d: string, lang: Lang): string {
  return date(d, lang, WITH_TIME);
}
