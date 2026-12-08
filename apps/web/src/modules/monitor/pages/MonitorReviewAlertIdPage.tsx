// /app/monitor/review/:alertId (FR-15.4, rule R16): one potential match, shown as a band and never as proof.
// "Add to my case" is the only path that writes anything. Fails closed: without opt-in, or for an unknown or
// already decided alert, it goes back to /app/monitor.
import { CheckCircle2, Link2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { MonitoringAlert } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { BottomActionBar, Button, Card, date, PageHeader, SimulatedBadge, Skeleton, time } from '@/core/ui';
import { BandChip } from '../components/AlertList';
import { approve, dismiss } from '../lib/monitor';

const DO = ['do1', 'do2', 'do3', 'do4'] as const;

/** `/app/monitor/review/:alertId`. */
export default function MonitorReviewAlertIdPage() {
  const { t } = useTranslation(['monitor', 'core']);
  const { alertId = '' } = useParams();
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [alert, setAlert] = useState<MonitoringAlert | null>(null);
  const [done, setDone] = useState<'approved' | 'dismissed' | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const [s, list] = await Promise.all([caseStore.getMonitoring(), caseStore.listAlerts()]);
      const a = list.find((x) => x.id === alertId);
      if (!live) return;
      if (!s.enabled || !a || a.status !== 'pending_review') navigate('/app/monitor', { replace: true });
      else setAlert(a);
    })().catch(() => live && navigate('/app/monitor', { replace: true }));
    return () => { live = false; };
  }, [alertId, navigate]);

  const decide = async (what: 'approved' | 'dismissed') => {
    if (!alert || busy) return;
    setBusy(true);
    try {
      if (what === 'approved') await approve(alert.id);
      else await dismiss(alert.id);
      setDone(what);
    } finally {
      setBusy(false);
    }
  };

  if (!alert) return <main className="mx-auto max-w-app px-4 pt-6"><Skeleton className="h-64" /></main>;

  if (done) {
    const Icon = done === 'approved' ? CheckCircle2 : XCircle;
    return (
      <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-10 pt-2">
        <PageHeader title={t('review.title')} onBack={() => navigate('/app/monitor')} />
        <Card data-done={done} className="flex flex-col items-start gap-3">
          <Icon aria-hidden size={32} className="text-primary" />
          <p role="status" className="font-display text-2xl font-semibold text-ink">{t(done === 'approved' ? 'review.added' : 'review.dismissed')}</p>
          <p className="text-base text-muted">{t(done === 'approved' ? 'review.addedBody' : 'review.dismissedBody')}</p>
        </Card>
        <div className="flex flex-col gap-2 sm:flex-row">
          {done === 'approved' && <Button className="sm:flex-1" onClick={() => navigate('/app/spread')}>{t('review.toMap')}</Button>}
          {done === 'approved' && <Button variant="secondary" className="sm:flex-1" onClick={() => navigate('/app/plan')}>{t('review.toPlan')}</Button>}
          <Button variant={done === 'approved' ? 'ghost' : 'primary'} className="sm:flex-1" onClick={() => navigate('/app/monitor')}>{t('review.back')}</Button>
        </div>
      </main>
    );
  }

  const rows: [string, string][] = [
    [t('review.channel'), alert.channel ?? '—'],
    [t('review.found'), `${date(alert.foundAt, lang)} · ${time(alert.foundAt, lang)}`],
  ];
  return (
    <>
      <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-6 pt-2">
        <PageHeader title={t('review.title')} onBack={() => navigate('/app/monitor')} />
        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2"><BandChip band={alert.similarity} /><SimulatedBadge /></div>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-muted">{t('review.url')}</p>
            <p className="flex items-start gap-2 break-all font-ui text-base text-ink"><Link2 aria-hidden size={18} className="mt-1 shrink-0 text-primary" />{alert.url}</p>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1">
                <dt className="text-sm font-semibold text-muted">{k}</dt>
                <dd className="text-base text-ink">{v}</dd>
              </div>
            ))}
            <div className="flex flex-col gap-1">
              <dt className="text-sm font-semibold text-muted">{t('review.similarity')}</dt>
              <dd className="text-base text-ink">{t(`band.${alert.similarity}`)}</dd>
            </div>
          </dl>
          <p className="rounded-input bg-primary-soft p-3 text-base font-semibold text-primary">{t('review.notProof')}</p>
        </Card>
        <section className="flex flex-col gap-2">
          <p className="font-ui text-base font-semibold text-ink">{t('review.willDo')}</p>
          <ul className="flex flex-col gap-2">
            {DO.map((d) => (
              <li key={d} className="flex items-start gap-2 text-base text-ink">
                <CheckCircle2 aria-hidden size={18} className="mt-1 shrink-0 text-primary" />{t(`review.${d}`)}
              </li>
            ))}
          </ul>
          <p className="pt-2 text-sm text-muted">{t('review.never')}</p>
        </section>
        <Link to="/app/monitor" className="sr-only">{t('review.back')}</Link>
      </main>
      <BottomActionBar>
        <div className="mx-auto flex max-w-app flex-col gap-2 pb-3">
          <Button block disabled={busy} onClick={() => void decide('approved')}>{t('review.add')}</Button>
          <Button block variant="secondary" disabled={busy} onClick={() => void decide('dismissed')}>{t('review.notMine')}</Button>
        </div>
      </BottomActionBar>
    </>
  );
}
