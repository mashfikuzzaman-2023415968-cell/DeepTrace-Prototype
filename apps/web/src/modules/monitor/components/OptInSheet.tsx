// Opt-in (FR-15.1): sources, duration and notifications, in a bottom sheet. Nothing is pre-ticked except
// notifications Off, which is the default of proposal 6.7. Start stays disabled until a source and a duration are chosen.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ChoiceChips, num, Sheet, SimulatedBadge } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import type { Source, WatchChoice } from '../lib/monitor';

const DAYS = ['7', '30', '90'] as const;

/** Props: open state, and the start handler (returns false if the watch could not start: the sheet stays open). */
export function OptInSheet({ open, onOpenChange, onStart }: {
  open: boolean; onOpenChange: (o: boolean) => void; onStart: (c: WatchChoice) => Promise<boolean>;
}) {
  const { t } = useTranslation(['monitor', 'core']);
  const lang = useUi((s) => s.lang);
  const [sources, setSources] = useState<Source[]>([]);
  const [days, setDays] = useState<(typeof DAYS)[number] | null>(null);
  const [notify, setNotify] = useState<WatchChoice['notifications']>('off');
  const [busy, setBusy] = useState(false);

  const start = async () => {
    if (!days || !sources.length) return;
    setBusy(true);
    const ok = await onStart({ sources, days: Number(days) as WatchChoice['days'], notifications: notify });
    setBusy(false);
    if (ok) onOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('optin.title')}
      footer={
        <>
          <Button block disabled={!days || !sources.length || busy} onClick={() => void start()}>{t('optin.start')}</Button>
          <Button block variant="ghost" onClick={() => onOpenChange(false)}>{t('notNow', { ns: 'core' })}</Button>
        </>
      }
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="flex items-center gap-2 pb-2 font-ui text-base font-semibold text-ink">
          {t('optin.sources')} <SimulatedBadge />
        </legend>
        <ChoiceChips<Source>
          multiple
          label={t('optin.sources')}
          value={sources}
          onChange={setSources}
          options={(['link_watch', 'simulated_public_feed'] as const).map((s) => ({ value: s, label: t(`src.${s}`) }))}
        />
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="pb-2 font-ui text-base font-semibold text-ink">{t('optin.duration')}</legend>
        <ChoiceChips label={t('optin.duration')} value={days} onChange={setDays}
          options={DAYS.map((d) => ({ value: d, label: t('days', { n: num(Number(d), lang) }) }))} />
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="pb-2 font-ui text-base font-semibold text-ink">{t('optin.notify')}</legend>
        <ChoiceChips label={t('optin.notify')} value={notify} onChange={setNotify}
          options={(['off', 'in_app'] as const).map((n) => ({ value: n, label: t(`notify.${n}`) }))} />
        <p className="text-sm text-muted">{t('notify.lock')}</p>
      </fieldset>
      <p className="rounded-input bg-primary-soft p-3 text-sm text-primary">{t('optin.hashes')}</p>
    </Sheet>
  );
}
