// `/app/signals/:id` S6: manipulation signals for one sealed picture (FR-4.1 to 4.4, 4.6; proposal 15.3).
// Weak hints, never a verdict: three states, the reasons in plain words, a band but never a number.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { EvidenceItem, SignalResult } from '@/core/contracts';
import { sha256Hex } from '@/core/crypto';
import { caseStore } from '@/core/store';
import { useUi } from '@/core/state/ui';
import { Button, Card, EmptyState, num, PageHeader, Sheet, SimulatedBadge, Skeleton, StatusBadge, Toggle } from '@/core/ui';
import { analyse } from '../lib/analyse';

type View = { kind: 'loading' } | { kind: 'missing' } | { kind: 'no_file' } | { kind: 'pick'; mismatch?: boolean }
  | { kind: 'done'; result: SignalResult };

/** Can the browser draw these bytes? A file it cannot decode is `cannot_assess` (spec 8.2). */
async function decodes(bytes: Uint8Array): Promise<boolean> {
  try {
    (await createImageBitmap(new Blob([bytes as BlobPart]))).close();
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

  /** Analyses the bytes, saves the result on the item (pack inclusion keeps its earlier choice) and logs custody. */
  const run = async (it: EvidenceItem, bytes: Uint8Array) => {
    const result: SignalResult = { ...analyse(bytes, await decodes(bytes)), ranAt: new Date().toISOString(),
      includeInPack: it.signals?.includeInPack ?? false };
    await caseStore.updateEvidence(it.id, { signals: result });
    await caseStore.appendCustody({ evidenceId: it.id, action: 'signal_run', detail: result.state });
    setView({ kind: 'done', result });
  };

  useEffect(() => {
    let live = true;
    (async () => {
      const it = (await caseStore.listEvidence()).find((e) => e.id === id);
      if (!live) return;
      if (!it) return setView({ kind: 'missing' });
      setItem(it);
      if (!it.sha256) return setView({ kind: 'no_file' }); // a link or a message: no picture to check
      const blob = await caseStore.getBlob(it.id);
      if (!live) return;
      // The seal module keeps the picture only when it is classified safe; otherwise the person picks it again.
      if (blob) await run(it, new Uint8Array(await blob.arrayBuffer()));
      else setView({ kind: 'pick' });
    })().catch(() => live && setView({ kind: 'missing' })); // locked: the shell takes over; anything else: fail closed
    return () => { live = false; };
  }, [id]); // `run` only writes; re-running when it changes would loop

  /** The same file again: checked here against the sealed fingerprint, analysed in memory, never stored. */
  const pick = async (file: File | undefined) => {
    if (!file || !item) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    if ((await sha256Hex(bytes)) !== item.sha256) return setView({ kind: 'pick', mismatch: true });
    await run(item, bytes);
  };

  const include = async (on: boolean) => {
    if (!item || view.kind !== 'done') return;
    const result = { ...view.result, includeInPack: on };
    await caseStore.updateEvidence(item.id, { signals: result });
    setView({ kind: 'done', result });
  };

  const back = () => navigate(item ? `/app/evidence/${item.id}` : '/app/evidence');
  const header = <PageHeader title={t('title')} subtitle={t('subtitle')} onBack={back} />;
  const shell = (body: React.ReactNode) => <main className="mx-auto flex max-w-app flex-col gap-5 px-4 pb-12 pt-2">{header}{body}</main>;

  if (view.kind === 'loading') return shell(<Skeleton className="h-40 w-full" />);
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
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center self-start rounded-input bg-primary px-5 font-ui font-semibold text-paper">
          {t('pick.button')}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
        </label>
        {view.mismatch && <p role="alert" className="text-danger">{t('pick.mismatch')}</p>}
      </Card>,
    );
  }

  const { result } = view;
  return shell(
    <>
      <Card className="flex flex-col gap-3 p-5" data-testid="signal-headline" data-state={result.state}>
        <p className="font-display text-xl leading-snug text-ink">{t(`state.${result.state}`)}</p>
        {result.band && <StatusBadge tone="warn" className="self-start">{t(`band.${result.band}`)}</StatusBadge>}
        {result.state === 'indicators_found' && <p className="text-muted">{t('forwardedNote')}</p>}
      </Card>

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-lg text-ink">{t('reasonsTitle')}</h2>
        <ul className="flex flex-col gap-2">
          {result.reasons.map((r) => (
            <li key={r.key} className="rounded-card border border-edge bg-surface p-3 text-ink">
              {t(`reason.${r.key}`, { q: r.detail ? num(Number(r.detail), lang) : '' })}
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

      <Toggle checked={result.includeInPack} onCheckedChange={(on) => void include(on)} label={t('include')} description={t('includeHint')} />

      <Button variant="secondary" className="self-start" onClick={() => setExpert(true)}>{t('expert.button')}</Button>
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
