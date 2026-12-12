// `/app/signals/:id` S6: manipulation signals for one sealed picture (FR-4.1 to 4.4, 4.6; proposal 15.3).
// Weak hints, never a verdict: three states, the reasons in plain words, a band but never a number.
// CP-14 adds a second layer, the AI check (FR-4.7, FR-4.8), run only with the person's consent.
// Quiet Dawn "Layers of Clarity": the headline sits on an Observatory panel whose planes scan only while the real
// check runs and align once its result is in; the art never shows a finding of its own.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { EvidenceItem, SignalResult } from '@/core/contracts';
import { sha256Hex } from '@/core/crypto';
import { caseStore } from '@/core/store';
import { useUi } from '@/core/state/ui';
import { AnalysisPlanes, TraceLoader } from '@/core/graphics';
import { Button, Card, EmptyState, num, PageHeader, Sheet, SimulatedBadge, StatusBadge, Toggle } from '@/core/ui';
import { analyse } from '../lib/analyse';
import { AiLayer } from '../components/AiLayer';

type View = { kind: 'loading' } | { kind: 'missing' } | { kind: 'no_file' } | { kind: 'pick'; mismatch?: boolean }
  | { kind: 'done'; result: SignalResult };

/** Can the browser draw these bytes? A file it cannot decode is `cannot_assess` (spec 8.2). */
async function decodes(file: Blob): Promise<boolean> {
  try {
    (await createImageBitmap(file)).close();
    return true;
  } catch {
    return false;
  }
}

