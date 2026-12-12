// `/app/pack/print` (PrintShell, A4): the evidence pack of spec 8.3 in nine sections. No image of any kind is
// rendered; "Save as PDF" is the browser's own print dialog, so nothing leaves the phone.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Lang } from '@/core/contracts';
import { getModuleApi } from '@/core/module';
import { caseStore } from '@/core/store';
import { useUi } from '@/core/state/ui';
import { Button, date, EvidenceLabel, num, Skeleton, time } from '@/core/ui';
import { buildPackModel, type PackChoice, type PackModel } from '../lib/model';
import { TriangleAlert } from 'lucide-react';

type LegalApi = { legalCardTitle?: (id: string, lang: Lang) => string };

// A4 with room for the watermark footer that the browser repeats on every printed page.
// The app's paper colour stays on screen; printed pages are plain white.
const PAGE_CSS = '@page { size: A4; margin: 14mm 14mm 22mm; } @media print { html, body { background: white; } }';

/** The printable pack, rebuilt from the saved choice each time so it always matches the store. */
export default function PackPrintPage() {
  const { t } = useTranslation(['pack', 'entry', 'registry', 'signals', 'legal', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [m, setModel] = useState<PackModel | null>(null);

  useEffect(() => {
    let live = true;
    caseStore.getExt<PackChoice>('pack')
      .then((choice) => (choice ? buildPackModel(choice) : Promise.reject(new Error('no choice'))))
      .then((model) => live && setModel(model))
      .catch(() => live && navigate('/app/pack', { replace: true })); // nothing chosen yet: choose first
    return () => { live = false; };
  }, [navigate]);

  if (!m) return <main className="mx-auto max-w-app p-6"><Skeleton className="h-96 w-full" /></main>;

  const when = (iso: string) => `${date(iso, lang)} ${time(iso, lang)}`;
  const recipient = m.recipient ?? t(`print.recipientFallback.${m.variant}`);
  const watermark = t('print.watermark', { recipient, code: m.caseCode });
  const cardTitle = getModuleApi<LegalApi>('legal')?.legalCardTitle;
  const save = async () => {
    await caseStore.appendCustody({ action: 'exported', detail: m.variant });
    window.print();
  };

  return (
    <main className="mx-auto flex max-w-[210mm] flex-col gap-8 px-5 py-6 text-ink print:max-w-none print:p-0">
      <style>{PAGE_CSS}</style>
      {/* Said before the copy exists, on screen only: paper and files travel further than this phone. */}
      <p role="note" className="flex items-start gap-3 rounded-card border border-warning/30 bg-warning-bg p-4 text-base text-warning print:hidden">
        <TriangleAlert aria-hidden size={20} className="mt-0.5 shrink-0" />
        {t('print.warn')}
      </p>
      {/* The explicit share-or-save step (CP-14): nothing leaves this screen until the person presses Save. */}
      <h2 className="font-display text-xl print:hidden">{t('print.shareTitle')}</h2>
      <p className="text-base print:hidden">{t('print.shareBody')}</p>
      <div className="flex flex-wrap gap-3 print:hidden">
        <Button onClick={() => void save()}>{t('print.save')}</Button>
        <Button variant="secondary" onClick={() => navigate('/app/pack')}>{t('print.back')}</Button>
      </div>
      {/* On paper the watermark sits at the foot of every page; on screen it stays under the cover. */}
      <p className="hidden text-xs text-muted print:fixed print:inset-x-0 print:bottom-0 print:block print:text-center" data-testid="pack-watermark">{watermark}</p>

      {/* (1) cover */}
      <section className="flex flex-col gap-4 border-b border-edge pb-6">
        <h1 className="font-display text-3xl">{t('print.cover.title')}</h1>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
          <dt className="text-muted">{t('print.cover.case')}</dt><dd className="font-semibold">{m.caseCode}</dd>
          <dt className="text-muted">{t('print.cover.date')}</dt><dd>{date(m.createdAt, lang)}</dd>
          {m.recipient && <><dt className="text-muted">{t('print.cover.for')}</dt><dd>{m.recipient}</dd></>}
          <dt className="text-muted">{t('print.cover.variant')}</dt><dd>{t(`variant.${m.variant}`)}</dd>
        </dl>
        <p>{t('print.cover.note')}</p>
        {m.redactions.length > 0 && (
          <div data-testid="pack-redactions">
            <h2 className="font-semibold">{t('print.redactions')}</h2>
            <ul className="list-disc pl-5">{m.redactions.map((r) => <li key={r.kind}>{t(`redact.kind.${r.kind}`)}: {num(r.count, lang)}</li>)}</ul>
          </div>
        )}
        <p className="rounded-card border border-edge p-3 text-sm print:hidden">{watermark}</p>
      </section>

      {/* (2) what happened */}
      <Section title={t('print.s2')}>
        <ul className="list-disc pl-5">{m.situations.map((s) => <li key={s}>{t(`entry:situation.${s}`)}</li>)}</ul>
        {m.story && <><h3 className="mt-2 font-semibold">{t('print.s2Story')}</h3><p className="whitespace-pre-wrap">{m.story}</p></>}
      </Section>

      {/* (3) evidence: fingerprints and times only */}
      <Section title={t('print.s3')}>
        {m.evidence.length === 0 ? <p>{t('print.noneChosen')}</p> : m.evidence.map((e) => (
          <div key={e.n} className="break-inside-avoid border-b border-edge py-2 text-sm">
            <p className="font-semibold">{t('print.row', { n: num(e.n, lang), kind: t(`print.kind.${e.kind}`) })}{e.platform && ` · ${t(`registry:platform.${e.platform}`)}`}</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4">
              {e.sha256 && <><dt className="text-muted">{t('print.col.sha')}</dt><dd className="break-all font-mono text-xs">{e.sha256}</dd></>}
              {e.phash && <><dt className="text-muted">{t('print.col.phash')}</dt><dd className="font-mono text-xs">{e.phash}</dd></>}
              <dt className="text-muted">{t('print.col.sealed')}</dt><dd>{when(e.sealedAt)}</dd>
              <dt className="text-muted">{t('print.col.receipt')}</dt><dd>{e.receiptAt ? when(e.receiptAt) : t('print.noReceipt')}</dd>
              {(e.url || e.account || e.caption) && <><dt className="text-muted">{t('print.col.context')}</dt>
                <dd className="break-all">{[e.url, e.account, e.caption].filter(Boolean).join(' · ')}</dd></>}
              {e.note && <><dt className="text-muted">{t('print.col.note')}</dt><dd className="whitespace-pre-wrap break-words">{e.note}</dd></>}
            </dl>
          </div>
        ))}
      </Section>

      {/* (4) custody log with its chain status */}
      <Section title={t('print.s4')}>
        <p className="font-semibold">{m.custody.ok ? t('print.chainOk') : t('print.chainBroken')}</p>
        <ol className="text-sm">
          {m.custody.entries.map((x, i) => (
            <li key={i} className="flex flex-wrap gap-x-3 border-b border-edge py-1">
              <span className="text-muted">{when(x.at)}</span>
              <span>{t(`print.action.${x.action}`)}</span>
              <span className="text-muted">{x.n ? t('print.item', { n: num(x.n, lang) }) : t('print.caseWide')}</span>
            </li>
          ))}
        </ol>
      </Section>

      {/* (5) registry entries with their labels printed */}
      <Section title={t('print.s5')}>
        {m.registry.length === 0 ? <p>{t('print.noRegistry')}</p> : m.registry.map((r, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 border-b border-edge py-2 text-sm">
            <EvidenceLabel label={r.label} />
            <span className="break-all font-semibold">{r.who}</span>
            <span className="text-muted">{t(`registry:platform.${r.platform}`)} · {t('print.seen', { date: date(r.observedAt, lang) })}</span>
          </div>
        ))}
      </Section>

      {/* (6) distribution: counts and the earliest observed, never "origin" */}
      <Section title={t('print.s6')}>
        {m.distribution.posts === 0 ? <p>{t('print.noMap')}</p> : <>
          <p>{t('print.posts', { n: num(m.distribution.posts, lang) })}</p>
          <ul className="list-disc pl-5">
            {Object.entries(m.distribution.edges).map(([label, n]) => <li key={label}>{t(`print.edge.${label}`)}: {num(n, lang)}</li>)}
          </ul>
          {m.distribution.earliest && <p>{t('print.earliest', { label: m.distribution.earliest.label, date: date(m.distribution.earliest.at, lang) })}</p>}
        </>}
        {m.graph && (
          <div className="flex flex-col gap-2" data-testid="pack-graph">
            <h3 className="font-semibold">{t('print.graphPosts')}</h3>
            <ol className="text-sm">
              {m.graph.posts.map((p) => (
                <li key={p.n} className="break-inside-avoid border-b border-edge py-1">
                  <span className="font-semibold">{t('print.post', { n: num(p.n, lang) })}</span>
                  {' · '}{t(`registry:platform.${p.platform}`)}{' · '}{p.label}{' · '}{when(p.at)}
                  {p.earliest && <span className="font-semibold"> · {t('print.earliestMark')}</span>}
                  {p.url && <span className="block break-all font-mono text-xs">{p.url}</span>}
                </li>
              ))}
            </ol>
            {m.graph.links.length > 0 && <>
              <h3 className="font-semibold">{t('print.graphLinks')}</h3>
              <ul className="text-sm">
                {m.graph.links.map((l, i) => (
                  <li key={i}>
                    {t('print.link', { a: num(l.source, lang), b: num(l.target, lang), label: t(`print.edge.${l.label}`) })}
                    {l.hamming !== undefined && ` (${t('print.hamming', { d: num(l.hamming, lang) })})`}
                  </li>
                ))}
              </ul>
            </>}
            <p className="text-sm text-muted">{t('print.graphNote')}</p>
          </div>
        )}
      </Section>

      {/* (7) signals, only when included, with their disclaimer */}
      {m.signals.length > 0 && (
        <Section title={t('print.s7')}>
          {m.signals.map((s) => (
            <div key={s.n} className="break-inside-avoid text-sm">
              <p className="font-semibold">{t('print.item', { n: num(s.n, lang) })}: {t(`signals:state.${s.state}`)}{s.band && ` · ${t(`signals:band.${s.band}`)}`}</p>
              <ul className="list-disc pl-5">
                {s.reasons.map((r) => <li key={r.key}>{t(`signals:reason.${r.key}`, { q: r.detail ? num(Number(r.detail), lang) : '' })}</li>)}
              </ul>
              {s.ai && <>
                <p className="mt-1 font-semibold">{t('signals:ai.title')}: {t(`signals:ai.state.${s.ai.state}`)}{s.ai.band && ` · ${t(`signals:ai.band.${s.ai.band}`)}`}</p>
                <ul className="list-disc pl-5">{s.ai.reasons.map((r) => <li key={r}>{t(`signals:ai.reason.${r}`)}</li>)}</ul>
              </>}
            </div>
          ))}
          <p className="text-sm">{t('signals:disclaimer')}</p>
        </Section>
      )}

      {/* (8) legal summary from the fired rules */}
      <Section title={t('print.s8')}>
        {m.legal.steps.length === 0 ? <p>{t('print.noPlan')}</p> : <>
          <h3 className="font-semibold">{t('print.s8Pcsw')}</h3>
          <ol className="list-decimal pl-5">{m.legal.steps.map((k) => <li key={k}>{t(`legal:${k}`)}</li>)}</ol>
        </>}
        {m.variant === 'lawyer' && cardTitle && m.legal.cardIds.length > 0 && <>
          <h3 className="mt-2 font-semibold">{t('print.s8Lawyer')}</h3>
          <ul className="list-disc pl-5">{m.legal.cardIds.map((id) => <li key={id}>{cardTitle(id, lang)}</li>)}</ul>
        </>}
        {m.variant === 'lawyer' && m.legal.firedRules.includes('R13') && <p className="mt-2">{t('print.r13')}</p>}
      </Section>

      {/* (9) the blank s.65B(4) certificate, always on its own page */}
      <section className="flex flex-col gap-4 break-before-page" data-testid="pack-certificate">
        <h2 className="font-display text-2xl">{t('print.s9')}</h2>
        <p>{t('print.s9Intro')}</p>
        <p className="font-semibold">{t('print.s9Honest')}</p>
        <dl className="flex flex-col gap-5">
          {(['name', 'position', 'device', 'items', 'statement', 'place', 'date', 'sign'] as const).map((f) => (
            <div key={f} className="flex flex-col gap-1">
              <dt className="text-sm text-muted">{t(`print.field.${f}`)}</dt>
              <dd className={f === 'statement' ? 'h-24 border-b border-ink' : 'h-8 border-b border-ink'} />
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}

/** One numbered pack section; it avoids starting at the very foot of a printed page. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="break-after-avoid font-display text-xl">{title}</h2>
      {children}
    </section>
  );
}
