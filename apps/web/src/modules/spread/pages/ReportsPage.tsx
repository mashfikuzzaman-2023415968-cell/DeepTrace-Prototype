// /app/reports (FR-5.7): one tab per platform with a step-by-step reporting guide (checked against the platforms' own
// help pages, dated, with sources), ready-made messages with the case's public links filled in (copy, or open in the
// email app for Telegram's takedown address), "Save guide as PDF" (the browser's print dialog), and "Mark as submitted"
// (simulated: the app sends nothing to any platform and cannot see what happens there).
import { Check, Copy, ExternalLink, FileDown, Mail } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { DistNode, RegistryEntry } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore, LockedError } from '@/core/store';
import { Button, Card, date, num, PageHeader, SimulatedBadge, Skeleton, StatusBadge, Tabs } from '@/core/ui';
import { LoadFailed } from '../components/LoadFailed';
import { byObserved } from '../lib/graph';
import { ALWAYS, isSubmitted, markSubmitted, REPORT_KEYS, reportLinks, type ReportKey } from '../lib/reports';
import { useCaseLoad } from '../lib/useCaseLoad';
import { useChildStop } from '../lib/useChildStop';
import './report-print.css';

/** What a report tab is built from: the map's nodes (first seen first) and the registry. */
interface Loaded { nodes: DistNode[]; registry: RegistryEntry[] }
/** One block of guide steps, and one ready-made message, as stored in i18n. */
interface GuidePart { title: string; steps: string[] }
interface Message { id: string; title: string; hint: string; subject?: string; body: string }

/** Facebook and Instagram share Meta's reporting flow. */
const GUIDE: Record<ReportKey, 'meta' | 'telegram' | 'other'> = { facebook: 'meta', instagram: 'meta', telegram: 'telegram', other: 'other' };
const TAKEDOWN_EMAIL = 'abuse@telegram.org';

/** Reads the map and the registry once. */
async function load(): Promise<Loaded> {
  const [{ nodes }, registry] = await Promise.all([caseStore.getGraph(), caseStore.listRegistry()]);
  return { nodes: [...nodes].sort(byObserved), registry };
}

