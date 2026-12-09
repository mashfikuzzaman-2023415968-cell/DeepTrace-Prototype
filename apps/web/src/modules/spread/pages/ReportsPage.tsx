// /app/reports (FR-5.7): one tab per platform with the public links from the map and the registry, the text to copy
// into that platform's own report form, how to report there, and "Mark as submitted" (simulated: the app sends
// nothing to any platform and cannot see what happens there). Telegram has no abuse address in the proposal, so the
// text says to use Telegram's in-app report.
import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { DistNode, RegistryEntry } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { Button, Card, PageHeader, SimulatedBadge, Skeleton, StatusBadge, Tabs } from '@/core/ui';
import { byObserved } from '../lib/graph';
import { ALWAYS, isSubmitted, markSubmitted, REPORT_KEYS, reportLinks, type ReportKey } from '../lib/reports';
import { useChildStop } from '../lib/useChildStop';

/** The map's nodes (first seen first) and the registry. */
interface Loaded { nodes: DistNode[]; registry: RegistryEntry[] }

/** `/app/reports`. */
export default function ReportsPage() {
  useChildStop();
  const { t } = useTranslation(['spread', 'core']);
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);
  const [data, setData] = useState<Loaded | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([caseStore.getGraph(), caseStore.listRegistry()])
      .then(([g, registry]) => live && setData({ nodes: [...g.nodes].sort(byObserved), registry }))
      .catch(() => live && setData({ nodes: [], registry: [] })); // locked: the shell takes over
    return () => { live = false; };
  }, []);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text); // needs a secure context (localhost or https)
      toast(t('reports.copied'), 'success');
    } catch {
      toast(t('reports.copyFailed'), 'error');
    }
  };

  const submit = (key: ReportKey) => {
    setBusy(true);
    markSubmitted(key)
      .then((registry) => {
        setData((d) => (d ? { ...d, registry } : d));
        toast(t('reports.submittedNow'), 'success');
      })
      .catch(() => {}) // locked: the shell takes over
      .finally(() => setBusy(false));
  };

  const panel = (key: ReportKey, d: Loaded) => {
    const links = reportLinks(key, d.nodes, d.registry);
    const done = isSubmitted(key, d.registry);
    const text = t(`reports.text.${key}`, { links: links.map((l) => `- ${l}`).join('\n') });
    return (
      <div className="flex flex-col gap-4">
        <p className="font-ui text-base text-ink">{t(`reports.how.${key}`)}</p>
        {links.length === 0 ? (
          <p className="font-ui text-base text-muted">{t('reports.none')}</p>
        ) : (
          <>
            <Card className="flex flex-col gap-3">
              <h2 className="font-ui text-base font-semibold text-ink">{t('reports.links')}</h2>
              <ul className="flex flex-col gap-1">
                {links.map((l) => <li key={l} className="break-all font-ui text-sm text-ink">{l}</li>)}
              </ul>
            </Card>
            <Card className="flex flex-col gap-3">
              <p className="whitespace-pre-wrap break-words font-ui text-base text-ink">{text}</p>
              <Button variant="secondary" className="self-start" onClick={() => void copy(text)}>
                <Copy aria-hidden size={18} />
                {t('reports.copy')}
              </Button>
            </Card>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={done ? 'success' : 'neutral'} icon={done ? <Check aria-hidden size={14} /> : undefined}>
                {t(`reports.status.${done ? 'submitted' : 'not_started'}`)}
              </StatusBadge>
              <SimulatedBadge />
            </div>
            {!done && <Button onClick={() => submit(key)} disabled={busy}>{t('reports.submit')}</Button>}
          </>
        )}
      </div>
    );
  };

  const keys = data ? REPORT_KEYS.filter((k) => ALWAYS.includes(k) || reportLinks(k, data.nodes, data.registry).length > 0) : [];

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
      <PageHeader title={t('reports.title')} subtitle={t('reports.intro')} onBack={() => navigate('/app/spread/map')} />
      {!data ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Tabs
          label={t('reports.tabs')}
          defaultValue="telegram"
          tabs={keys.map((k) => ({ value: k, label: t(`platform.${k}`), content: panel(k, data) }))}
        />
      )}
    </main>
  );
}
