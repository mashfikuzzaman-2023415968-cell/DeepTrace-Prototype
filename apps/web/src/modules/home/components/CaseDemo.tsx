// The Overview's live demo: one fictional case (scenario S1's screenshot, link and account) through the three stages.
// Seal it fingerprints the bundled demo picture with the app's own SHA-256, on this device. Prove it shows that record
// as a pack row. Get help lets the presenter choose what to share and shows the timeline; the send and the
// acknowledgement are simulated in this component's state, so nothing is stored or sent. Reset demo starts over.
import * as Tabs from '@radix-ui/react-tabs';
import { motion } from 'framer-motion';
import { ArrowRight, Check, FileImage, Lock, RotateCcw, Smartphone } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { SCENARIOS } from '@/core/demo/scenarios';
import { sha256Hex } from '@/core/hash';
import { useMotion } from '@/core/theme/motion';
import { Button, ChoiceChips, cx, date, SimulatedBadge, StatusBadge, time } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { SoftButton } from './SoftButton';

type Stage = 'seal' | 'prove' | 'help';
type Who = 'pcsw' | 'nlaso';
type Part = 'fps' | 'links' | 'steps';
type Seal = { status: 'idle' | 'busy' | 'error' } | { status: 'done'; hash: string; at: Date };

const STAGES: Stage[] = ['seal', 'prove', 'help'];
const SHOT = SCENARIOS['s1-fake-page'].records!.evidence.find((e) => e.key === 'shot')!;
const ACK_MS = 1200; // long enough to read "sent" before the simulated reply arrives

