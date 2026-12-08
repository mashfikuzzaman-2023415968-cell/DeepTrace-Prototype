// While monitoring is on: until when, which sources, Pause or Resume, Stop. The page asks before stopping and says
// that stopping never deletes sealed evidence (FR-15.2).
import { PauseCircle, Radar } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { MonitoringSettings } from '@/core/contracts';
import { Button, Card, date, SimulatedBadge, StatusBadge } from '@/core/ui';
import { useUi } from '@/core/state/ui';

/** Props: the saved settings, pause or resume, and the request to stop (the page confirms it). */
export function ActiveWatch({ settings, onPause, onStop }: {
  settings: MonitoringSettings; onPause: (paused: boolean) => void; onStop: () => void;
}) {
  const { t } = useTranslation('monitor');
  const lang = useUi((s) => s.lang);
  const Icon = settings.paused ? PauseCircle : Radar;
  return (
    <Card data-watch={settings.paused ? 'paused' : 'on'} className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <Icon aria-hidden size={24} className="mt-0.5 shrink-0 text-primary" />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-display text-xl font-semibold text-ink">
            {settings.paused ? t('active.paused') : t('active.until', { date: settings.until ? date(settings.until, lang) : '' })}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {settings.sources.map((s) => <StatusBadge key={s} tone="info">{t(`src.${s}`)}</StatusBadge>)}
            <SimulatedBadge />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="secondary" className="sm:flex-1" onClick={() => onPause(!settings.paused)}>
          {settings.paused ? t('resume') : t('pause')}
        </Button>
        <Button variant="danger" className="sm:flex-1" onClick={onStop}>{t('stop')}</Button>
      </div>
    </Card>
  );
}
