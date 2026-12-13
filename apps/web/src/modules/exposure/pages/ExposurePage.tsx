// `/app/exposure` Exposure intelligence (CP-16): where copies of the picture were seen across the approved sources,
// whether they are still up, and what to do next. Opening a case sends fingerprints only. Tabs: Overview, Find, Map,
// Timeline, Monitoring, Sources (the open tab is in the address, `?tab=`).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { EvidenceItem } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { Button, Card, ChoiceChips, date, EmptyState, PageHeader, Sheet, SimulatedBadge, Skeleton, StatusBadge, Tabs } from '@/core/ui';
import { Discover } from '../components/Discover';
import { ExposureMap } from '../components/ExposureMap';
import { ExposureTimeline } from '../components/ExposureTimeline';
import { Monitoring } from '../components/Monitoring';
import { Overview } from '../components/Overview';
import { Sources } from '../components/Sources';
import { client, type ExposureLink, loadLink, lost, openDemo, openFor, type Overview as OverviewData, saveLink } from '../lib/api';

const TABS = ['overview', 'discover', 'map', 'timeline', 'monitoring', 'sources'] as const;

/** The exposure intelligence screen. */
export default function ExposurePage() {
  const { t } = useTranslation('exposure');
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);
  const under18 = useUi((s) => s.under18);
  const lang = useUi((s) => s.lang);
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab') as (typeof TABS)[number]) ? params.get('tab')! : 'overview';
  const [link, setLink] = useState<ExposureLink | null | undefined>(undefined);
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [version, setVersion] = useState(0);
  const [scanId, setScanId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    loadLink().then((l) => setLink(l ?? null)).catch(() => navigate('/app/home', { replace: true }));
    caseStore.listEvidence().then((all) => setItems(all.filter((e) => e.phash))).catch(() => undefined);
  }, [navigate]);

  const c = useMemo(() => (link ? client(link) : null), [link]);
  const bump = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!c) return;
    c.overview().then(async (r) => {
      if (r.ok) return setOverview(r.data);
      if (lost(r)) { await saveLink(null); setLink(null); toast(t('connect.lost'), 'info'); }
    });
  }, [c, version, t, toast]);

  const open = async (how: 'demo' | 'mine') => {
    setBusy(true);
    const item = items.find((e) => e.id === chosen);
    const l = how === 'demo' ? await openDemo() : item ? await openFor(item) : null;
    setBusy(false);
    if (l) { setLink(l); setOverview(null); } else toast(t('err.generic'), 'error');
  };
  const setTab = (v: string) => setParams({ tab: v }, { replace: true });
  const forget = async () => { await saveLink(null); setLink(null); setOverview(null); };

  const header = <PageHeader title={t('title')} subtitle={t('subtitle')} onBack={() => navigate('/app/home')} />;
  const main = (body: React.ReactNode) => <main className="mx-auto flex max-w-app flex-col gap-5 px-4 pb-16 pt-2">{header}{body}</main>;

  if (under18) {
    return main(<EmptyState title={t('childStop.title')} body={t('childStop.body')} action={<Button onClick={() => navigate('/app/child')}>{t('childStop.go')}</Button>} />);
  }
  const honesty = (
    <p role="note" className="flex items-start gap-3 rounded-card border border-line bg-surface p-4 text-ink" data-testid="exposure-honesty">
      <SimulatedBadge className="shrink-0" />
      <span>{t('honesty')}</span>
    </p>
  );
  if (link === undefined) return main(<Skeleton className="h-40 w-full" />);
  if (!link || !c) {
    return main(
      <>
        {honesty}
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="font-display text-lg text-ink">{t('connect.mine')}</h2>
          <p className="text-sm text-muted">{t('connect.mineHint')}</p>
          {items.length === 0 ? <p className="text-muted">{t('connect.noItems')}</p> : (
            <ChoiceChips<string> label={t('connect.mine')} value={chosen} onChange={setChosen}
              options={items.map((e) => ({ value: e.id, label: [t(`kind.${e.kind}`), e.context.account, date(e.sealedAt, lang)].filter(Boolean).join(' · ') }))} />
          )}
          <Button disabled={busy || !chosen} onClick={() => open('mine')}>{t('connect.start')}</Button>
        </Card>
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="font-display text-lg text-ink">{t('connect.demo')}</h2>
          <p className="text-sm text-muted">{t('connect.demoHint')}</p>
          <Button variant="secondary" disabled={busy} onClick={() => open('demo')} data-testid="open-demo">{t('connect.openDemo')}</Button>
        </Card>
      </>,
    );
  }

  return main(
    <>
      {honesty}
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone="info">{t('connect.code', { code: link.code })}</StatusBadge>
        {link.demo && <SimulatedBadge />}
      </div>
      <Tabs label={t('tabs.label')} value={tab} onValueChange={setTab} tabs={[
        { value: 'overview', label: t('tabs.overview'), content: overview ? <Overview data={overview} /> : <Skeleton className="h-64 w-full" /> },
        { value: 'discover', label: t('tabs.discover'), content: <Discover c={c} scanId={scanId} onChange={bump} /> },
        { value: 'map', label: t('tabs.map'), content: <ExposureMap c={c} version={version} /> },
        { value: 'timeline', label: t('tabs.timeline'), content: <ExposureTimeline c={c} version={version} /> },
        { value: 'monitoring', label: t('tabs.monitoring'), content: <Monitoring c={c} onChange={bump} onScan={(id) => { setScanId(id); setTab('discover'); }} /> },
        { value: 'sources', label: t('tabs.sources'), content: <Sources c={c} /> },
      ]} />

      <Card className="flex flex-col gap-3 p-5">
        <h2 className="font-display text-lg text-ink">{t('case.title')}</h2>
        <p className="text-sm text-muted">{t('case.storage')}</p>
        {link.demo && (
          <>
            <Button variant="secondary" onClick={() => c.publishRepost().then((r) => toast(r.ok ? t('demo.published') : t('err.generic'), r.ok ? 'success' : 'error'))} data-testid="publish-repost">
              {t('demo.publish')}
            </Button>
            <Button variant="danger" onClick={() => setResetOpen(true)}>{t('demo.reset')}</Button>
          </>
        )}
        <Button variant="ghost" onClick={forget}>{t('case.forget')}</Button>
      </Card>

      <Sheet open={resetOpen} onOpenChange={setResetOpen} title={t('demo.resetTitle')} description={t('demo.resetBody')}
        footer={<Button block variant="danger" onClick={async () => { await c.resetDemo(); setResetOpen(false); await forget(); }}>{t('demo.resetConfirm')}</Button>} />
    </>,
  );
}