/** Runs the check on the item's own picture, or asks for the same file again when the picture is not kept. */
export default function SignalsIdPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation(['signals', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [item, setItem] = useState<EvidenceItem | null>(null);
  const [view, setView] = useState<View>({ kind: 'loading' });
  const [expert, setExpert] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const picked = useRef<Blob | null>(null); // a file chosen again on this visit: memory only, gone when the page closes

  /** Saves the result on the item and shows it. */
  const save = async (it: EvidenceItem, result: SignalResult) => {
    await caseStore.updateEvidence(it.id, { signals: result });
    setView({ kind: 'done', result });
  };

  /** Analyses the file, saves the result (pack inclusion keeps its earlier choice) and logs custody. */
  const run = async (it: EvidenceItem, file: Blob, bytes: Uint8Array) => {
    const result: SignalResult = { ...analyse(bytes, await decodes(file)), ranAt: new Date().toISOString(),
      includeInPack: it.signals?.includeInPack ?? false };
    await caseStore.appendCustody({ evidenceId: it.id, action: 'signal_run', detail: result.state });
    await save(it, result);
  };

  /** Checks the kept picture, or asks for the same file again when it is not kept. */
  const check = async (it: EvidenceItem, live = () => true) => {
    const blob = await caseStore.getBlob(it.id);
    if (!live()) return;
    // The seal module keeps the picture only when it is classified safe; otherwise the person picks it again.
    if (blob) await run(it, blob, new Uint8Array(await blob.arrayBuffer()));
    else setView({ kind: 'pick' });
  };

  useEffect(() => {
    let live = true;
    (async () => {
      const it = (await caseStore.listEvidence()).find((e) => e.id === id);
      if (!live) return;
      if (!it) return setView({ kind: 'missing' });
      setItem(it);
      if (!it.sha256) return setView({ kind: 'no_file' }); // a link or a message: no picture to check
      // An earlier result is shown as saved: no decrypt and no new custody entry on every visit.
      if (it.signals) return setView({ kind: 'done', result: it.signals });
      await check(it, () => live);
    })().catch(() => live && setView({ kind: 'missing' })); // locked: the shell takes over; anything else: fail closed
    return () => { live = false; };
    // `check` is rebuilt each render and only writes; listing it would re-run the check in a loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  /** The same file again: checked here against the sealed fingerprint, analysed in memory, never stored. */
  const pick = async (file: File | undefined) => {
    if (!file || !item) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    if ((await sha256Hex(bytes)) !== item.sha256) return setView({ kind: 'pick', mismatch: true });
    picked.current = file;
    await run(item, file, bytes);
  };

  const include = (on: boolean) => item && view.kind === 'done' && save(item, { ...view.result, includeInPack: on });

  const back = () => navigate(item ? `/app/evidence/${item.id}` : '/app/evidence');
  const header = <PageHeader title={t('title')} subtitle={t('subtitle')} onBack={back} />;
  const shell = (body: React.ReactNode) => <main className="mx-auto flex max-w-app flex-col gap-5 px-4 pb-12 pt-2">{header}{body}</main>;

  if (view.kind === 'loading') {
    return shell(
      <Card tone="observatory" className="flex flex-col items-center gap-3 p-5 sm:flex-row">
        <AnalysisPlanes state="scanning" className="h-36 w-full max-w-[240px] shrink-0" />
        <TraceLoader tone="night" label={t('checking')} />
      </Card>,
    );
  }
  if (view.kind === 'missing' || view.kind === 'no_file') {
    return shell(
      <EmptyState
        title={t(view.kind === 'missing' ? 'missing' : 'noFile')}
        action={<Button onClick={back}>{t('core:back')}</Button>}
      />,
    );
  }
  if (view.kind === 'pick') {
    return shell(
      <Card className="flex flex-col gap-3 p-5">
        <h2 className="font-display text-lg text-ink">{t('pick.title')}</h2>
        <p className="text-muted">{t('pick.body')}</p>
        {/* Hidden: the visible button opens it (as in the seal module). */}
        <input ref={fileInput} type="file" accept="image/*" hidden
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void pick(f); }} />
        <Button className="self-start" onClick={() => fileInput.current?.click()}>{t('pick.button')}</Button>
        {view.mismatch && <p role="alert" className="text-danger">{t('pick.mismatch')}</p>}
      </Card>,
    );
  }

  const { result } = view;
  return shell(
    <>
      <Card tone="observatory" className="flex flex-col gap-4 overflow-hidden p-5 sm:flex-row sm:items-center md:p-6" data-testid="signal-headline" data-state={result.state}>
        <AnalysisPlanes state="done" className="h-32 w-full max-w-[220px] shrink-0 self-center" />
        <div className="flex flex-col gap-3">
          <p className="font-display text-xl leading-snug text-surface">{t(`state.${result.state}`)}</p>
          {result.band && <StatusBadge tone="warn" className="self-start">{t(`band.${result.band}`)}</StatusBadge>}
          {result.state === 'indicators_found' && <p className="text-night-muted">{t('forwardedNote')}</p>}
        </div>
      </Card>

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-lg text-ink">{t('reasonsTitle')}</h2>
        <ul className="flex flex-col gap-2">
          {result.reasons.map((r) => (
            <li key={r.key} className="flex gap-3 rounded-card border border-porcelain bg-clarity p-3 text-ink">
              <span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-[3px] bg-iris" />
              <span>{t(`reason.${r.key}`, { q: r.detail ? num(Number(r.detail), lang) : '' })}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">{t('manifestNote')}</p>
      </section>

      <Card className="flex flex-col gap-2 p-5">
        <p className="text-ink">{t('disclaimer')}</p>
        <Link to="/app/law/csa-25" className="self-start font-semibold text-primary underline underline-offset-4">{t('lawLink')}</Link>
        <p className="text-sm text-muted">{t('weakHints')}</p>
      </Card>

      {/* CP-14: the AI check, the second layer of the same result. Nothing is sent until the person ticks and taps. */}
      {item && (
        <AiLayer item={item} result={result} onDone={(r) => setView({ kind: 'done', result: r })}
          file={async () => picked.current ?? (await caseStore.getBlob(item.id))} />
      )}

      <Toggle checked={result.includeInPack} onCheckedChange={(on) => void include(on)} label={t('include')} description={t('includeHint')} />

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => item && void check(item)}>{t('again')}</Button>
        <Button variant="secondary" onClick={() => setExpert(true)}>{t('expert.button')}</Button>
      </div>
      <Sheet open={expert} onOpenChange={setExpert} title={t('expert.title')}
        footer={<Button variant="secondary" block onClick={() => setExpert(false)}>{t('core:close')}</Button>}>
        <div className="flex flex-col gap-3">
          <SimulatedBadge className="self-start" />
          <p className="text-ink">{t('expert.body')}</p>
        </div>
      </Sheet>
    </>,
  );
}
