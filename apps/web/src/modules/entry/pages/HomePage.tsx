// `/app/home`: the hub. Case code, where you are in the three stages, the next step, the tools grouped by stage,
// the "How this works" guide, lock and delete-all.
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Check, HeartHandshake, PencilLine } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import type { Case, PlanStep } from '@/core/contracts';
import { manifests } from '@/core/module';
import { ICONS, stageOf, STAGES, type StageId } from '@/core/shells/nav';
import { caseStore, session } from '@/core/store';
import { useMotion } from '@/core/theme/motion';
import { useUi } from '@/core/state/ui';
import { Button, ChoiceChips, cx, num, PageHeader, Sheet } from '@/core/ui';
import { WipeSheet } from '../components/WipeSheet';

type Score = '1' | '2' | '3' | '4' | '5';
const SCORES: Score[] = ['1', '2', '3', '4', '5'];

/** Every hub tile any module declares, in order, with the namespace its strings live in. */
const TILES = manifests
  .flatMap((m) => (m.hubTiles ?? []).map((tile) => ({ ...tile, ns: m.id })))
  .sort((a, b) => a.order - b.order);
/** Namespaces the hub reads: its own, core, legal (next step) and each tile's module, once each. */
const NS = [...new Set(['entry', 'core', 'legal', ...TILES.map((x) => x.ns)])];

/** What each stage has so far, for the progress strip. */
interface Progress { sealed: number; posts: number; pack: boolean; done: number; total: number }

const tileCard = 'group flex h-full items-start gap-4 rounded-card border border-line bg-surface p-5 text-left shadow-soft transition-all duration-200 hover:-translate-y-1 hover:border-primary hover:shadow-lift focus-visible:-translate-y-1';
/** Icon tint per group, so the three stages read apart at a glance. */
const TINT: Record<string, string> = { seal: 'bg-mint', prove: 'bg-sun', help: 'bg-peach', more: 'bg-primary-soft' };

/** One tool: icon in a tinted square (grows on hover), title, one line, and an arrow that slides in. */
function Tile({ to, icon, title, body, tint }: { to: string; icon: string; title: string; body: string; tint: string }) {
  const Icon = ICONS[icon];
  return (
    <Link to={to} className={tileCard}>
      <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-[12px] text-primary transition-transform duration-200 group-hover:rotate-[-6deg] group-hover:scale-110', tint)}>
        {Icon && <Icon aria-hidden="true" className="h-5 w-5" />}
      </span>
      <span className="flex flex-1 flex-col gap-1">
        <span className="font-semibold text-ink">{title}</span>
        <span className="text-sm text-muted">{body}</span>
      </span>
      <ArrowRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 -translate-x-1 text-primary opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
    </Link>
  );
}

