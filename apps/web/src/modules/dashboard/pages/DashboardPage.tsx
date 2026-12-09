import { ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { countUp, useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { Button, Card, SimulatedBadge, Skeleton, StatusBadge, num } from '@/core/ui';
import { BarChart } from '../components/BarChart';
import { fetchStats, totalsBy, type StatsRow } from '../lib/stats';

/** A giant number on night that counts up once (reduced motion: shown at once). */
function BigNumber({ value, label }: { value: number; label: string }) {
  const lang = useUi((s) => s.lang);
  const { reduced } = useMotion();
  const [n, setN] = useState(0);
  useEffect(() => countUp(value, setN, reduced), [value, reduced]);
  return (
    <div className="flex flex-col gap-1">
      <span className="font-display text-[38px] font-semibold leading-none text-accent md:text-[56px]">{num(n, lang)}</span>
      <span className="font-ui text-sm text-night-muted">{label}</span>
    </div>
  );
}

/** /dashboard: anonymised outcomes for partner institutions (FR-10.2). Mock data; groups under 10 are never shown. */
export default function DashboardPage() {
  const { t } = useTranslation('dashboard');
  const lang = useUi((s) => s.lang);
  const [rows, setRows] = useState<StatsRow[] | null | 'loading'>('loading');

  const load = useCallback(async () => {
    setRows('loading');
    setRows(await fetchStats());
  }, []);
  useEffect(() => {
    (async () => setRows(await fetchStats()))().catch(() => setRows(null));
  }, []);

  const caseType = (k: string) => t(`caseType.${k}`);
  const outcome = (k: string) => t(`outcome.${k}`);

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 pb-16 pt-6 md:px-8">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone="info">{t('mock')}</StatusBadge>
          <SimulatedBadge />
        </div>
        <h1 className="font-display text-[30px] font-semibold leading-tight text-paper md:text-[44px]">{t('title')}</h1>
        <p className="font-ui text-base text-night-muted">{t('subtitle')}</p>
      </header>

      <div role="note" data-k-banner className="flex items-start gap-3 rounded-card border border-accent px-4 py-3 text-paper">
        <ShieldCheck aria-hidden size={22} className="mt-0.5 shrink-0 text-accent" />
        <p className="text-base">{t('kBanner')}</p>
      </div>

      {rows === 'loading' && <Skeleton className="h-72 w-full" label={t('loading')} />}

      {rows === null && (
        <Card className="flex flex-col items-start gap-3">
          <p className="text-base text-ink">{t('failed')}</p>
          <Button variant="secondary" onClick={() => void load()}>{t('retry')}</Button>
        </Card>
      )}

      {Array.isArray(rows) && (
        <>
          <section aria-label={t('numbers')} className="grid grid-cols-1 gap-6 border-y border-night-muted py-6 sm:grid-cols-3">
            <BigNumber value={rows.reduce((s, r) => s + r.n, 0)} label={t('big.cases')} />
            <BigNumber value={rows.length} label={t('big.groups')} />
            <BigNumber value={new Set(rows.map((r) => r.caseType)).size} label={t('big.types')} />
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card><BarChart title={t('byType')} bars={totalsBy(rows, 'caseType')} labelOf={caseType} /></Card>
            <Card><BarChart title={t('byOutcome')} bars={totalsBy(rows, 'outcome')} labelOf={outcome} /></Card>
          </div>

          <Card className="overflow-x-auto">
            <table className="w-full text-left text-base text-ink">
              <caption className="pb-3 text-left font-display text-xl font-semibold">{t('table.title')}</caption>
              <thead>
                <tr className="border-b border-edge text-sm text-muted">
                  <th scope="col" className="py-2 pr-3 font-semibold">{t('table.type')}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{t('table.outcome')}</th>
                  <th scope="col" className="py-2 text-right font-semibold">{t('table.n')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.caseType}-${r.outcome}`} data-group={`${r.caseType}:${r.outcome}`} className="border-b border-line">
                    <td className="py-2 pr-3">{caseType(r.caseType)}</td>
                    <td className="py-2 pr-3">{outcome(r.outcome)}</td>
                    <td className="py-2 text-right font-ui font-semibold">{num(r.n, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      <p className="text-sm text-night-muted">{t('footnote')}</p>
    </main>
  );
}
