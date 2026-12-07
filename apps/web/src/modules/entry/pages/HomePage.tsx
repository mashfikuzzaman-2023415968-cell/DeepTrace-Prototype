// `/app/home`: the hub. Case code, the next step, a tile from every module that offers one, lock and delete-all.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Case, PlanStep } from '@/core/contracts';
import { manifests } from '@/core/module';
import { caseStore, session } from '@/core/store';
import { useUi } from '@/core/state/ui';
import { Button, Card, ChoiceChips, num, PageHeader, Sheet } from '@/core/ui';

type Score = '1' | '2' | '3' | '4' | '5';
const SCORES: Score[] = ['1', '2', '3', '4', '5'];

/** Every hub tile any module declares, in order, with the namespace its strings live in. */
const TILES = manifests
  .flatMap((m) => (m.hubTiles ?? []).map((tile) => ({ ...tile, ns: m.id })))
  .sort((a, b) => a.order - b.order);

/** The hub. The next step comes from the legal plan when one exists, else "Seal evidence". */
export default function HomePage() {
  const { t } = useTranslation(['entry', 'core', 'legal', ...TILES.map((x) => x.ns)]);
  const navigate = useNavigate();
  const { danger, toast, lang } = useUi();
  const [c, setCase] = useState<Case | null>(null);
  const [step, setStep] = useState<PlanStep | null>(null);
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([caseStore.getActiveCase(), caseStore.getPlan()]).then(([kase, plan]) => {
      if (!live) return;
      setCase(kase);
      setStep(plan?.steps.find((s) => !s.done) ?? null);
    });
    return () => { live = false; };
  }, []);

  const go = (s: PlanStep) => {
    if (s.action.kind === 'route') navigate(s.action.to);
    else if (s.action.kind === 'tel') location.href = `tel:${s.action.number}`;
    else window.open(s.action.url, '_blank', 'noopener');
  };
  const rate = async (v: Score) => {
    setCase(await caseStore.updateCase({ controlBefore: Number(v) as Case['controlBefore'] }));
    toast(t('home.controlThanks'), 'success');
  };
  const lock = () => {
    session.lock();
    navigate('/app/unlock', { replace: true });
  };
  const wipe = async () => {
    await caseStore.wipeAll();
    toast(t('home.deleted'));
    navigate('/app', { replace: true });
  };

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
      <PageHeader title={t('home.title')} subtitle={c ? t('home.code', { code: c.code }) : undefined} />

      {danger && (
        <a href="tel:999" className="rounded-card border border-edge bg-surface p-4 font-semibold text-ink">{t('home.dangerCard')}</a>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl text-ink">{t('home.nextTitle')}</h2>
        <Card className="flex flex-col gap-3 p-5">
          <p className="font-display text-lg text-ink">{step ? t(`legal:${step.titleKey}`) : t('home.seal')}</p>
          {!step && <p className="text-muted">{t('home.sealBody')}</p>}
          <Button className="self-start" onClick={() => (step ? go(step) : navigate('/app/seal'))}>{t('home.open')}</Button>
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl text-ink">{t('home.tilesTitle')}</h2>
        {TILES.filter((x) => !c || !x.show || x.show(c)).map((x) => (
          <Card key={`${x.ns}-${x.route}`} interactive className="cursor-pointer p-4" onClick={() => navigate(x.route)}>
            <p className="font-semibold text-ink">{t(`${x.ns}:${x.titleKey}`)}</p>
            <p className="text-sm text-muted">{t(`${x.ns}:${x.bodyKey}`)}</p>
          </Card>
        ))}
        {TILES.length === 0 && <p className="text-muted">{t('home.noTiles')}</p>}
      </section>

      {c && c.controlBefore === undefined && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-lg text-ink">{t('home.controlQ')}</h2>
          <p className="text-sm text-muted">{t('home.controlHint')}</p>
          <ChoiceChips<Score>
            label={t('home.controlQ')}
            value={null}
            onChange={rate}
            onSkip={() => setCase({ ...c, controlBefore: 3 })} // hide for this visit only; nothing is saved
            options={SCORES.map((v) => ({ value: v, label: num(Number(v), lang) }))}
          />
        </section>
      )}

      <Button variant="secondary" onClick={() => setMenu(true)} className="self-start">{t('home.more')}</Button>
      <Sheet
        open={menu}
        onOpenChange={setMenu}
        title={t('home.more')}
        footer={
          <>
            <Button variant="secondary" block onClick={lock}>{t('home.lock')}</Button>
            <Button variant="danger" block onClick={() => { setMenu(false); setConfirm(true); }}>{t('home.deleteAll')}</Button>
          </>
        }
      />
      <Sheet
        open={confirm}
        onOpenChange={setConfirm}
        title={t('unlock.forgotTitle')}
        description={t('home.deleteBody')}
        footer={
          <>
            <Button variant="danger" block onClick={wipe}>{t('unlock.deleteAll')}</Button>
            <Button variant="secondary" block onClick={() => setConfirm(false)}>{t('core:cancel')}</Button>
          </>
        }
      />
    </main>
  );
}