/** The hub. The next step comes from the legal plan when one exists, else "Seal evidence". */
export default function HomePage() {
  const { t } = useTranslation(NS);
  const navigate = useNavigate();
  const { danger, toast, lang } = useUi();
  const [c, setCase] = useState<Case | null>(null);
  const [step, setStep] = useState<PlanStep | null>(null);
  const [p, setP] = useState<Progress | null>(null);
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const m = useMotion();
  const [skipped, setSkipped] = useState(false); // rating skipped for this visit only; nothing is saved

  useEffect(() => {
    let live = true;
    Promise.all([caseStore.getActiveCase(), caseStore.getPlan(), caseStore.listEvidence(), caseStore.getGraph()]).then(([kase, plan, ev, g]) => {
      if (!live) return;
      setCase(kase);
      setStep(plan?.steps.find((s) => !s.done) ?? null);
      const steps = plan?.steps ?? [];
      setP({ sealed: ev.length, posts: g.nodes.length, pack: !!kase?.ext.pack, done: steps.filter((s) => s.done).length, total: steps.length });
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

  const tiles = TILES.filter((x) => !c || !x.show || x.show(c));
  /** Done flag and one status line per stage. */
  const stageStatus = (id: StageId): { done: boolean; text: string } => {
    if (!p) return { done: false, text: '' };
    if (id === 'seal') return { done: p.sealed > 0, text: p.sealed ? t('home.st.sealed', { n: num(p.sealed, lang) }) : t('home.st.none') };
    if (id === 'prove') {
      if (p.pack) return { done: true, text: t('home.st.pack') };
      return { done: false, text: p.posts ? t('home.st.posts', { n: num(p.posts, lang) }) : t('home.st.none') };
    }
    if (!p.total) return { done: false, text: t('home.st.noPlan') };
    return { done: p.done === p.total, text: t('home.st.steps', { done: num(p.done, lang), total: num(p.total, lang) }) };
  };

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
      <PageHeader eyebrow={t('home.eyebrow')} title={t('home.title')} subtitle={c ? t('home.code', { code: c.code }) : undefined} />

      {/* Belief first: said before any task, on every visit. */}
      <motion.div variants={m.reveal} initial={m.reduced ? false : 'hidden'} animate="show" className="flex items-start gap-4 rounded-card bg-peach p-5">
        <HeartHandshake aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-accent-ink" />
        <p className="flex flex-col gap-1">
          <span className="font-display text-lg font-semibold text-ink">{t('home.belief')}</span>
          <span className="text-muted">{t('home.beliefBody')}</span>
        </p>
      </motion.div>

      {danger && (
        <a href="tel:999" className="rounded-card border border-edge bg-surface p-4 font-semibold text-ink">{t('home.dangerCard')}</a>
      )}

      <section aria-labelledby="where" className="flex flex-col gap-3">
        <h2 id="where" className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">{t('home.where')}</h2>
        <div className="h-1.5 overflow-hidden rounded-full bg-mint" aria-hidden="true">
          <motion.div
            className="h-full rounded-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${(STAGES.filter((st) => stageStatus(st.id).done).length / STAGES.length) * 100}%` }}
            transition={{ duration: m.reduced ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <ol className="grid grid-cols-3 gap-2">
          {STAGES.map((st, i) => {
            const { done, text } = stageStatus(st.id);
            return (
              <li key={st.id}>
                <Link
                  to={st.routes[0]}
                  className={cx(
                    'group flex h-full flex-col gap-2 rounded-card border p-3 transition-all duration-200 hover:-translate-y-1 hover:shadow-lift md:p-4',
                    done ? 'border-primary bg-primary-soft' : 'border-line bg-surface',
                  )}
                >
                  <span className={cx('grid h-7 w-7 place-items-center rounded-full text-sm font-semibold', done ? 'bg-primary text-surface' : 'bg-peach text-accent-ink')}>
                    {done ? <Check aria-hidden="true" className="h-4 w-4" /> : num(i + 1, lang)}
                  </span>
                  <span className="font-semibold leading-tight text-ink">{t(`core:nav.stage.${st.id}`)}</span>
                  <span className="text-xs text-muted md:text-sm">{text}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="next" className="flex flex-col gap-3">
        <h2 id="next" className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">{t('home.nextTitle')}</h2>
        <button
          type="button"
          onClick={() => (step ? go(step) : navigate('/app/seal'))}
          className="group relative flex items-center gap-4 overflow-hidden rounded-card bg-gradient-to-br from-primary to-primary-hover p-5 text-left text-surface shadow-lift transition-all duration-200 hover:-translate-y-1 md:p-7"
        >
          <span aria-hidden="true" className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-surface opacity-[0.07] transition-transform duration-500 group-hover:scale-125" />
          <span aria-hidden="true" className="absolute -bottom-16 right-24 h-32 w-32 rounded-full bg-coral opacity-20 transition-transform duration-500 group-hover:scale-110" />
          <span className="relative flex flex-1 flex-col gap-1">
            <span className="font-display text-xl font-semibold md:text-2xl">{step ? t(`legal:${step.titleKey}`) : t('home.seal')}</span>
            {!step && <span className="text-primary-soft">{t('home.sealBody')}</span>}
          </span>
          <span className="relative flex items-center gap-2 rounded-full bg-surface px-4 py-2 font-semibold text-primary shadow-soft">
            {t('home.open')}
            <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </button>
      </section>

      <Link
        to={{ hash: 'guide' }}
        className="group flex items-center gap-4 rounded-card border border-dashed border-edge p-4 transition-colors duration-200 hover:border-primary hover:bg-surface"
      >
        <BookOpen aria-hidden="true" className="h-6 w-6 shrink-0 text-primary transition-transform duration-200 group-hover:scale-110" />
        <span className="flex flex-1 flex-col">
          <span className="font-semibold text-ink">{t('home.guideTitle')}</span>
          <span className="text-sm text-muted">{t('home.guideBody')}</span>
        </span>
        <ArrowRight aria-hidden="true" className="h-4 w-4 text-primary transition-transform duration-200 group-hover:translate-x-1" />
      </Link>

      {/* The wish screen promises "you can change it later": this is the way back. The plan rebuilds from the new answers. */}
      <Link
        to="/app/situation"
        className="group flex items-center gap-4 rounded-card border border-dashed border-edge p-4 transition-colors duration-200 hover:border-primary hover:bg-surface"
      >
        <PencilLine aria-hidden="true" className="h-6 w-6 shrink-0 text-primary transition-transform duration-200 group-hover:scale-110" />
        <span className="flex flex-1 flex-col">
          <span className="font-semibold text-ink">{t('home.changeTitle')}</span>
          <span className="text-sm text-muted">{t('home.changeBody')}</span>
        </span>
        <ArrowRight aria-hidden="true" className="h-4 w-4 text-primary transition-transform duration-200 group-hover:translate-x-1" />
      </Link>

      {[...STAGES.map((st) => st.id), 'more' as const].map((g) => {
        const list = tiles.filter((x) => (stageOf(x.route) ?? 'more') === g);
        if (!list.length) return null;
        return (
          <section key={g} aria-labelledby={`g-${g}`} className="flex flex-col gap-3">
            <h2 id={`g-${g}`} className="font-display text-xl text-ink">{g === 'more' ? t('home.moreGroup') : t(`core:nav.stage.${g}`)}</h2>
            <motion.ul variants={m.stagger} initial={m.reduced ? false : 'hidden'} whileInView="show" viewport={{ once: true, margin: '-40px' }} className="grid gap-3 md:grid-cols-2">
              {list.map((x) => (
                <motion.li key={`${x.ns}-${x.route}`} variants={m.reveal}>
                  <Tile to={x.route} icon={x.icon} tint={TINT[g]} title={t(`${x.ns}:${x.titleKey}`)} body={t(`${x.ns}:${x.bodyKey}`)} />
                </motion.li>
              ))}
            </motion.ul>
          </section>
        );
      })}
      {TILES.length === 0 && <p className="text-muted">{t('home.noTiles')}</p>}

      {c && c.controlBefore === undefined && !skipped && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-lg text-ink">{t('home.controlQ')}</h2>
          <p className="text-sm text-muted">{t('home.controlHint')}</p>
          <ChoiceChips<Score>
            label={t('home.controlQ')}
            value={null}
            onChange={rate}
            onSkip={() => setSkipped(true)}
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
      <WipeSheet open={confirm} onOpenChange={setConfirm} description={t('home.deleteBody')} onDone={() => toast(t('home.deleted'))} />
    </main>
  );
}
