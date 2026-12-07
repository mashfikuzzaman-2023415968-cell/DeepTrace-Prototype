// Numbers and dates (spec 6.2): Intl with bn-BD (Bangla digits) or en-GB, always in Dhaka time.
// Inside `tel:` and `href` keep ASCII digits: do not pass phone numbers through these.
import type { Lang } from '../contracts';

const LOCALE: Record<Lang, string> = { bn: 'bn-BD', en: 'en-GB' };
const TZ = 'Asia/Dhaka';

/** A number in the language's digits, e.g. num(240, 'bn') is "২৪০". */
export function num(n: number, lang: Lang, opts?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(LOCALE[lang], opts).format(n);
}

/** A date (default: "7 Dec 2026" style) in Dhaka time, in the language's digits and month names. */
export function date(d: Date | string | number, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { timeZone: TZ, ...opts }).format(new Date(d));
}

/** A clock time such as 12:41 in Dhaka time (for the "Sealed · 12:41" chip). */
export function time(d: Date | string | number, lang: Lang): string {
  return date(d, lang, { hour: '2-digit', minute: '2-digit', hour12: false });
}
