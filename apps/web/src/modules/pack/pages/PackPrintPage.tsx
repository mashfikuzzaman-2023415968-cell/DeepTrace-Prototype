// `/app/pack/print` (PrintShell, A4): the evidence pack of spec 8.3, laid out as a complaint record: a branded cover,
// a complaint letter the survivor signs by hand, then the nine sections. No image of any kind is rendered (the logo is
// a CSS background); "Save as PDF" is the browser's own print dialog, so nothing leaves the phone.
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { CircleCheck, CircleAlert, FileText, Fingerprint, Link2, ShieldCheck, TriangleAlert, Users } from 'lucide-react';
import type { Lang } from '@/core/contracts';
import { BrandMark } from '@/core/graphics';
import { getModuleApi } from '@/core/module';
import { caseStore } from '@/core/store';
import { useUi } from '@/core/state/ui';
import { Button, cx, date, EvidenceLabel, num, Skeleton, time } from '@/core/ui';
import { buildPackModel, type PackChoice, type PackModel } from '../lib/model';

type LegalApi = { legalCardTitle?: (id: string, lang: Lang) => string };

// A4; the watermark is printed in the bottom page margin of every page (a margin box, so it never covers content).
// Colours print as shown (bands, chips), and the app's paper colour stays on screen only.
const pageCss = (watermark: string) => `@page { size: A4; margin: 12mm 12mm 16mm;
  @bottom-center { content: "${watermark.replace(/[\\"]/g, '')}"; font: 8pt sans-serif; color: dimgray; } }
  @media print { html, body { background: white; } }
  .dt-pack, .dt-pack * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }`;