/** `/app/reports`. */
export default function ReportsPage() {
  useChildStop();
  const { t } = useTranslation(['spread', 'core']);
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);
  const lang = useUi((s) => s.lang);
  const [state, setState] = useCaseLoad(load);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<ReportKey>('telegram');
  const data = state === 'failed' ? null : state;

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
        setState((d) => (d && d !== 'failed' ? { ...d, registry } : d));
        toast(t('reports.submittedNow'), 'success');
      })
      .catch((e: unknown) => { if (!(e instanceof LockedError)) toast(t('spread.stepFailed'), 'error'); }) // locked: the shell takes over
      .finally(() => setBusy(false));
  };

  /** The guide, the messages (links filled in) and the sources of one tab. */
  const content = (key: ReportKey, d: Loaded) => {
    const g = GUIDE[key];
    const links = reportLinks(key, d.nodes, d.registry);
    const filled = (links.length ? links : [t('reports.linkPlaceholder')]).map((l) => `- ${l}`).join('\n');
    const guide = t(`reports.guide.${g}`, { returnObjects: true }) as GuidePart[];
    const messages = (t(`reports.msg.${g}`, { returnObjects: true }) as Message[]).map((m) => ({ ...m, body: m.body.replace('{{links}}', filled) }));
    const sources = (t(`reports.sourceList.${g}`, { returnObjects: true }) as [string, string][]) ?? [];
    return { links, guide, messages, sources };
  };

  const panel = (key: ReportKey, d: Loaded) => {
    const { links, guide, messages, sources } = content(key, d);
    const done = isSubmitted(key, d.registry);
    return (
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-semibold text-ink">{t('reports.stepsTitle')}</h2>
          {guide.map((part) => (
            <section key={part.title} className="flex flex-col gap-2">
              <h3 className="font-ui text-base font-semibold text-primary">{part.title}</h3>
              <ol className="flex flex-col gap-1.5">
                {part.steps.map((s, i) => (
                  <li key={s} className="flex gap-3 font-ui text-base text-ink">
                    <span aria-hidden className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">{num(i + 1, lang)}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
          <p className="font-ui text-sm text-muted">{t('reports.checked')}</p>
          {sources.length > 0 && (
            <ul className="flex flex-col gap-1">
              {sources.map(([label, url]) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-11 items-center gap-1.5 font-ui text-sm text-primary underline underline-offset-2">
                    <ExternalLink aria-hidden size={14} className="shrink-0" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-xl font-semibold text-ink">{t('reports.msgTitle')}</h2>
            <p className="font-ui text-sm text-muted">{t('reports.msgNote')}</p>
          </div>
          {messages.map((m) => (
            <section key={m.id} className="flex flex-col gap-2 border-t border-line pt-4 first:border-0 first:pt-0">
              <h3 className="font-ui text-base font-semibold text-ink">{m.title}</h3>
              <p className="font-ui text-sm text-muted">{m.hint}</p>
              {m.subject && <p className="font-ui text-sm text-ink"><span className="font-semibold">{t('reports.subject')}: </span>{m.subject}</p>}
              <p lang="en" className="whitespace-pre-wrap break-words rounded-input border border-line bg-paper p-3 font-ui text-sm text-ink">{m.body}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => void copy(m.subject ? `${m.subject}\n\n${m.body}` : m.body)}>
                  <Copy aria-hidden size={18} />
                  {t('reports.copy')}
                </Button>
                {m.subject && (
                  <a
                    href={`mailto:${TAKEDOWN_EMAIL}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-input border border-edge bg-surface px-5 py-2 font-ui text-base font-semibold text-primary hover:bg-primary-soft"
                  >
                    <Mail aria-hidden size={18} />
                    {t('reports.openEmail')}
                  </a>
                )}
              </div>
            </section>
          ))}
        </Card>

        {links.length === 0 ? (
          <p className="font-ui text-base text-muted">{t('reports.none')}</p>
        ) : (
          <Card className="flex flex-col gap-3">
            <h2 className="font-ui text-base font-semibold text-ink">{t('reports.links')}</h2>
            <ul className="flex flex-col gap-1">
              {links.map((l) => <li key={l} className="break-all font-ui text-sm text-ink">{l}</li>)}
            </ul>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={done ? 'success' : 'neutral'} icon={done ? <Check aria-hidden size={14} /> : undefined}>
                {t(`reports.status.${done ? 'submitted' : 'not_started'}`)}
              </StatusBadge>
              <SimulatedBadge />
            </div>
            {!done && <Button className="self-start" onClick={() => submit(key)} disabled={busy}>{t('reports.submit')}</Button>}
          </Card>
        )}

        <Button variant="secondary" className="self-start" onClick={() => window.print()}>
          <FileDown aria-hidden size={18} />
          {t('reports.pdf')}
        </Button>
      </div>
    );
  };

  /** The printed guide of the open tab: a plain document, nothing else of the app reaches the paper. */
  const printed = (key: ReportKey, d: Loaded) => {
    const { guide, messages, sources } = content(key, d);
    return (
      <article className="report-print hidden flex-col gap-4 bg-surface p-8 font-ui text-[12px] leading-relaxed text-ink print:flex">
        <header className="border-b-[3px] border-primary pb-2">
          <h1 className="font-display text-2xl font-bold text-primary">{t('reports.printTitle', { platform: t(`platform.${key}`) })}</h1>
          <p className="text-muted">{t('reports.printNote', { date: date(new Date().toISOString(), lang) })}</p>
        </header>
        <h2 className="font-display text-lg font-bold text-primary">{t('reports.stepsTitle')}</h2>
        {guide.map((part) => (
          <section key={part.title} className="break-inside-avoid">
            <h3 className="font-semibold">{part.title}</h3>
            <ol className="list-decimal pl-5">{part.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </section>
        ))}
        <p className="text-muted">{t('reports.checked')}</p>
        <h2 className="break-before-page font-display text-lg font-bold text-primary">{t('reports.msgTitle')}</h2>
        {messages.map((m) => (
          <section key={m.id} className="break-inside-avoid border border-ink/40 p-3">
            <h3 className="font-semibold">{m.title}</h3>
            <p className="text-muted">{m.hint}</p>
            {m.subject && <p><span className="font-semibold">{t('reports.subject')}: </span>{m.subject}</p>}
            <p lang="en" className="mt-1 whitespace-pre-wrap">{m.body}</p>
          </section>
        ))}
        {sources.length > 0 && (
          <section>
            <h3 className="font-semibold">{t('reports.sources')}</h3>
            <ul className="list-disc pl-5">{sources.map(([label, url]) => <li key={url}>{label}: {url}</li>)}</ul>
          </section>
        )}
      </article>
    );
  };

  const keys = data ? REPORT_KEYS.filter((k) => ALWAYS.includes(k) || reportLinks(k, data.nodes, data.registry).length > 0) : [];

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
      <PageHeader title={t('reports.title')} subtitle={t('reports.intro')} onBack={() => navigate('/app/spread/map')} />
      {state === 'failed' ? (
        <LoadFailed />
      ) : !data ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          <Tabs
            label={t('reports.tabs')}
            value={tab}
            onValueChange={(v) => setTab(v as ReportKey)}
            tabs={keys.map((k) => ({ value: k, label: t(`platform.${k}`), content: panel(k, data) }))}
          />
          {/* Straight under <body>, so the shell's layout cannot push it off the printed page. */}
          {createPortal(printed(tab, data), document.body)}
        </>
      )}
    </main>
  );
}
