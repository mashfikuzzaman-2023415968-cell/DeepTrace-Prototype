// Display helpers shared by the alert list and the review screen.
import type { Lang, MonitoringAlert } from '@/core/contracts';
import { date, time } from '@/core/ui';

/** When a potential match was observed, as the reader's date and Dhaka time. */
export const foundWhen = (a: MonitoringAlert, lang: Lang) => `${date(a.foundAt, lang)} · ${time(a.foundAt, lang)}`;
