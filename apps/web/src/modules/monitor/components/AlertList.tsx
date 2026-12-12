// Potential matches on one calm Timeline: pending ones first, each opening the review screen; decided ones after,
// marked "Reviewed".
// Every alert is simulated and says so. A band, never "identical" (FR-5.1).
import { Check, ChevronRight, Eye, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { MonitoringAlert } from '@/core/contracts';
import { EmptyState, SimulatedBadge, StatusBadge, Timeline } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { foundWhen } from '../lib/format';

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
  return (
    <section className="flex flex-col gap-3" aria-labelledby="alerts-title">
      <h2 id="alerts-title" className="font-display text-2xl font-semibold text-ink">{t('alerts.title')}</h2>
      {open.length === 0 && <EmptyState title={t('alerts.none')} body={t('alerts.noneBody')} />}
      {/* One calm timeline, newest first: what waits for your review, then what you reviewed. Nothing flashes. */}
      {alerts.length > 0 && (
        <Timeline
          label={t('alerts.title')}
          items={[
            ...open.map((a) => ({
              id: a.id,
              state: 'current' as const,
              icon: <Eye aria-hidden size={16} />,
              title: (
                <Link to={`/app/monitor/review/${encodeURIComponent(a.id)}`} data-alert={a.id} className="group flex min-h-11 items-center gap-2 rounded-input text-primary underline-offset-4 hover:underline">
                  <span className="min-w-0 flex-1 break-all">{a.channel ?? a.url}</span>
                  <span className="sr-only">{t('alerts.open')}</span>
                  <ChevronRight aria-hidden className="shrink-0 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ),
              time: foundWhen(a, lang),
              body: <div className="flex flex-wrap items-center gap-2"><BandChip band={a.similarity} /><SimulatedBadge /></div>,
            })),
            ...done.map((a) => ({
              id: a.id,
              state: (a.status === 'approved' ? 'done' : 'note') as 'done' | 'note',
              icon: a.status === 'approved' ? <Check aria-hidden size={16} /> : <Minus aria-hidden size={16} />,
              title: <span className="break-all">{a.channel ?? a.url}</span>,
              time: `${t('alerts.reviewed')} · ${foundWhen(a, lang)}`,
              body: <StatusBadge tone={a.status === 'approved' ? 'success' : 'neutral'}>{t(`status.${a.status}`)}</StatusBadge>,
            })),
          ]}
        />
      )}
    </section>
  );
}
