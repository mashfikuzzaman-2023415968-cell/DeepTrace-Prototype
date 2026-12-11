// The laptop sidebar (1024 px and wider, only after the PIN): the case, the three stages with their screens, and
// the guide, helplines, privacy and lock at the bottom. Phones keep the hub as their navigation.
import { motion, useReducedMotion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { caseStore, session } from '../store';
import { cx } from '../ui';
import { ICONS, NAV_NS, navItem, STAGES, type NavItem } from './nav';

const row = 'group flex min-h-11 items-center py-2 gap-3 rounded-[10px] px-3 text-[15px] transition-colors duration-150';

/** One link: icon and label. The current screen's tint is one shared element that slides between rows. */
function Item({ item, end }: { item: NavItem; end?: boolean }) {
  const { t } = useTranslation(NAV_NS);
  const reduced = useReducedMotion();
  const Icon = ICONS[item.icon];
  return (
    <NavLink
      to={item.route}
      end={end}
      className={({ isActive }) =>
        cx(row, 'relative', isActive ? 'font-semibold text-primary' : 'text-ink hover:bg-primary-faint hover:text-primary')}
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="app-nav-active"
              aria-hidden="true"
              className="absolute inset-0 rounded-[10px] bg-primary-soft"
              transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
            />
          )}
          {Icon && <Icon aria-hidden="true" className="relative h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none" />}
          <span className="relative flex-1 leading-snug">{t(item.label)}</span>
        </>
      )}
    </NavLink>
  );
}

/** The sidebar. Reads the case code once: the shell drops the sidebar on every way the case can change (intake,
 * lock, delete-all), so it is fresh each time it appears. */
export function AppNav() {
  // never suspend: the sidebar's 10 namespaces must not hold back the page; render nothing until they are in
  const { t, ready } = useTranslation(NAV_NS, { useSuspense: false });
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [code, setCode] = useState<string>();
  useEffect(() => {
    let live = true;
    caseStore.getActiveCase().then((c) => live && setCode(c?.code)).catch(() => undefined); // locked: no code
    return () => { live = false; };
  }, []);

  const lock = () => {
    session.lock();
    navigate('/app/unlock', { replace: true });
  };
  const home = navItem('/app/home');
  const services = navItem('/app/services');
  const privacy = navItem('/app/privacy');

  if (!ready) return null;
  return (
    <nav
      aria-label={t('core:nav.label')}
      className="sticky top-0 hidden h-dvh w-80 shrink-0 flex-col gap-3 overflow-y-auto border-r border-line bg-surface px-4 pb-3 pt-4 lg:flex"
    >
      <div className="px-3">
        <p className="font-display text-lg font-semibold text-ink">{t('core:nav.case')}</p>
        {code && <p className="text-sm tabular-nums text-muted">{code}</p>}
      </div>

      {home && <Item item={home} end />}

      {STAGES.map((s, i) => (
        <div key={s.id} className="flex flex-col gap-0.5">
          <p className="flex items-center gap-2 px-3 pb-0.5 pt-1 text-sm font-semibold text-ink">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-primary text-[11px] text-surface">{i + 1}</span>
            {t(`core:nav.stage.${s.id}`)}
          </p>
          {s.routes.map((r) => navItem(r)).filter((x): x is NavItem => !!x).map((x) => <Item key={x.route} item={x} />)}
        </div>
      ))}

      <div className="mt-auto flex flex-col gap-0.5 border-t border-line pt-3">
        <Link to={{ pathname, hash: 'guide' }} className={cx(row, 'text-ink hover:bg-primary-faint')}>
          <ICONS.BookOpen aria-hidden="true" className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110" />
          <span className="flex-1">{t('core:nav.guide')}</span>
        </Link>
        {services && <Item item={services} />}
        {privacy && <Item item={privacy} />}
        <button type="button" onClick={lock} className={cx(row, 'text-ink hover:bg-primary-faint')}>
          <Lock aria-hidden="true" className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110" />
          <span className="flex-1 text-left">{t('core:nav.lock')}</span>
        </button>
      </div>
    </nav>
  );
}
