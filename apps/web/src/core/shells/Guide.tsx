// "How this works": the app in three stages, what stays on the phone, and how to leave fast. Opens over any app
// screen when the address ends in #guide (the sidebar and the hub link there), so it needs no route of its own.
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Sheet } from '../ui';
import { ICONS, NAV_NS, navItem, STAGES, type NavItem } from './nav';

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
          <li key={s.id} className="flex gap-4 rounded-card border border-line p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary font-semibold text-surface">{i + 1}</span>
            <div className="flex flex-col gap-2">
              <p className="font-display text-lg font-semibold text-ink">{t(`core:nav.stage.${s.id}`)}</p>
              <p className="text-muted">{t(`core:guide.${s.id}`)}</p>
              <ul className="flex flex-wrap gap-2 pt-1">
                {s.routes.map((r) => navItem(r)).filter((x): x is NavItem => !!x).map((x) => {
                  const Icon = ICONS[x.icon];
                  return (
                    <li key={x.route} className="flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-sm text-ink">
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
      <div className="flex flex-col gap-1 rounded-card bg-primary-soft p-4">
        <p className="font-semibold text-primary">{t('core:guide.safeTitle')}</p>
        <p className="text-ink">{t('core:guide.safe')}</p>
      </div>
    </Sheet>
  );
}
