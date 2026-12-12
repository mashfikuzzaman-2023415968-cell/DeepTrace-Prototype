import { Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { ScenarioId } from '@/core/contracts';
import { DEMO_PIN } from '@/core/demo/seed';
import { SCENARIOS } from '@/core/demo/scenarios';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { Accordion, Button, Card, Dialog, PageHeader, num } from '@/core/ui';
import { BEATS, code, SELECTED, type Step } from '../lib/beats';
import { launch } from '../lib/launch';

const IDS = Object.keys(SCENARIOS) as ScenarioId[];
const CHECKS = ['build', 'ribbon', 'network', 'zoom', 'video'] as const;

/** /demo: the presenter's launcher (spec 10.3). One click loads a fictional scenario and opens the beat's screen. */
export default function DemoPage() {
  const { t } = useTranslation(['demo', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const toast = useUi((s) => s.toast);
  const [busy, setBusy] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  // A client-side route change keeps the vault unlocked; a full page load would lock it again.
  const running = useRef(false); // a ref, so `go` (and the key listener) stays stable while busy changes
  const go = useCallback(async (key: string, step: Step) => {
    if (running.current) return;
    running.current = true;
    setBusy(key);
    try {
      navigate(await launch(step));
    } catch {
      toast(t('scenarios.failed'), 'error');
    } finally {
      // always clear: Back pressed before the next screen appears returns to this same launcher, still mounted
      running.current = false;
      setBusy(null);
    }
  }, [navigate, toast, t]);

  // Keys 1 to 7 start a beat's first step (cut line: drop this effect if time runs out).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || el?.closest('input, textarea, [contenteditable="true"], [role="dialog"], [role="alertdialog"]')) return; // never behind the Reset dialog
      const beat = BEATS.find((b) => String(b.n) === e.key);
      if (beat) void go(`b${beat.n}-0`, beat.steps[0]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const reset = async () => {
    await caseStore.wipeAll();
    setResetOpen(false);
    toast(t('reset.done'), 'success');
  };

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 pb-16 pt-6 md:px-8">
      <PageHeader title={t('title')} subtitle={t('subtitle')} />

      <section aria-labelledby="selected" className="flex flex-col gap-3" data-testid="demo-selected">
        <h2 id="selected" className="font-display text-2xl font-semibold">{t('selected.title')}</h2>
        <p className="text-base text-muted">{t('selected.body')}</p>
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {SELECTED.map((s, i) => {
            const key = `sel-${i}`;
            return (
              <li key={key}>
                <Button variant={i === 0 ? 'primary' : 'secondary'} block disabled={busy !== null} data-step={key} onClick={() => void go(key, s)}>
                  <Play aria-hidden size={16} />
                  <span className="flex flex-col items-center">
                    <span>{num(i + 1, lang)} · {t(`selected.s${i + 1}`)}</span>
                    <code className="whitespace-nowrap text-sm">{s.route}</code>
                  </span>
                  {busy === key && <span className="sr-only">{t('scenarios.loading')}</span>}
                </Button>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="beats" className="flex flex-col gap-3">
        <h2 id="beats" className="font-display text-2xl font-semibold">{t('beats.title')}</h2>
        <p className="hidden text-sm text-muted md:block">{t('beats.keys')}</p>
        <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {BEATS.map((b) => (
            <li key={b.n}>
              <Card data-beat={b.n} className="flex h-full flex-col gap-2">
                <div className="flex items-start gap-3">
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-semibold text-paper">
                    {num(b.n, lang)}
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <h3 className="font-ui text-base font-semibold text-ink">{t(`beat.${b.n}.point`)}</h3>
                    <p className="text-sm text-muted">{t(`beat.${b.n}.show`)}</p>
                  </div>
                </div>
                <div className="mt-auto flex flex-col gap-2 pt-2">
                  {b.steps.map((s, i) => {
                    const key = `b${b.n}-${i}`;
                    return (
                      <Button key={key} variant={i === 0 ? 'primary' : 'secondary'} block disabled={busy !== null}
                        data-step={key} onClick={() => void go(key, s)}>
                        <Play aria-hidden size={16} />
                        <span className="flex flex-col items-center">
                          <span>{[i > 0 && t('beats.then'), s.scenario && code(s.scenario)].filter(Boolean).join(' · ')}</span>
                          <code className="whitespace-nowrap text-sm">{s.route}</code>
                        </span>
                        {busy === key && <span className="sr-only">{t('scenarios.loading')}</span>}
                      </Button>
                    );
                  })}
                </div>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="scenarios" className="flex flex-col gap-3">
        <h2 id="scenarios" className="font-display text-2xl font-semibold">{t('scenarios.title')}</h2>
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {IDS.map((id) => {
            const s = SCENARIOS[id];
            const key = `load-${id}`;
            return (
              <li key={id}>
                <Card data-scenario={id} className="flex h-full flex-col gap-2">
                  <p className="font-ui text-sm font-semibold text-accent-ink">{code(id)}</p>
                  <h3 className="font-display text-xl font-semibold text-ink">
                    {t('scenarios.persona', { name: s.persona.name, age: num(s.persona.age, lang) })}
                  </h3>
                  <p className="text-base text-ink">{t(`s.${id}.story`)}</p>
                  <p className="text-sm text-muted">{t(`s.${id}.show`)}</p>
                  <p className="text-sm text-muted">{t('scenarios.opens')} <code className="break-all">{s.opensAt}</code></p>
                  <div className="mt-auto pt-2">
                    <Button block disabled={busy !== null} onClick={() => void go(key, { scenario: id, route: s.opensAt })}>
                      {busy === key ? t('scenarios.loading') : t('scenarios.load')}
                    </Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Accordion items={[{
          value: 'check',
          title: t('check.title'),
          body: <ul className="flex list-disc flex-col gap-1 pl-5 text-base">{CHECKS.map((c) => <li key={c}>{t(`check.${c}`)}</li>)}</ul>,
        }]} />
        <Card className="flex flex-col items-start gap-3">
          <p className="text-base">{t('reset.pin')} <strong className="font-ui">{DEMO_PIN}</strong></p>
          <Button variant="danger" onClick={() => setResetOpen(true)} disabled={busy !== null}>
            <RotateCcw aria-hidden size={16} />{t('reset.button')}
          </Button>
        </Card>
      </section>

      <Dialog open={resetOpen} onOpenChange={setResetOpen} alert title={t('reset.title')} description={t('reset.body')}
        footer={<>
          <Button variant="secondary" onClick={() => setResetOpen(false)}>{t('core:cancel')}</Button>
          <Button variant="danger" onClick={() => void reset()}>{t('reset.confirm')}</Button>
        </>} />
    </main>
  );
}