const short = (h: string) => `${h.slice(0, 8)}…${h.slice(-8)}`;
const bare = (url = '') => url.replace(/^https?:\/\//, '');

/** A label and its value, one row of a record. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5 py-2 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-base text-ink">{children}</dd>
    </div>
  );
}

/** The interactive case panel. */
export function CaseDemo() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const { reduced } = useMotion();
  const [stage, setStage] = useState<Stage>('seal');
  const [seal, setSeal] = useState<Seal>({ status: 'idle' });
  const [proved, setProved] = useState(false);
  const [who, setWho] = useState<Who | null>(null);
  const [parts, setParts] = useState<Part[]>([]);
  const [sent, setSent] = useState(false);
  const [acked, setAcked] = useState(false);
  const [note, setNote] = useState('');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const sealed = seal.status === 'done' ? seal : null;
  const done: Record<Stage, boolean> = { seal: !!sealed, prove: proved, help: sent };

  const go = (s: Stage) => {
    if (s === 'help' && sealed) setProved(true);
    setStage(s);
  };
  const doSeal = async () => {
    setSeal({ status: 'busy' });
    try {
      const bytes = await (await fetch(SHOT.picture!)).arrayBuffer(); // the bundled demo picture, read locally
      setSeal({ status: 'done', hash: await sha256Hex(bytes), at: new Date() });
      setNote(t('demo.seal.sealed'));
    } catch {
      setSeal({ status: 'error' });
    }
  };
  const send = () => {
    setSent(true);
    timer.current = window.setTimeout(() => setAcked(true), reduced ? 0 : ACK_MS);
  };
  const notNow = () => {
    setWho(null);
    setParts([]);
    setNote(t('demo.help.notNowDone'));
  };
  const reset = () => {
    window.clearTimeout(timer.current);
    setStage('seal'); setSeal({ status: 'idle' }); setProved(false);
    setWho(null); setParts([]); setSent(false); setAcked(false);
    setNote(t('demo.resetDone'));
  };

  const whoName = who ? t(`demo.help.${who}`) : '';
  const fade = reduced ? {} : { initial: { opacity: 0, y: 4 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2 } };
  const needSeal = (key: string) => (
    <div className="flex flex-col items-start gap-3 py-2">
      <p className="text-base text-ink">{t(key)}</p>
      <Button variant="secondary" onClick={() => go('seal')}>{t('demo.prove.go')}</Button>
    </div>
  );

  return (
    <section data-preview="case" aria-labelledby="demo-title" className="flex flex-col rounded-[20px] border border-line bg-surface shadow-soft">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-3 md:px-6">
        <StatusBadge tone="info">{t('demo.label')}</StatusBadge>
        <h2 id="demo-title" className="flex-1 font-display text-lg font-semibold text-ink md:text-xl">{t('demo.title')}</h2>
        <Button variant="ghost" onClick={reset} data-demo="reset" className="px-3">
          <RotateCcw aria-hidden size={16} />{t('demo.reset')}
        </Button>
      </header>

      <Tabs.Root value={stage} onValueChange={(v) => go(v as Stage)} className="flex flex-col">
        <Tabs.List aria-label={t('demo.stages')} className="grid grid-cols-3 gap-2 px-5 pt-4 md:px-6">
          {STAGES.map((s, i) => {
            const state = done[s] ? 'done' : stage === s ? 'here' : 'next';
            return (
              <Tabs.Trigger
                key={s}
                value={s}
                data-stage={s}
                className={cx(
                  'flex min-h-16 flex-col items-start gap-1 rounded-input border px-3 py-2 text-left transition-colors',
                  stage === s ? 'border-primary bg-primary-soft' : 'border-line bg-surface hover:bg-primary-faint',
                )}
              >
                <span className="flex flex-col items-start gap-1 font-semibold leading-snug text-ink sm:flex-row sm:items-center sm:gap-2">
                  <span
                    aria-hidden="true"
                    className={cx(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm',
                      done[s] ? 'border border-primary bg-primary-soft text-primary' : stage === s ? 'border-2 border-primary text-primary' : 'border border-edge text-muted',
                    )}
                  >
                    {done[s] ? <Check size={14} strokeWidth={3} /> : i + 1}
                  </span>
                  {t(`demo.stage.${s}`)}
                </span>
                <span className={cx('text-sm', stage === s ? 'font-semibold text-primary' : 'text-muted')}>{t(`demo.state.${state}`)}</span>
              </Tabs.Trigger>
            );
          })}
        </Tabs.List>

        <Tabs.Content value="seal" className="px-5 py-5 md:px-6">
          <motion.div {...fade} className="flex flex-col gap-4">
            <p className="max-w-read text-base text-muted">{t('demo.seal.intro')}</p>
            <div className="grid gap-5 sm:grid-cols-[7rem_minmax(0,1fr)]">
              <figure className="flex flex-col gap-2">
                <div className="relative w-28 overflow-hidden rounded-input border border-line">
                  <img src={SHOT.picture} alt={t('demo.seal.thumb')} width={270} height={480} className="block h-auto w-full" />
                </div>
                <figcaption className="flex items-center gap-1.5 text-sm text-ink">
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-coral" />
                  {t('demo.seal.start')}
                </figcaption>
              </figure>
              <div className="flex min-w-0 flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="flex min-w-0 items-center gap-2 break-all font-semibold text-ink"><FileImage aria-hidden size={18} className="shrink-0 text-muted" />{t('demo.seal.file')}</p>
                  {sealed ? (
                    <SoftButton onClick={() => go('prove')}>{t('demo.seal.next')}<ArrowRight aria-hidden size={18} /></SoftButton>
                  ) : (
                    <SoftButton onClick={() => void doSeal()} disabled={seal.status === 'busy'}><Lock aria-hidden size={18} />{t('demo.seal.action')}</SoftButton>
                  )}
                </div>
                <dl className="divide-y divide-line border-y border-line">
                  <Row label={t('demo.seal.where')}>{t('demo.seal.whereValue', { account: SHOT.context.account })}</Row>
                  <Row label={t('demo.seal.link')}>{bare(SHOT.context.url)}</Row>
                  <Row label={t('demo.seal.first')}>{SHOT.context.firstSeenAt ? date(SHOT.context.firstSeenAt, lang) : ''}</Row>
                  <Row label={t('demo.seal.fp')}>
                    {sealed ? (
                      <span className="flex flex-col">
                        <code data-demo="hash" title={sealed.hash} className="font-mono text-sm tabular-nums text-ink">{short(sealed.hash)}</code>
                        <span className="text-sm text-muted">{t('demo.seal.sealedAt', { time: time(sealed.at, lang) })}</span>
                      </span>
                    ) : (
                      <span className="text-muted">{t(seal.status === 'busy' ? 'demo.seal.sealing' : 'demo.seal.notYet')}</span>
                    )}
                  </Row>
                </dl>
                <p className="flex items-center gap-2 text-sm text-ink"><Smartphone aria-hidden size={16} className="shrink-0 text-primary" />{t('demo.seal.local')}</p>
                {seal.status === 'error' && <p role="alert" className="text-base text-danger">{t('demo.seal.error')}</p>}
              </div>
            </div>
          </motion.div>
        </Tabs.Content>

        <Tabs.Content value="prove" className="px-5 py-5 md:px-6">
          <motion.div {...fade} className="flex flex-col gap-4">
            {!sealed ? needSeal('demo.prove.first') : (
              <>
                <p className="max-w-read text-base text-muted">{t('demo.prove.intro')}</p>
                <div className="rounded-input border border-line bg-paper p-4">
                  <p className="pb-2 text-sm font-semibold text-muted">{t('demo.prove.pack')}</p>
                  <p className="font-semibold text-ink">{t('demo.prove.item')}</p>
                  <dl className="divide-y divide-line">
                    <Row label={t('demo.seal.fp')}><code className="font-mono text-sm text-ink">{short(sealed.hash)}</code></Row>
                    <Row label={t('demo.prove.sealed')}>{t('demo.prove.when', { date: date(sealed.at, lang), time: time(sealed.at, lang) })}</Row>
                    <Row label={t('demo.prove.context')}>{t('demo.prove.contextValue')}</Row>
                    <Row label={t('demo.seal.link')}>{bare(SHOT.context.url)}</Row>
                    <Row label={t('demo.prove.receipt')}>{t('demo.prove.receiptValue')}</Row>
                  </dl>
                </div>
                <p className="max-w-read border-l-2 border-primary pl-3 text-base text-ink">{t('demo.prove.explain')}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <SoftButton onClick={() => go('help')}>{t('demo.prove.next')}<ArrowRight aria-hidden size={18} /></SoftButton>
                  <Link to="/demo" className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline">{t('demo.prove.print')}</Link>
                  <span className="text-sm text-muted">{t('demo.prove.printNote')}</span>
                </div>
              </>
            )}
          </motion.div>
        </Tabs.Content>

        <Tabs.Content value="help" className="px-5 py-5 md:px-6">
          <motion.div {...fade} className="flex flex-col gap-4">
            {!sealed ? needSeal('demo.help.first') : !sent ? (
              <>
                <p className="max-w-read text-base text-muted">{t('demo.help.intro')}</p>
                <div className="flex flex-col gap-2">
                  <p className="font-semibold text-ink">{t('demo.help.who')}</p>
                  <ChoiceChips<Who>
                    label={t('demo.help.who')}
                    value={who}
                    onChange={setWho}
                    options={[{ value: 'pcsw', label: t('demo.help.pcsw') }, { value: 'nlaso', label: t('demo.help.nlaso') }]}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <p className="font-semibold text-ink">{t('demo.help.what')}</p>
                  <ChoiceChips<Part>
                    multiple
                    label={t('demo.help.what')}
                    value={parts}
                    onChange={setParts}
                    options={(['fps', 'links', 'steps'] as const).map((p) => ({ value: p, label: t(`demo.help.${p}`) }))}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <SoftButton onClick={send} disabled={!who || parts.length === 0}>{t('demo.help.send')}</SoftButton>
                  <Button variant="ghost" onClick={notNow}>{t('notNow', { ns: 'core' })}</Button>
                </div>
                {(!who || parts.length === 0) && <p className="text-sm text-muted">{t('demo.help.hint')}</p>}
              </>
            ) : (
              <>
                <h3 className="font-semibold text-ink">{t('demo.help.timeline')}</h3>
                <ol data-demo="timeline" className="flex flex-col">
                  {[
                    { id: 't1', at: time(sealed.at, lang) },
                    { id: 't2' },
                    { id: 't3', body: 't3body' },
                    ...(acked ? [{ id: 't4', body: 't4body', simulated: true }] : []),
                    { id: 't5', body: 't5body', next: true },
                  ].map((e, i, all) => (
                    <li key={e.id} data-event={e.id} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3">
                      <span aria-hidden="true" className="relative flex justify-center">
                        {i < all.length - 1 && <span className="absolute bottom-0 top-6 w-px bg-line" />}
                        <span className={cx('relative mt-1 flex h-5 w-5 items-center justify-center rounded-full', 'next' in e ? 'border-2 border-edge bg-surface' : 'border border-primary bg-primary-soft text-primary')}>
                          {!('next' in e) && <Check size={12} strokeWidth={3} />}
                        </span>
                      </span>
                      <div className={cx('flex flex-col', i < all.length - 1 && 'pb-4')}>
                        <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                          {t(`demo.help.${e.id}`, { who: whoName })}
                          {'simulated' in e && <SimulatedBadge />}
                          {'at' in e && <span className="text-sm font-normal tabular-nums text-muted">{e.at}</span>}
                        </p>
                        {'body' in e && e.body && <p className="text-sm text-muted">{t(`demo.help.${e.body}`)}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
                <div><Button variant="secondary" onClick={reset}><RotateCcw aria-hidden size={16} />{t('demo.help.again')}</Button></div>
              </>
            )}
          </motion.div>
        </Tabs.Content>
      </Tabs.Root>

      <p className="border-t border-line px-5 py-3 text-sm text-muted md:px-6">{t('demo.foot')}</p>
      <p aria-live="polite" className="sr-only">{note}</p>
    </section>
  );
}
