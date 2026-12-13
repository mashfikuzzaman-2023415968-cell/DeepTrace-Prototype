// Timeline: three different times are never mixed up. "Published (per the source)" is what the platform says;
// "First observed by DeepTrace" is when DeepTrace first saw it; "Last checked" is the latest status check. Below, every
// recorded event of the case, newest first.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { Card, date, SimulatedBadge, Skeleton, time } from '@/core/ui';
import type { Client, Timeline } from '../lib/api';

/** The timeline tab. */
export function ExposureTimeline({ c, version }: { c: Client; version: number }) {
  const { t } = useTranslation('exposure');
  const lang = useUi((s) => s.lang);
  const [data, setData] = useState<Timeline | null>(null);
  useEffect(() => { c.timeline().then((r) => r.ok && setData(r.data)); }, [c, version]);
  if (!data) return <Skeleton className="h-64 w-full" />;
  const when = (d: string | null) => (d ? `${date(d, lang)} ${time(d, lang)}` : t('timeline.unknown'));
  const occs = Object.entries(data.occurrences).sort(([, a], [, b]) => a.first_observed_at.localeCompare(b.first_observed_at));
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3" aria-labelledby="exp-occ">
        <h2 id="exp-occ" className="font-display text-lg text-ink">{t('timeline.occurrences')}</h2>
        <ul className="flex flex-col gap-3">
          {occs.map(([id, o]) => (
            <li key={id}>
              <Card className="flex flex-col gap-2 p-4">
                <span className="flex flex-wrap items-center gap-2">
                  <Link to={`/app/exposure/occurrence/${id}`} className="break-words font-semibold text-primary underline">{o.label}</Link>
                  {o.simulated && <SimulatedBadge />}
                </span>
                <span className="text-sm text-muted">{o.source_name}</span>
                <dl className="grid grid-cols-[minmax(0,1fr)] gap-1 text-sm sm:grid-cols-3">
                  <div><dt className="text-muted">{t('time.published')}</dt><dd className="text-ink">{when(o.source_reported_published_at)}</dd></div>
                  <div><dt className="text-muted">{t('time.observed')}</dt><dd className="text-ink">{when(o.first_observed_at)}</dd></div>
                  <div><dt className="text-muted">{t('time.checked')}</dt><dd className="text-ink">{when(o.last_checked_at)}</dd></div>
                </dl>
              </Card>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="exp-events">
        <h2 id="exp-events" className="font-display text-lg text-ink">{t('timeline.events')}</h2>
        <ol className="flex flex-col gap-2 border-l-2 border-line pl-4" data-testid="exp-events">
          {data.events.map((e) => (
            <li key={e.id} className="flex flex-col">
              <span className="text-sm text-muted">{when(e.event_timestamp)}</span>
              <span className="text-ink">
                {t(`event.${e.event_type}`, { defaultValue: e.event_type })}
                {e.occurrence_id && data.occurrences[e.occurrence_id] ? ` · ${data.occurrences[e.occurrence_id].label}` : ''}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
