// /app/monitor (FR-15.1 to 15.5, proposal 6.7): choose a mode, opt in with sources, duration and notifications,
// pause, resume or stop, see potential matches and link statuses. Off unless the survivor turns it on.
import { Bell } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { MonitoringAlert, MonitoringSettings } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { Button, Dialog, PageHeader, Skeleton } from '@/core/ui';
import { ActiveWatch } from '../components/ActiveWatch';
import { AlertList } from '../components/AlertList';
import { ControlsTable } from '../components/ControlsTable';
import { LinkWatchList } from '../components/LinkWatchList';
import { ModeCards } from '../components/ModeCards';
import { OptInSheet } from '../components/OptInSheet';
import { fetchAlerts, getMode, setPaused, setQuietMode, startWatch, stop, type Mode, type WatchChoice } from '../lib/monitor';

/** `/app/monitor`. */
export default function MonitorPage() {
  const { t } = useTranslation(['monitor', 'core']);
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);
  const [settings, setSettings] = useState<MonitoringSettings | null>(null);
  const [mode, setMode] = useState<Mode>('manual');
  const [alerts, setAlerts] = useState<MonitoringAlert[]>([]);
  const [notice, setNotice] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [leaving, setLeaving] = useState<Exclude<Mode, 'opt_in'> | null>(null); // a quiet mode waiting for "stop?"

  const reload = useCallback(async () => {
    const [s, m, a] = await Promise.all([caseStore.getMonitoring(), getMode(), caseStore.listAlerts()]);
    setSettings(s);
    setMode(m);
    setAlerts([...a].sort((x, y) => y.foundAt.localeCompare(x.foundAt)));
    return s;
  }, []);

  /** Asks for new potential matches; the notice is content-free and only shown if in-app notifications are on. */
  const poll = useCallback(async () => {
    const fresh = await fetchAlerts();
    const s = await reload();
    if (fresh > 0 && s.notifications === 'in_app') {
      setNotice(true);
      toast(t('notice'), 'info');
    }
  }, [reload, toast, t]);

  useEffect(() => {
    // Once per visit: there is no background polling and no push notification (FR-15.5).
    (async () => { await poll(); })().catch(() => {}); // locked or no case: the app shell takes the person to unlock
  }, [poll]);

  const pick = (m: Mode) => {
    if (m === mode) return;
    if (m === 'opt_in') setSheet(true);
    else if (mode === 'opt_in') setLeaving(m); // turning monitoring off: ask once, and say evidence stays
    else void setQuietMode(m).then(reload);
  };

  const onStart = async (c: WatchChoice) => {
    const ok = await startWatch(c);
    toast(ok ? t('optin.started') : t('optin.failed'), ok ? 'success' : 'error');
    if (ok) await poll();
    return ok;
  };

  const onStop = async (next: Exclude<Mode, 'opt_in'> = 'manual') => {
    const told = await stop();
    if (next === 'evidence_only') await setQuietMode(next);
    toast(told ? t('stopDone') : t('stopOffline'), 'success');
    setNotice(false);
    await reload();
  };

  return (
    <main className="mx-auto flex max-w-app flex-col gap-8 px-4 pb-10 pt-2">
      <PageHeader title={t('title')} subtitle={t('intro')} onBack={() => navigate('/app/home')} />

      {notice && (
        <p role="status" data-notice className="flex items-center gap-3 rounded-card bg-primary-soft p-4 font-semibold text-primary">
          <Bell aria-hidden size={20} className="shrink-0" />
          {t('notice')}
        </p>
      )}

      {!settings ? <Skeleton className="h-64" /> : (
        <>
          <ModeCards value={mode} onPick={pick} />
          {settings.enabled && (
            <ActiveWatch settings={settings} onPause={(p) => void setPaused(p).then(poll)} onStop={() => void onStop()} />
          )}
          <p className="-mt-4 text-base font-semibold text-ink">{t('keep')}</p>
          {settings.enabled && <AlertList alerts={alerts} />}
          {!settings.enabled && alerts.length > 0 && <AlertList alerts={alerts} />}
          {settings.sources.includes('link_watch') && <LinkWatchList />}
          <ControlsTable />
          <p className="text-sm text-muted">{t('limit')}</p>
        </>
      )}

      <OptInSheet open={sheet} onOpenChange={setSheet} onStart={onStart} />
      <Dialog
        open={leaving !== null}
        onOpenChange={(o) => !o && setLeaving(null)}
        title={t('stopConfirm')}
        description={t('keep')}
        footer={
          <>
            <Button block variant="danger" onClick={() => { const m = leaving ?? 'manual'; setLeaving(null); void onStop(m); }}>{t('stop')}</Button>
            <Button block variant="ghost" onClick={() => setLeaving(null)}>{t('cancel', { ns: 'core' })}</Button>
          </>
        }
      />
    </main>
  );
}
