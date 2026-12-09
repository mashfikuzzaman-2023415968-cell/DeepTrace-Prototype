// Link watch (FR-15.3): is each URL of the case still up? Status only, nothing downloaded; simulated in the prototype.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LinkWatchResult } from '@/core/contracts';
import { Button, SimulatedBadge, StatusBadge, time, type BadgeTone } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { checkLinks } from '../lib/monitor';

const TONE: Record<LinkWatchResult['status'], BadgeTone> = { live: 'warn', removed: 'success', unknown: 'neutral' };

/** The "Check my links" button and the results. */
export function LinkWatchList() {
  const { t } = useTranslation('monitor');
  const lang = useUi((s) => s.lang);
  const [results, setResults] = useState<LinkWatchResult[] | null | undefined>(undefined); // undefined: not checked yet
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    setResults(await checkLinks());
    setBusy(false);
  };
  return (
    <section className="flex flex-col gap-3" aria-labelledby="links-title">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="links-title" className="font-display text-2xl font-semibold text-ink">{t('links.title')}</h2>
        <SimulatedBadge />
      </div>
      <p className="text-base text-muted">{t('links.note')}</p>
      <Button variant="secondary" className="self-start" disabled={busy} onClick={() => void run()}>{t('links.check')}</Button>
      {results === null && <p role="status" className="text-base text-danger">{t('links.failed')}</p>}
      {results?.length === 0 && <p className="text-base text-muted">{t('links.empty')}</p>}
      {results && results.length > 0 && (
        <ul className="flex flex-col gap-2" data-links>
          {results.map((r) => (
            <li key={r.url} className="flex flex-col gap-1 rounded-card border border-line bg-surface px-4 py-3">
              <span className="break-all font-ui text-sm text-ink">{r.url}</span>
              <span className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={TONE[r.status]}>{t(`links.${r.status}`)}</StatusBadge>
                <span className="text-sm text-muted">{t('links.checked', { time: time(r.checkedAt, lang) })}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
