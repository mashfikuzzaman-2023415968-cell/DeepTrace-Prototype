// Monitoring, honestly: this prototype has no background scheduler. Monitoring records the person's consent, the
// sources and an end date; a check runs only when the person presses "Run the check now". No push notifications.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUi } from '@/core/state/ui';
import { Button, Card, ChoiceChips, date, Skeleton, StatusBadge, time, Toggle } from '@/core/ui';
import { type Client, type Coverage, errorCode, type Monitoring as Data } from '../lib/api';

/** Props: the case client, a change callback, and what to do with a started check (follow it on Discover). */
export interface MonitoringProps { c: Client; onChange: () => void; onScan: (scanId: string) => void }

/** The monitoring tab. */
export function Monitoring({ c, onChange, onScan }: MonitoringProps) {
  const { t } = useTranslation('exposure');
  const lang = useUi((s) => s.lang);
  const toast = useUi((s) => s.toast);
  const [m, setM] = useState<Data | null>(null);
  const [sources, setSources] = useState<Coverage[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [days, setDays] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);

  useEffect(() => {
    c.monitoring().then((r) => r.ok && setM(r.data));
    c.coverage().then((r) => r.ok && setSources(r.data.filter((s) => s.scannable)));
  }, [c]);

  const done = (r: { ok: boolean; data?: unknown }) => {
    if (r.ok) { setM(r.data as Data); onChange(); } else toast(t('err.generic'), 'error');
  };
  const runNow = async () => {
    const r = await c.runNow();
    if (r.ok) onScan(r.data.id);
    else toast(t(`err.${errorCode(r)}`, { defaultValue: t('err.generic') }), 'error');
  };
  const when = (d?: string | null) => (d ? `${date(d, lang)} ${time(d, lang)}` : t('timeline.unknown'));

  if (!m) return <Skeleton className="h-48 w-full" />;
  return (
    <div className="flex flex-col gap-5">
      <p role="note" className="rounded-card border border-line bg-surface p-4 text-ink" data-testid="monitor-honesty">{t('monitor.honest')}</p>
      <Card className="flex flex-col gap-3 p-5">
        <span className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-lg text-ink">{t('monitor.title')}</h2>
          <StatusBadge tone={m.state === 'active' ? 'success' : 'neutral'}>{t(`monitor.state.${m.state}`)}</StatusBadge>
        </span>
        {m.state === 'off' ? (
          <>
            <ChoiceChips<string> multiple label={t('monitor.sources')} value={chosen} onChange={setChosen}
              options={sources.map((s) => ({ value: s.id, label: s.name }))} />
            <ChoiceChips<string> label={t('monitor.days')} value={days} onChange={setDays}
              options={['7', '30', '90'].map((d) => ({ value: d, label: t('monitor.forDays', { n: d }) }))} />
            <Toggle checked={consent} onCheckedChange={setConsent} label={t('monitor.consent')} description={t('monitor.consentHint')} />
            <Button disabled={!consent || !days || chosen.length === 0} onClick={() => c.enableMonitoring(chosen, Number(days)).then(done)}>{t('monitor.enable')}</Button>
          </>
        ) : (
          <>
            <dl className="grid grid-cols-[minmax(0,1fr)] gap-1 text-sm">
              <div><dt className="inline text-muted">{t('monitor.until')} </dt><dd className="inline text-ink">{when(m.end_at)}</dd></div>
              <div><dt className="inline text-muted">{t('monitor.lastRun')} </dt><dd className="inline text-ink">{when(m.last_run_at)}</dd></div>
              <div><dt className="inline text-muted">{t('monitor.due')} </dt><dd className="inline text-ink">{m.check_due ? t('monitor.dueNow') : when(m.due_at)}</dd></div>
            </dl>
            <div className="flex flex-wrap gap-2">
              {m.state === 'active' && <Button onClick={runNow} data-testid="run-now">{t('monitor.runNow')}</Button>}
              {m.state === 'active' && <Button variant="secondary" onClick={() => c.setMonitoring('pause').then(done)}>{t('monitor.pause')}</Button>}
              {m.state === 'paused' && <Button onClick={() => c.setMonitoring('resume').then(done)}>{t('monitor.resume')}</Button>}
              <Button variant="danger" onClick={() => c.setMonitoring('stop').then(done)}>{t('monitor.stop')}</Button>
            </div>
            <p className="text-sm text-muted">{t('monitor.stopHint')}</p>
          </>
        )}
      </Card>
    </div>
  );
}
