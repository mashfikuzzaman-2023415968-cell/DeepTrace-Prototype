// `/app/exposure/occurrence/:id`: one place a copy was seen. How it matched, three times kept apart, every status
// check (a 404 is "unavailable", never "removed" unless the platform confirms), review, re-check and report status.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { Button, Card, date, EmptyState, PageHeader, SimulatedBadge, Skeleton, StatusBadge, time, type BadgeTone } from '@/core/ui';
import { MatchLine } from '../components/Discover';
import { type Availability, client, type ExposureLink, loadLink, type OccurrenceDetail, type ReportStatus } from '../lib/api';
import { mirror } from '../lib/mirror';

const AVAIL_TONE: Partial<Record<Availability, BadgeTone>> = {
  ACCESSIBLE: 'warn', REAPPEARED: 'warn', REMOVAL_CONFIRMED: 'success', NOT_FOUND: 'neutral', LOGIN_REQUIRED: 'info',
};
const NEXT: Record<ReportStatus, Exclude<ReportStatus, 'none'> | null> = { none: 'prepared', prepared: 'sent', sent: 'response_received', response_received: null };

/** The occurrence detail screen. */
export default function OccurrencePage() {
  const { t } = useTranslation('exposure');
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const lang = useUi((s) => s.lang);
  const toast = useUi((s) => s.toast);
  const [link, setLink] = useState<ExposureLink | null | undefined>(undefined);
  const [o, setO] = useState<OccurrenceDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const c = useMemo(() => (link ? client(link) : null), [link]);

  useEffect(() => { loadLink().then((l) => setLink(l ?? null)).catch(() => navigate('/app/home', { replace: true })); }, [navigate]);
  const load = useCallback(() => c?.occurrence(id).then((r) => setO(r.ok ? r.data : null)), [c, id]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn: () => Promise<{ ok: boolean }>, ok?: string) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok) return toast(t('err.generic'), 'error');
    if (ok) toast(ok, 'success');
    await load();
  };
  const when = (d: string | null) => (d ? `${date(d, lang)} ${time(d, lang)}` : t('timeline.unknown'));
  const header = <PageHeader title={o?.title ?? t('occ.title')} subtitle={o?.source_name} onBack={() => navigate('/app/exposure?tab=map')} />;
  const wrap = (body: React.ReactNode) => <main className="mx-auto flex max-w-app flex-col gap-5 px-4 pb-16 pt-2">{header}{body}</main>;

  if (link === null) return wrap(<EmptyState title={t('occ.noCase')} action={<Button onClick={() => navigate('/app/exposure')}>{t('occ.toCase')}</Button>} />);
  if (!o || !c) return wrap(<Skeleton className="h-64 w-full" />);
  const next = NEXT[o.report_status];
  const pending = o.review_status !== 'ACCEPTED' && o.review_status !== 'REJECTED';

  return wrap(
    <>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone={AVAIL_TONE[o.availability_status] ?? 'neutral'}>{t(`avail.${o.availability_status}`)}</StatusBadge>
        <StatusBadge tone="neutral">{t(`reviewStatus.${o.review_status}`)}</StatusBadge>
        {o.simulated && <SimulatedBadge />}
        {o.earliest_observed && <StatusBadge tone="info">{o.earliest_tie ? t('map.earliestTie') : t('map.earliest')}</StatusBadge>}
      </div>
      {o.earliest_observed && <p className="text-sm text-muted">{t('map.earliestRule')}</p>}

      <Card className="flex flex-col gap-2 p-5">
        <h2 className="font-display text-lg text-ink">{t('occ.where')}</h2>
        <span className="break-all text-ink" data-testid="occ-url">{o.canonical_url}</span>
        <span className="text-sm text-muted">{t('occ.source', { name: o.source.name, label: t(`label.${o.source.label}`, { defaultValue: o.source.label }) })}</span>
        {o.forwarded_from_url && <span className="break-all text-sm text-muted">{t('occ.forwarded', { url: o.forwarded_from_url })}</span>}
      </Card>

      <Card className="flex flex-col gap-2 p-5">
        <h2 className="font-display text-lg text-ink">{t('occ.how')}</h2>
        <span className="text-ink"><MatchLine o={o} /></span>
        <span className="text-sm text-muted">{t('occ.indicator')}</span>
      </Card>

      <Card className="flex flex-col gap-2 p-5">
        <h2 className="font-display text-lg text-ink">{t('occ.times')}</h2>
        <dl className="grid grid-cols-[minmax(0,1fr)] gap-2 text-sm">
          <div><dt className="text-muted">{t('time.published')}</dt><dd className="text-ink">{when(o.source_reported_published_at)}</dd></div>
          <div><dt className="text-muted">{t('time.observed')}</dt><dd className="text-ink">{when(o.first_observed_at)}</dd></div>
          <div><dt className="text-muted">{t('time.checked')}</dt><dd className="text-ink">{when(o.last_checked_at)}</dd></div>
        </dl>
      </Card>

      {pending && (
        <Card className="flex flex-col gap-3 p-5">
          <h2 className="font-display text-lg text-ink">{t('review.title')}</h2>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => act(async () => { const r = await c.review(o.id, 'accept'); if (r.ok) await mirror(r.data).catch(() => undefined); return r; }, t('review.added'))}>{t('review.accept')}</Button>
            <Button variant="secondary" disabled={busy} onClick={() => act(() => c.review(o.id, 'reject'))}>{t('review.reject')}</Button>
          </div>
        </Card>
      )}

      <Card className="flex flex-col gap-3 p-5">
        <h2 className="font-display text-lg text-ink">{t('occ.status')}</h2>
        <ol className="flex flex-col gap-2 border-l-2 border-line pl-4" data-testid="status-history">
          {o.status_history.map((h) => (
            <li key={h.checked_at} className="flex flex-col">
              <span className="text-sm text-muted">{when(h.checked_at)}</span>
              <span className="text-ink">{t(`avail.${h.availability_status}`)}{h.http_status ? ` · ${t('occ.http', { code: h.http_status })}` : ''}</span>
            </li>
          ))}
        </ol>
        <Button variant="secondary" disabled={busy} onClick={() => act(() => c.check(o.id), t('occ.checked'))} data-testid="recheck">{t('occ.recheck')}</Button>
      </Card>

      {o.review_status === 'ACCEPTED' && (
        <Card className="flex flex-col gap-3 p-5">
          <h2 className="font-display text-lg text-ink">{t('occ.report')}</h2>
          <p className="text-ink" data-testid="report-status">{t(`report.${o.report_status}`)}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => navigate('/app/reports')}>{t('occ.prepare')}</Button>
            {next && <Button variant="secondary" disabled={busy} onClick={() => act(() => c.report(o.id, next))}>{t(`reportNext.${next}`)}</Button>}
          </div>
        </Card>
      )}
    </>,
  );
}
