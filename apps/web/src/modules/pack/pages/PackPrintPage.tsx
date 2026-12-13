// `/app/pack/print` (PrintShell, A4): the evidence pack of spec 8.3, set as a formal record: a bordered sheet with a
// letterhead, ruled tables and numbered sections (no cards), a complaint letter signed by hand, then the sections. No image of any kind is rendered (the logo is
// a CSS background); "Save as PDF" is the browser's own print dialog, so nothing leaves the phone.
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { CircleCheck, CircleAlert, TriangleAlert } from 'lucide-react';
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
  .dt-pack, .dt-pack * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .dt-doc { -webkit-box-decoration-break: clone; box-decoration-break: clone; }`;

const LETTER_FIELDS = ['name', 'contact', 'sign', 'date'] as const;
const CERT_FIELDS = [
  'name',
  'position',
  'device',
  'items',
  'statement',
  'place',
  'date',
  'sign',
] as const;

/** The printable pack, rebuilt from the saved choice each time so it always matches the store. */
export default function PackPrintPage() {
  const { t } = useTranslation(['pack', 'entry', 'registry', 'signals', 'legal', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [m, setModel] = useState<PackModel | null>(null);

  useEffect(() => {
    let live = true;
    caseStore
      .getExt<PackChoice>('pack')
      .then((choice) => (choice ? buildPackModel(choice) : Promise.reject(new Error('no choice'))))
      .then((model) => live && setModel(model))
      .catch(() => live && navigate('/app/pack', { replace: true })); // nothing chosen yet: choose first
    return () => {
      live = false;
    };
  }, [navigate]);

  if (!m)
    return (
      <main className="mx-auto max-w-app p-6">
        <Skeleton className="h-96 w-full" />
      </main>
    );

  const when = (iso: string) => `${date(iso, lang)} ${time(iso, lang)}`;
  const recipient = m.recipient ?? t(`print.recipientFallback.${m.variant}`);
  const watermark = t('print.watermark', { recipient, code: m.caseCode });
  const cardTitle = getModuleApi<LegalApi>('legal')?.legalCardTitle;
  const save = async () => {
    await caseStore.appendCustody({ action: 'exported', detail: m.variant });
    window.print();
  };
  const what = m.situations.length
    ? m.situations.map((s) => t(`entry:situation.${s}`)).join('; ')
    : t('print.letter.subjectAny');
  const sealed = m.evidence.map((e) => e.sealedAt).sort();
  const showLaw = m.variant === 'lawyer' && cardTitle && m.legal.cardIds.length > 0;
  // Document details: label, value and optional cell props (the custody colour, the redactions test id).
  const details: [string, ReactNode, Record<string, string | undefined>?][] = [
    [t('print.cover.date'), date(m.createdAt, lang)],
    [t('print.cover.for'), recipient],
    [t('print.cover.variant'), t(`variant.${m.variant}`)],
    [t('print.facts.items'), num(m.evidence.length, lang)],
    [
      t('print.facts.chain'),
      m.custody.ok ? t('print.facts.chainOk') : t('print.facts.chainBroken'),
      { className: cx('font-semibold', m.custody.ok ? 'text-success' : 'text-danger') },
    ],
    [t('print.facts.accounts'), num(m.registry.length, lang)],
    [t('print.facts.posts'), num(m.distribution.posts, lang)],
    [
      t('print.redactions'),
      m.redactions.length
        ? m.redactions.map((r) => `${t(`redact.kind.${r.kind}`)}: ${num(r.count, lang)}`).join('; ')
        : '—',
      { 'data-testid': m.redactions.length ? 'pack-redactions' : undefined },
    ],
  ];

  return (
    <main className="dt-pack mx-auto flex max-w-[210mm] flex-col gap-5 px-3 py-6 text-[15px] leading-relaxed text-ink sm:px-5 print:max-w-none print:p-0 print:text-[12px]">
      <style>{pageCss(watermark)}</style>
      {/* Said before the copy exists, on screen only: paper and files travel further than this phone. */}
      <p
        role="note"
        className="flex items-start gap-3 rounded-card border border-warning/30 bg-warning-bg p-4 text-base text-warning print:hidden"
      >
        <TriangleAlert aria-hidden size={20} className="mt-0.5 shrink-0" />
        {t('print.warn')}
      </p>
      {/* The explicit share-or-save step (CP-14): nothing leaves this screen until the person presses Save. */}
      <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 print:hidden">
        <h2 className="font-display text-xl">{t('print.shareTitle')}</h2>
        <p className="text-base">{t('print.shareBody')}</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void save()}>{t('print.save')}</Button>
          <Button variant="secondary" onClick={() => navigate('/app/pack')}>
            {t('print.back')}
          </Button>
        </div>
      </div>
      {/* On paper the watermark is the page-margin footer above; this copy is for tests and screen readers. */}
      <p className="sr-only" data-testid="pack-watermark">
        {watermark}
      </p>

      {/* The document itself: one bordered sheet. On paper the frame repeats on every page (box-decoration-break). */}
      <article className="dt-doc flex flex-col gap-6 border border-ink/60 bg-surface px-6 py-7 shadow-soft sm:px-10 print:px-[9mm] print:py-[7mm] print:shadow-none">
        {/* Letterhead: who prepared it, what it is, and the case reference */}
        <header className="flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <BrandMark size={40} />
              <div>
                <p className="font-display text-sm font-bold uppercase tracking-[0.12em] text-primary">
                  {t('print.brand')}
                </p>
                <p className="text-xs text-muted">{t('print.docType')}</p>
              </div>
            </div>
            <dl className="border border-ink/60 px-3 py-1.5 text-right">
              <dt className="text-[11px] uppercase tracking-wider text-muted">{t('print.ref')}</dt>
              <dd className="font-mono text-base font-semibold">{m.caseCode}</dd>
            </dl>
          </div>
          <div aria-hidden className="h-[3px] bg-primary" />
          <h1 className="pt-1 text-center font-display text-[26px] font-extrabold uppercase tracking-[0.08em] text-primary">
            {t('print.cover.title')}
          </h1>
        </header>

        {/* Document details, as a ruled table */}
        <section className="flex flex-col gap-2">
          <h2 className={SUB}>{t('print.details')}</h2>
          {/* Four columns on paper and wider screens, two on a phone. */}
          {[
            ['hidden sm:table', 2],
            ['sm:hidden', 1],
          ].map(([cls, per]) => (
            <table key={cls} className={cx(TABLE, cls as string)}>
              <tbody>
                {Array.from({ length: Math.ceil(details.length / (per as number)) }, (_, r) => (
                  <tr key={r}>
                    {details
                      .slice(r * (per as number), (r + 1) * (per as number))
                      .map(([k, v, extra]) => [
                        <th key={`${k}h`} scope="row">
                          {k}
                        </th>,
                        <td
                          key={`${k}d`}
                          className={extra?.className}
                          data-testid={per === 2 ? extra?.['data-testid'] : undefined}
                        >
                          {v}
                        </td>,
                      ])}
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
          <p className="text-sm">
            <span className="font-semibold">{t('print.noteLabel')}: </span>
            {t('print.cover.note')}
          </p>
        </section>

        {/* Contents */}
        <section className="flex flex-col gap-2">
          <h2 className={SUB}>{t('print.contents')}</h2>
          <ol className="grid grid-cols-1 gap-x-8 text-sm sm:grid-cols-2">
            {[
              'letter',
              's2',
              's3',
              's4',
              's5',
              's6',
              ...(m.signals.length ? ['s7'] : []),
              's8',
              's9',
            ].map((k, i) => (
              <li key={k} className="flex gap-2 border-b border-dotted border-ink/30 py-1">
                <span className="w-5 shrink-0 font-semibold tabular-nums text-primary after:content-['.']">
                  {num(i + 1, lang)}
                </span>
                {t(k === 'letter' ? 'print.letter.title' : `print.${k}`)}
              </li>
            ))}
          </ol>
        </section>

        {/* (1) the complaint letter, signed by hand; personal details are never typed into the app */}
        <Section n={1} title={t('print.letter.title')} lang={lang}>
          <table className={TABLE}>
            <tbody>
              <tr>
                <th scope="row" className="w-28">
                  {t('print.letter.to')}
                </th>
                <td>{recipient}</td>
              </tr>
              <tr>
                <th scope="row">{t('print.letter.subject')}</th>
                <td className="font-semibold">{t('print.letter.subjectText', { what })}</td>
              </tr>
            </tbody>
          </table>
          <p>
            {m.evidence.length
              ? t('print.letter.p1', {
                  n: num(m.evidence.length, lang),
                  from: date(sealed[0], lang),
                  to: date(sealed[sealed.length - 1], lang),
                })
              : t('print.letter.p1None')}
          </p>
          <p>{t('print.letter.askIntro')}</p>
          <ol className="flex flex-col gap-1 pl-1">
            {(['ask1', 'ask2', 'ask3', 'ask4'] as const).map((k, i) => (
              <li key={k} className="flex gap-2">
                <span className="w-5 shrink-0 tabular-nums after:content-['.']">
                  {num(i + 1, lang)}
                </span>
                <span>{t(`print.letter.${k}`)}</span>
              </li>
            ))}
          </ol>
          <div className="mt-2 break-inside-avoid">
            <p className="font-semibold">{t('print.signedBy')}</p>
            <p className="mb-3 text-xs text-muted">{t('print.letter.fromNote')}</p>
            <dl className="grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2">
              {LETTER_FIELDS.map((f) => (
                <div key={f} className="flex flex-col">
                  <dd className="h-7 border-b border-ink/70" />
                  <dt className="pt-1 text-xs text-muted">{t(`print.letter.field.${f}`)}</dt>
                </div>
              ))}
            </dl>
          </div>
        </Section>

        {/* (2) what happened */}
        <Section n={2} title={t('print.s2')} lang={lang}>
          <p>
            {m.situations.length
              ? m.situations.map((s) => t(`entry:situation.${s}`)).join('; ')
              : t('print.letter.subjectAny')}
          </p>
          {m.story && (
            <>
              <h3 className={SUB}>{t('print.s2Story')}</h3>
              <p className="whitespace-pre-wrap border-l border-ink/40 pl-4 italic">{m.story}</p>
            </>
          )}
        </Section>

        {/* (3) evidence: fingerprints and times only, one ruled table per item */}
        <Section n={3} title={t('print.s3')} lang={lang}>
          {m.evidence.length === 0 ? (
            <p>{t('print.noneChosen')}</p>
          ) : (
            m.evidence.map((e) => (
              <table key={e.n} className={cx(TABLE, 'table-fixed break-inside-avoid')}>
                <colgroup>
                  <col className="w-36 sm:w-48" />
                  <col />
                </colgroup>
                <thead>
                  <tr>
                    <th colSpan={2} className="text-left">
                      {t('print.col.item')} {num(e.n, lang)} · {t(`print.kind.${e.kind}`)}
                      {e.platform && ` · ${t(`registry:platform.${e.platform}`)}`}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {e.sha256 && (
                    <tr>
                      <th scope="row">{t('print.col.sha')}</th>
                      <td className="break-all font-mono text-xs">{e.sha256}</td>
                    </tr>
                  )}
                  {e.phash && (
                    <tr>
                      <th scope="row">{t('print.col.phash')}</th>
                      <td className="font-mono text-xs">{e.phash}</td>
                    </tr>
                  )}
                  <tr>
                    <th scope="row">{t('print.col.sealed')}</th>
                    <td>{when(e.sealedAt)}</td>
                  </tr>
                  <tr>
                    <th scope="row">{t('print.col.receipt')}</th>
                    <td>{e.receiptAt ? when(e.receiptAt) : t('print.noReceipt')}</td>
                  </tr>
                  {(e.url || e.account || e.caption) && (
                    <tr>
                      <th scope="row">{t('print.col.context')}</th>
                      <td className="break-all">
                        {[e.url, e.account, e.caption].filter(Boolean).join(' · ')}
                      </td>
                    </tr>
                  )}
                  {e.note && (
                    <tr>
                      <th scope="row">{t('print.col.note')}</th>
                      <td className="whitespace-pre-wrap break-words">{e.note}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            ))
          )}
        </Section>

        {/* (4) custody log with its chain status */}
        <Section n={4} title={t('print.s4')} lang={lang}>
          <p
            className={cx(
              'flex items-center gap-2 font-semibold',
              m.custody.ok ? 'text-success' : 'text-danger',
            )}
          >
            {m.custody.ok ? (
              <CircleCheck aria-hidden size={18} />
            ) : (
              <CircleAlert aria-hidden size={18} />
            )}
            {m.custody.ok ? t('print.chainOk') : t('print.chainBroken')}
          </p>
          <table className={TABLE}>
            <thead>
              <tr>
                <th>{t('print.col.time')}</th>
                <th>{t('print.col.action')}</th>
                <th>{t('print.col.item')}</th>
              </tr>
            </thead>
            <tbody>
              {m.custody.entries.map((x, i) => (
                <tr key={i}>
                  <td className="sm:whitespace-nowrap tabular-nums">{when(x.at)}</td>
                  <td>{t(`print.action.${x.action}`)}</td>
                  <td>{x.n ? t('print.item', { n: num(x.n, lang) }) : t('print.caseWide')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        {/* (5) registry entries with their labels printed */}
        <Section n={5} title={t('print.s5')} lang={lang}>
          {m.registry.length === 0 ? (
            <p>{t('print.noRegistry')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className={TABLE}>
                <thead>
                  <tr>
                    <th>{t('print.col.label')}</th>
                    <th>{t('print.col.account')}</th>
                    <th>{t('print.col.platform')}</th>
                    <th>{t('print.col.firstSeen')}</th>
                  </tr>
                </thead>
                <tbody>
                  {m.registry.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <EvidenceLabel label={r.label} />
                      </td>
                      <td className="break-all font-semibold">{r.who}</td>
                      <td>{t(`registry:platform.${r.platform}`)}</td>
                      <td className="sm:whitespace-nowrap">{date(r.observedAt, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        {/* (6) distribution: counts and the earliest observed, never "origin" */}
        <Section n={6} title={t('print.s6')} lang={lang}>
          {m.distribution.posts === 0 ? (
            <p>{t('print.noMap')}</p>
          ) : (
            <>
              <p>
                <span className="font-semibold">
                  {t('print.posts', { n: num(m.distribution.posts, lang) })}
                </span>
                {Object.entries(m.distribution.edges)
                  .map(([label, n]) => `; ${t(`print.edge.${label}`)}: ${num(n, lang)}`)
                  .join('')}
              </p>
              {m.distribution.earliest && (
                <p className="text-sm">
                  {t('print.earliest', {
                    label: m.distribution.earliest.label,
                    date: date(m.distribution.earliest.at, lang),
                  })}
                </p>
              )}
            </>
          )}
          {m.graph && (
            <div className="flex flex-col gap-2" data-testid="pack-graph">
              <h3 className={SUB}>{t('print.graphPosts')}</h3>
              <div className="overflow-x-auto">
                <table className={TABLE}>
                  <thead>
                    <tr>
                      <th>{t('print.col.post')}</th>
                      <th>{t('print.col.platform')}</th>
                      <th>{t('print.col.label')}</th>
                      <th>{t('print.col.time')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {m.graph.posts.map((p) => (
                      <tr key={p.n} className="break-inside-avoid">
                        <td className="font-semibold">{t('print.post', { n: num(p.n, lang) })}</td>
                        <td>{t(`registry:platform.${p.platform}`)}</td>
                        <td>
                          {p.label}
                          {p.earliest && (
                            <span className="ml-1.5 border border-accent-ink px-1.5 text-xs font-semibold text-accent-ink">
                              {t('print.earliestMark')}
                            </span>
                          )}
                          {p.url && (
                            <span className="block break-all font-mono text-xs text-muted">
                              {p.url}
                            </span>
                          )}
                        </td>
                        <td className="sm:whitespace-nowrap">{when(p.at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {m.graph.links.length > 0 && (
                <>
                  <h3 className={SUB}>{t('print.graphLinks')}</h3>
                  <ul className="flex list-disc flex-col gap-0.5 pl-5 text-sm">
                    {m.graph.links.map((l, i) => (
                      <li key={i}>
                        {t('print.link', {
                          a: num(l.source, lang),
                          b: num(l.target, lang),
                          label: t(`print.edge.${l.label}`),
                        })}
                        {l.hamming !== undefined &&
                          ` (${t('print.hamming', { d: num(l.hamming, lang) })})`}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p className="text-sm text-muted">{t('print.graphNote')}</p>
            </div>
          )}
        </Section>

        {/* (7) signals, only when included, with their disclaimer */}
        {m.signals.length > 0 && (
          <Section n={7} title={t('print.s7')} lang={lang}>
            {m.signals.map((s) => (
              <div key={s.n} className="break-inside-avoid text-sm">
                <p className="font-semibold">
                  {t('print.item', { n: num(s.n, lang) })}: {t(`signals:state.${s.state}`)}
                  {s.band && ` · ${t(`signals:band.${s.band}`)}`}
                </p>
                <ul className="list-disc pl-5">
                  {s.reasons.map((r) => (
                    <li key={r.key}>
                      {t(`signals:reason.${r.key}`, {
                        q: r.detail ? num(Number(r.detail), lang) : '',
                      })}
                    </li>
                  ))}
                </ul>
                {s.ai && (
                  <>
                    <p className="mt-1 font-semibold">
                      {t('signals:ai.title')}: {t(`signals:ai.state.${s.ai.state}`)}
                      {s.ai.band && ` · ${t(`signals:ai.band.${s.ai.band}`)}`}
                    </p>
                    <ul className="list-disc pl-5">
                      {s.ai.reasons.map((r) => (
                        <li key={r}>{t(`signals:ai.reason.${r}`)}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            ))}
            <p className="border border-ink/40 p-3 text-sm">
              <span className="font-semibold">{t('print.noteLabel')}: </span>
              {t('signals:disclaimer')}
            </p>
          </Section>
        )}

        {/* (8) legal summary from the fired rules */}
        <Section n={m.signals.length ? 8 : 7} title={t('print.s8')} lang={lang}>
          {m.legal.steps.length === 0 ? (
            <p>{t('print.noPlan')}</p>
          ) : (
            <>
              <h3 className={SUB}>{t('print.s8Pcsw')}</h3>
              <ol className="flex flex-col gap-1 pl-1">
                {m.legal.steps.map((k, i) => (
                  <li key={k} className="flex gap-2">
                    <span className="w-5 shrink-0 tabular-nums after:content-['.']">
                      {num(i + 1, lang)}
                    </span>
                    <span>{t(`legal:${k}`)}</span>
                  </li>
                ))}
              </ol>
            </>
          )}
          {showLaw && (
            <>
              <h3 className={cx(SUB, 'mt-2')}>{t('print.s8Lawyer')}</h3>
              <ul className="list-disc pl-5">
                {m.legal.cardIds.map((id) => (
                  <li key={id}>{cardTitle(id, lang)}</li>
                ))}
              </ul>
            </>
          )}
          {m.variant === 'lawyer' && m.legal.firedRules.includes('R13') && (
            <p className="mt-2">{t('print.r13')}</p>
          )}
        </Section>

        {/* (9) the blank s.65B(4) certificate, always on its own page */}
        <section className="flex flex-col gap-4 break-before-page" data-testid="pack-certificate">
          <div className="flex flex-col gap-1 border-b-[3px] border-primary pb-2 text-center">
            <p className="text-xs uppercase tracking-[0.12em] text-muted">
              {t('print.brand')} · {t('print.ref')} {m.caseCode}
            </p>
            <h2 className="font-display text-xl font-extrabold text-primary">
              <span className="after:content-['.']">{num(m.signals.length ? 9 : 8, lang)}</span>{' '}
              {t('print.s9')}
            </h2>
          </div>
          <p>{t('print.s9Intro')}</p>
          <p className="text-sm">
            <span className="font-semibold">{t('print.noteLabel')}: </span>
            {t('print.s9Honest')}
          </p>
          <table className={TABLE}>
            <tbody>
              {CERT_FIELDS.map((f) => (
                <tr key={f}>
                  <th scope="row" className="w-52 align-top">
                    {t(`print.field.${f}`)}
                  </th>
                  <td className={f === 'statement' ? 'h-32' : 'h-10'} />
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </article>
    </main>
  );
}

/** Ruled document table: thin borders, a light header column, no rounded corners. */
const TABLE =
  'w-full border-collapse text-sm print:text-[11px] [&_td]:break-words [&_th]:break-words [&_td]:border [&_td]:border-ink/30 [&_td]:px-3 [&_td]:py-1.5 [&_td]:align-top [&_th]:border [&_th]:border-ink/30 [&_th]:bg-silver [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-left [&_th]:align-top [&_th]:font-semibold [&_th]:text-ink';
/** A small heading inside a section. */
const SUB = 'break-after-avoid text-xs font-bold uppercase tracking-[0.1em] text-muted';

/** One numbered section: "3. Evidence" over a rule, the way a formal record is set. */
function Section({
  n,
  title,
  lang,
  children,
}: {
  n: number;
  title: string;
  lang: Lang;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex break-after-avoid items-baseline gap-2 border-b border-ink/50 pb-1 font-display text-lg font-bold text-primary">
        <span className="tabular-nums after:content-['.']">{num(n, lang)}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
