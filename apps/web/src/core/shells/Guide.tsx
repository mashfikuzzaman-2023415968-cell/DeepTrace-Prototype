// "How this works": the app in three stages, what stays on the phone, and how to leave fast. Opens over any app
// screen when the address ends in #guide (the sidebar and the hub link there), so it needs no route of its own.
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Horizon, SanctuaryLayers, TraceFragments } from '../graphics/motifs';
import { Button, cx, Sheet } from '../ui';
import { ICONS, NAV_NS, navItem, STAGES, type NavItem, type StageId } from './nav';

// Each stage has its motif (redesign brief 5): layers protect, fragments align into proof, the horizon opens onto help.
const STAGE_TONE: Record<StageId, string> = { seal: 'border-porcelain bg-silver', prove: 'border-lilac bg-[color-mix(in_srgb,var(--lilac)_40%,var(--surface))]', help: 'border-peach bg-[color-mix(in_srgb,var(--peach)_35%,var(--surface))]' };
const STAGE_ART: Record<StageId, ReactNode> = {
  seal: <SanctuaryLayers document={false} className="h-full w-full" />,
  prove: <TraceFragments aligned count={9} className="h-full w-full" />,
  help: <Horizon lit className="h-full w-full" />,
};

/** The guide sheet; mounted once in the app shell. */
export function Guide() {
  // never suspend: the sidebar's 10 namespaces must not hold back the page; render nothing until they are in
  const { t, ready } = useTranslation(NAV_NS, { useSuspense: false });
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const close = () => navigate(pathname, { replace: true });

  if (!ready) return null;
  return (
    <Sheet
      open={hash === '#guide'}
      onOpenChange={(o) => !o && close()}
      title={t('core:guide.title')}
      description={t('core:guide.intro')}
      footer={<Button block onClick={() => navigate('/app/home', { replace: true })}>{t('core:guide.start')}</Button>}
    >
      <ol className="flex flex-col gap-4">
        {STAGES.map((s, i) => (
          <li key={s.id} className={cx('relative flex gap-4 overflow-hidden rounded-card border p-4', STAGE_TONE[s.id])}>
            <span aria-hidden className="pointer-events-none absolute -right-3 -top-3 h-20 w-20 opacity-60">{STAGE_ART[s.id]}</span>
            <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary font-semibold text-surface">{i + 1}</span>
            <div className="relative flex flex-col gap-2 pr-10">
              <p className="font-display text-lg font-semibold text-ink">{t(`core:nav.stage.${s.id}`)}</p>
              <p className="text-muted">{t(`core:guide.${s.id}`)}</p>
              <ul className="flex flex-wrap gap-2 pt-1">
                {s.routes.map((r) => navItem(r)).filter((x): x is NavItem => !!x).map((x) => {
                  const Icon = ICONS[x.icon];
                  return (
                    <li key={x.route} className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-sm text-ink shadow-soft">
                      {Icon && <Icon aria-hidden="true" className="h-3.5 w-3.5" />}
                      {t(x.label)}
                    </li>
                  );
                })}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex flex-col gap-1 rounded-card border border-porcelain bg-silver p-4">
        <p className="font-semibold text-primary">{t('core:guide.safeTitle')}</p>
        <p className="text-ink">{t('core:guide.safe')}</p>
      </div>
    </Sheet>
  );
}
