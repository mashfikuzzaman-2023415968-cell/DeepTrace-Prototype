// Overview: the case in numbers, every number with its denominator ("4 of 5"), and what needs attention next.
// Bounded to the sources DeepTrace checked; there is no "internet coverage" percentage anywhere.
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { Card, date, num, SimulatedBadge, time } from '@/core/ui';
import type { Overview as Data } from '../lib/api';

/** One metric tile: a big number and what it counts. */
function Metric({ value, label, testId }: { value: string; label: string; testId?: string }) {
  return (
    <Card className="flex flex-col gap-1 p-4" data-testid={testId}>
      <span className="font-display text-2xl text-ink">{value}</span>
      <span className="text-sm text-muted">{label}</span>
    </Card>
  );
}

/** The overview tab. */
export function Overview({ data }: { data: Data }) {
  const { t } = useTranslation('exposure');
  const lang = useUi((s) => s.lang);
  const a = data.analytics;
  const n = (x: number) => num(x, lang);
  const of = (x: number, d: number) => t('ofCount', { n: n(x), d: n(d) });
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Metric testId="metric-accepted" value={n(a.occurrences.accepted)} label={t('overview.accepted')} />
        <Metric testId="metric-pending" value={n(a.occurrences.pending_review)} label={t('overview.pending')} />
        <Metric value={of(a.still_accessible_share.numerator, a.still_accessible_share.denominator)} label={t('overview.stillUp')} />
        <Metric value={of(a.reported.sent, a.reported.denominator)} label={t('overview.reported')} />
        <Metric value={n(a.distinct_sources.value)} label={t('overview.sources')} />
        <Metric value={n(a.recurrence_events)} label={t('overview.recurrence')} />
      </div>
      <p className="text-sm text-muted">
        {a.last_successful_scan ? t('overview.lastScan', { when: `${date(a.last_successful_scan, lang)} ${time(a.last_successful_scan, lang)}` }) : t('overview.noScan')}
      </p>
      <p className="rounded-card border border-line bg-surface p-4 text-sm text-ink">{t('overview.bounded')}</p>

      <section className="flex flex-col gap-3" aria-labelledby="exp-next">
        <h2 id="exp-next" className="font-display text-lg text-ink">{t('overview.next')}</h2>
        {data.flags.length === 0 && <p className="text-muted">{t('overview.nothing')}</p>}
        <ul className="flex flex-col gap-2">
          {data.flags.map((f) => (
            <li key={`${f.occurrence_id ?? f.label}-${f.flag}`}>
              {f.occurrence_id ? (
                <Link to={`/app/exposure/occurrence/${f.occurrence_id}`} className="flex min-h-11 items-center gap-3 rounded-card border border-line bg-surface p-3 text-ink hover:border-primary">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="break-words font-semibold">{f.label}</span>
                    <span className="text-sm text-muted">{t(`flag.${f.flag}`)}</span>
                  </span>
                  {f.simulated && <SimulatedBadge className="shrink-0" />}
                  <ChevronRight aria-hidden size={18} className="shrink-0 text-muted" />
                </Link>
              ) : (
                <span className="flex flex-col rounded-card border border-line bg-surface p-3">
                  <span className="font-semibold text-ink">{f.label}</span>
                  <span className="text-sm text-muted">{t(`flag.${f.flag}`)}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
