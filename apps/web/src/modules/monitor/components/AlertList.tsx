// Potential matches: pending ones first, each opening the review screen; decided ones below under "Reviewed".
// Every alert is simulated and says so. A band, never "identical" (FR-5.1).
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { MonitoringAlert } from '@/core/contracts';
import { Card, date, EmptyState, SimulatedBadge, StatusBadge, time } from '@/core/ui';
import { useUi } from '@/core/state/ui';

/** The similarity band chip: "likely" in the info tone, "possibly" in the neutral tone. */
export function BandChip({ band }: { band: MonitoringAlert['similarity'] }) {
  const { t } = useTranslation('monitor');
  return <StatusBadge tone={band === 'likely_same' ? 'info' : 'neutral'}>{t(`band.${band}`)}</StatusBadge>;
}

/** Props: every alert of the case. */
export function AlertList({ alerts }: { alerts: MonitoringAlert[] }) {
  const { t } = useTranslation('monitor');
  const lang = useUi((s) => s.lang);
  const open = alerts.filter((a) => a.status === 'pending_review');
  const done = alerts.filter((a) => a.status !== 'pending_review');
  const when = (a: MonitoringAlert) => `${date(a.foundAt, lang)} · ${time(a.foundAt, lang)}`;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="alerts-title">
      <h2 id="alerts-title" className="font-display text-2xl font-semibold text-ink">{t('alerts.title')}</h2>
      {open.length === 0 && <EmptyState title={t('alerts.none')} body={t('alerts.noneBody')} />}
      {open.map((a) => (
        <Link key={a.id} to={`/app/monitor/review/${encodeURIComponent(a.id)}`} data-alert={a.id} className="block rounded-card">
          <Card interactive className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2"><BandChip band={a.similarity} /><SimulatedBadge /></div>
              <p className="truncate font-ui text-base font-semibold text-ink">{a.channel ?? a.url}</p>
              <p className="text-sm text-muted">{when(a)}</p>
            </div>
            <span className="sr-only">{t('alerts.open')}</span>
            <ChevronRight aria-hidden className="shrink-0 text-muted" />
          </Card>
        </Link>
      ))}
      {done.length > 0 && (
        <>
          <h3 className="pt-2 font-ui text-base font-semibold text-muted">{t('alerts.reviewed')}</h3>
          <ul className="flex flex-col gap-2">
            {done.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-2 rounded-card border border-line bg-surface px-4 py-3">
                <span className="min-w-0 flex-1 truncate text-base text-ink">{a.channel ?? a.url}</span>
                <StatusBadge tone={a.status === 'approved' ? 'success' : 'neutral'}>{t(`status.${a.status}`)}</StatusBadge>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