const LETTER_FIELDS = ['name', 'contact', 'sign', 'date'] as const;
const CERT_FIELDS = ['name', 'position', 'device', 'items', 'statement', 'place', 'date', 'sign'] as const;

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
  const what = m.situations.length ? m.situations.map((s) => t(`entry:situation.${s}`)).join('; ') : t('print.letter.subjectAny');
  const sealed = m.evidence.map((e) => e.sealedAt).sort();
  const showLaw = m.variant === 'lawyer' && cardTitle && m.legal.cardIds.length > 0;

  return (
    <main className="dt-pack mx-auto flex max-w-[210mm] flex-col gap-5 px-5 py-6 text-[15px] leading-relaxed text-ink print:max-w-none print:p-0 print:text-[12.5px]">
      <style>{pageCss(watermark)}</style>
      {/* Said before the copy exists, on screen only: paper and files travel further than this phone. */}
      <p role="note" className="flex items-start gap-3 rounded-card border border-warning/30 bg-warning-bg p-4 text-base text-warning print:hidden">
        <TriangleAlert aria-hidden size={20} className="mt-0.5 shrink-0" />
        {t('print.warn')}
      </p>
      {/* The explicit share-or-save step (CP-14): nothing leaves this screen until the person presses Save. */}
      <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 print:hidden">
        <h2 className="font-display text-xl">{t('print.shareTitle')}</h2>
        <p className="text-base">{t('print.shareBody')}</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void save()}>{t('print.save')}</Button>
          <Button variant="secondary" onClick={() => navigate('/app/pack')}>{t('print.back')}</Button>
        </div>
      </div>
      {/* On paper the watermark is the page-margin footer above; this copy is for tests and screen readers. */}
      <p className="sr-only" data-testid="pack-watermark">{watermark}</p>

      {/* (1) cover: brand band, key facts, contents */}
      <section className="flex flex-col gap-4">
        <header className="overflow-hidden rounded-panel bg-primary text-white">
          <div className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
            <BrandMark size={56} />
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold uppercase tracking-wider text-coral-light">{t('print.brand')}</p>
              <h1 className="font-display text-3xl font-extrabold leading-tight">{t('print.cover.title')}</h1>
              <p className="text-sm text-white/80">{t('print.docType')}</p>
            </div>
            <dl className="flex flex-col items-start gap-0.5 rounded-card bg-white/10 px-4 py-2 text-sm sm:items-end">
              <dt className="text-white/70">{t('print.cover.case')}</dt>
              <dd className="font-mono text-lg font-semibold">{m.caseCode}</dd>
            </dl>
          </div>
          <div className="h-1.5 bg-coral-thread" aria-hidden />
          <dl className="grid grid-cols-2 gap-px bg-white/15 sm:grid-cols-4">
            {[[t('print.cover.date'), date(m.createdAt, lang)], [t('print.cover.for'), recipient],
              [t('print.cover.variant'), t(`variant.${m.variant}`)], [t('print.facts.items'), num(m.evidence.length, lang)]].map(([k, v]) => (
              <div key={k} className="bg-primary px-5 py-3">
                <dt className="text-xs text-white/70">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </header>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Fact icon={m.custody.ok ? <CircleCheck size={20} /> : <CircleAlert size={20} />} tone={m.custody.ok ? 'ok' : 'bad'}
            label={t('print.facts.chain')} value={m.custody.ok ? t('print.facts.chainOk') : t('print.facts.chainBroken')} />
          <Fact icon={<Users size={20} />} label={t('print.facts.accounts')} value={num(m.registry.length, lang)} />
          <Fact icon={<Link2 size={20} />} label={t('print.facts.posts')} value={num(m.distribution.posts, lang)} />
        </div>

        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[1.3fr_1fr]">
          <div className="flex gap-3 rounded-card bg-porcelain p-4">
            <ShieldCheck aria-hidden size={22} className="mt-0.5 shrink-0 text-primary" />
            <p>{t('print.cover.note')}</p>
          </div>
          <div className="rounded-card border border-line p-4">
            <p className="mb-1 font-display text-sm font-bold uppercase tracking-wide text-iris-ink">{t('print.contents')}</p>
            <ol className="grid grid-cols-1 gap-x-4 text-sm sm:grid-cols-2">
              {['letter', 's2', 's3', 's4', 's5', 's6', ...(m.signals.length ? ['s7'] : []), 's8', 's9'].map((k, i) => (
                <li key={k} className="flex gap-1.5"><span className="font-semibold text-accent-ink">{num(i + 1, lang)}</span>{t(k === 'letter' ? 'print.letter.title' : `print.${k}`)}</li>
              ))}
            </ol>
          </div>
        </div>

        {m.redactions.length > 0 && (
          <div data-testid="pack-redactions" className="rounded-card bg-lilac p-4">
            <h2 className="font-semibold">{t('print.redactions')}</h2>
            <ul className="mt-1 flex flex-wrap gap-2">
              {m.redactions.map((r) => <li key={r.kind} className="rounded-full bg-surface px-3 py-0.5 text-sm">{t(`redact.kind.${r.kind}`)}: {num(r.count, lang)}</li>)}
            </ul>
          </div>
        )}
        <p className="rounded-card border border-line p-3 text-sm text-muted print:hidden">{watermark}</p>
      </section>

      {/* the complaint letter, signed by hand; personal details are never typed into the app */}
      <Section n={1} title={t('print.letter.title')} lang={lang}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="font-semibold text-muted">{t('print.letter.to')}</dt><dd>{recipient}</dd>
          <dt className="font-semibold text-muted">{t('print.letter.subject')}</dt><dd className="font-semibold">{t('print.letter.subjectText', { what })}</dd>
        </dl>
        <p>{m.evidence.length
          ? t('print.letter.p1', { n: num(m.evidence.length, lang), from: date(sealed[0], lang), to: date(sealed[sealed.length - 1], lang) })
          : t('print.letter.p1None')}</p>
        <p className="font-semibold">{t('print.letter.askIntro')}</p>
        <ol className="flex flex-col gap-1">
          {(['ask1', 'ask2', 'ask3', 'ask4'] as const).map((k, i) => (
            <li key={k} className="flex gap-2"><Badge>{num(i + 1, lang)}</Badge><span>{t(`print.letter.${k}`)}</span></li>
          ))}
        </ol>
        <div className="mt-1 break-inside-avoid rounded-card border border-line p-4">
          <p className="font-semibold">{t('print.letter.from')}</p>
          <p className="mb-2 text-sm text-muted">{t('print.letter.fromNote')}</p>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            {LETTER_FIELDS.map((f) => (
              <div key={f} className="flex flex-col">
                <dt className="text-xs text-muted">{t(`print.letter.field.${f}`)}</dt>
                <dd className="h-7 border-b border-ink/60" />
              </div>
            ))}
          </dl>
        </div>
      </Section>

      {/* (2) what happened */}
      <Section n={2} title={t('print.s2')} lang={lang}>
        <ul className="flex flex-wrap gap-2">
          {m.situations.length ? m.situations.map((s) => <li key={s} className="rounded-full bg-peach px-3 py-1 text-sm font-medium">{t(`entry:situation.${s}`)}</li>)
            : <li className="text-muted">{t('print.letter.subjectAny')}</li>}
        </ul>
        {m.story && <div className="rounded-card bg-silver p-4"><h3 className="font-semibold">{t('print.s2Story')}</h3><p className="whitespace-pre-wrap">{m.story}</p></div>}
      </Section>

      {/* (3) evidence: fingerprints and times only */}
      <Section n={3} title={t('print.s3')} lang={lang}>
        {m.evidence.length === 0 ? <p>{t('print.noneChosen')}</p> : m.evidence.map((e) => (
          <article key={e.n} className="break-inside-avoid overflow-hidden rounded-card border border-line">
            <div className="flex flex-wrap items-center gap-2 bg-silver px-4 py-2">
              <Badge>{num(e.n, lang)}</Badge>
              <Fingerprint aria-hidden size={16} className="text-primary" />
              <span className="font-semibold">{t(`print.kind.${e.kind}`)}{e.platform && ` · ${t(`registry:platform.${e.platform}`)}`}</span>
              <span className={cx('ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold', e.receiptAt ? 'bg-success-bg text-success' : 'bg-line text-muted')}>
                {e.receiptAt ? t('print.col.receipt') : `${t('print.col.receipt')}: ${t('print.noReceipt')}`}
              </span>
            </div>
            <dl className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-4 gap-y-1 px-4 py-3 text-sm">
              {e.sha256 && <><dt className="text-muted">{t('print.col.sha')}</dt><dd className="break-all font-mono text-xs">{e.sha256}</dd></>}
              {e.phash && <><dt className="text-muted">{t('print.col.phash')}</dt><dd className="font-mono text-xs">{e.phash}</dd></>}
              <dt className="text-muted">{t('print.col.sealed')}</dt><dd>{when(e.sealedAt)}</dd>
              <dt className="text-muted">{t('print.col.receipt')}</dt><dd>{e.receiptAt ? when(e.receiptAt) : t('print.noReceipt')}</dd>
              {(e.url || e.account || e.caption) && <><dt className="text-muted">{t('print.col.context')}</dt>
                <dd className="break-all">{[e.url, e.account, e.caption].filter(Boolean).join(' · ')}</dd></>}
              {e.note && <><dt className="text-muted">{t('print.col.note')}</dt><dd className="whitespace-pre-wrap break-words">{e.note}</dd></>}
            </dl>
          </article>
        ))}
      </Section>

      {/* (4) custody log with its chain status */}
      <Section n={4} title={t('print.s4')} lang={lang}>
        <p className={cx('flex items-center gap-2 rounded-card px-4 py-2 font-semibold', m.custody.ok ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger')}>
          {m.custody.ok ? <CircleCheck aria-hidden size={18} /> : <CircleAlert aria-hidden size={18} />}
          {m.custody.ok ? t('print.chainOk') : t('print.chainBroken')}
        </p>
        <ol className="overflow-hidden rounded-card border border-line text-sm">
          {m.custody.entries.map((x, i) => (
            <li key={i} className="grid grid-cols-[auto_1fr_auto] gap-x-4 px-4 py-1.5 odd:bg-silver">
              <span className="tabular-nums text-muted">{when(x.at)}</span>
              <span>{t(`print.action.${x.action}`)}</span>
              <span className="text-muted">{x.n ? t('print.item', { n: num(x.n, lang) }) : t('print.caseWide')}</span>
            </li>
          ))}
        </ol>
      </Section>

      {/* (5) registry entries with their labels printed */}
      <Section n={5} title={t('print.s5')} lang={lang}>
        {m.registry.length === 0 ? <p>{t('print.noRegistry')}</p> : (
          <ul className="overflow-hidden rounded-card border border-line text-sm">
            {m.registry.map((r, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 px-4 py-2 odd:bg-silver">
                <EvidenceLabel label={r.label} />
                <span className="break-all font-semibold">{r.who}</span>
                <span className="text-muted">{t(`registry:platform.${r.platform}`)} · {t('print.seen', { date: date(r.observedAt, lang) })}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* (6) distribution: counts and the earliest observed, never "origin" */}
      <Section n={6} title={t('print.s6')} lang={lang}>
        {m.distribution.posts === 0 ? <p>{t('print.noMap')}</p> : <>
          <div className="flex flex-wrap gap-2">
            <Chip strong>{t('print.posts', { n: num(m.distribution.posts, lang) })}</Chip>
            {Object.entries(m.distribution.edges).map(([label, n]) => <Chip key={label}>{t(`print.edge.${label}`)}: {num(n, lang)}</Chip>)}
          </div>
          {m.distribution.earliest && <p className="rounded-card bg-porcelain p-3 text-sm">{t('print.earliest', { label: m.distribution.earliest.label, date: date(m.distribution.earliest.at, lang) })}</p>}
        </>}
        {m.graph && (
          <div className="flex flex-col gap-2" data-testid="pack-graph">
            <h3 className="font-semibold">{t('print.graphPosts')}</h3>
            <ol className="overflow-hidden rounded-card border border-line text-sm">
              {m.graph.posts.map((p) => (
                <li key={p.n} className="break-inside-avoid px-4 py-1.5 odd:bg-silver">
                  <span className="font-semibold text-primary">{t('print.post', { n: num(p.n, lang) })}</span>
                  {' · '}{t(`registry:platform.${p.platform}`)}{' · '}{p.label}{' · '}{when(p.at)}
                  {p.earliest && <span className="ml-1 rounded-full bg-peach px-2 text-xs font-semibold text-accent-ink">{t('print.earliestMark')}</span>}
                  {p.url && <span className="block break-all font-mono text-xs text-muted">{p.url}</span>}
                </li>
              ))}
            </ol>
            {m.graph.links.length > 0 && <>
              <h3 className="font-semibold">{t('print.graphLinks')}</h3>
              <ul className="flex flex-col gap-1 text-sm">
                {m.graph.links.map((l, i) => (
                  <li key={i} className="flex gap-2"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-coral" aria-hidden /><span>
                    {t('print.link', { a: num(l.source, lang), b: num(l.target, lang), label: t(`print.edge.${l.label}`) })}
                    {l.hamming !== undefined && ` (${t('print.hamming', { d: num(l.hamming, lang) })})`}
                  </span></li>
                ))}
              </ul>
            </>}
            <p className="text-sm text-muted">{t('print.graphNote')}</p>
          </div>
        )}
      </Section>

      {/* (7) signals, only when included, with their disclaimer */}
      {m.signals.length > 0 && (
        <Section n={7} title={t('print.s7')} lang={lang}>
          {m.signals.map((s) => (
            <div key={s.n} className="break-inside-avoid rounded-card border border-line p-4 text-sm">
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
          <p className="rounded-card bg-warning-bg p-3 text-sm text-warning">{t('signals:disclaimer')}</p>
        </Section>
      )}

      {/* (8) legal summary from the fired rules */}
      <Section n={m.signals.length ? 8 : 7} title={t('print.s8')} lang={lang}>
        {m.legal.steps.length === 0 ? <p>{t('print.noPlan')}</p> : <>
          <h3 className="font-semibold">{t('print.s8Pcsw')}</h3>
          <ol className="flex flex-col gap-1">
            {m.legal.steps.map((k, i) => <li key={k} className="flex gap-2"><Badge>{num(i + 1, lang)}</Badge><span>{t(`legal:${k}`)}</span></li>)}
          </ol>
        </>}
        {showLaw && <>
          <h3 className="mt-2 font-semibold">{t('print.s8Lawyer')}</h3>
          <ul className="flex flex-wrap gap-2">{m.legal.cardIds.map((id) => <Chip key={id}><FileText aria-hidden size={14} className="mr-1 inline" />{cardTitle(id, lang)}</Chip>)}</ul>
        </>}
        {m.variant === 'lawyer' && m.legal.firedRules.includes('R13') && <p className="mt-2">{t('print.r13')}</p>}
      </Section>

      {/* (9) the blank s.65B(4) certificate, always on its own page */}
      <section className="flex flex-col gap-4 break-before-page" data-testid="pack-certificate">
        <div className="rounded-panel bg-primary px-5 py-4 text-white">
          <p className="font-display text-sm font-bold uppercase tracking-wider text-coral-light">{t('print.brand')} · {m.caseCode}</p>
          <h2 className="font-display text-2xl font-extrabold">{t('print.s9')}</h2>
        </div>
        <p>{t('print.s9Intro')}</p>
        <p className="rounded-card bg-porcelain p-3 font-semibold">{t('print.s9Honest')}</p>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-5 rounded-card border border-line p-5 sm:grid-cols-2">
          {CERT_FIELDS.map((f) => (
            <div key={f} className={cx('flex flex-col gap-1', (f === 'statement' || f === 'device' || f === 'sign') && 'sm:col-span-2')}>
              <dt className="text-sm text-muted">{t(`print.field.${f}`)}</dt>
              <dd className={f === 'statement' ? 'h-28 rounded-input border border-ink/40' : 'h-8 border-b border-ink/60'} />
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}

/** One numbered pack section: a coloured number, the title, then the content. */
function Section({ n, title, lang, children }: { n: number; title: string; lang: Lang; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex break-after-avoid items-center gap-3 rounded-card bg-primary-soft px-4 py-2 font-display text-xl font-bold text-primary">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-base text-white">{num(n, lang)}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A small round number. */
function Badge({ children }: { children: ReactNode }) {
  return <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-xs font-bold text-white">{children}</span>;
}

/** A rounded label. */
function Chip({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return <span className={cx('rounded-full px-3 py-1 text-sm', strong ? 'bg-primary font-semibold text-white' : 'bg-lilac text-ink')}>{children}</span>;
}

/** One key fact on the cover. */
function Fact({ icon, label, value, tone }: { icon: ReactNode; label: string; value: string; tone?: 'ok' | 'bad' }) {
  return (
    <div className={cx('flex items-center gap-3 rounded-card p-4', tone === 'ok' ? 'bg-success-bg text-success' : tone === 'bad' ? 'bg-danger-bg text-danger' : 'bg-silver text-primary')}>
      <span aria-hidden className="shrink-0">{icon}</span>
      <div><p className="text-xs text-muted">{label}</p><p className="font-display text-lg font-bold">{value}</p></div>
    </div>
  );
}
