import type { Lang } from '@/core/contracts';
import { num } from '@/core/ui';

/** A phone number in the reader's script, every digit kept (01320000888 must not lose its 0). tel: hrefs stay ASCII. */
export const telLabel = (n: string, lang: Lang) => num(Number(n), lang, { useGrouping: false, minimumIntegerDigits: n.length });
