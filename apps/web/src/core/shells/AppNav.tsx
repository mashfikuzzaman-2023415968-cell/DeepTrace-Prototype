// The laptop sidebar (1024 px and wider, only after the PIN): the case, the three stages with their screens, and
// the guide, helplines, privacy and lock at the bottom. Phones keep the hub as their navigation.
// Quiet Dawn (redesign brief 8): Twilight Indigo depth, a restrained coral rule on the current screen, collapsible to
// icons (remembered on this device; every link keeps its spoken name and shows a tooltip). No brand: this is /app.
import { ChevronRight, Lock, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { JamdaniLattice } from '../graphics/motifs';
import { caseStore, session } from '../store';
import { cx, Tooltip } from '../ui';
import { ICONS, NAV_NS, navItem, STAGES, type NavItem } from './nav';

const KEY = 'dt.nav'; // "min" when collapsed; a layout preference only, never case data
const row = 'group relative flex min-h-11 items-center gap-3 rounded-xl py-2 text-[15px] transition-colors duration-150';

/** One link: icon, label, a chevron that slides in on hover; the current screen gets a coral rule and a lighter fill. */
function Item({ item, end, min }: { item: NavItem; end?: boolean; min: boolean }) {
  const { t } = useTranslation(NAV_NS);
  const Icon = ICONS[item.icon];
  const label = t(item.label);
  const link = (describedBy?: string) => (
    <NavLink
      to={item.route}
      end={end}
      aria-describedby={describedBy}
      className={({ isActive }) =>
        cx(row, min ? 'justify-center px-0' : 'px-3', isActive ? 'bg-surface/10 font-semibold text-surface' : 'text-periwinkle hover:bg-surface/5 hover:text-surface')}
    >
      {({ isActive }) => (
        <>
          {isActive && <span aria-hidden className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-coral" />}
          {Icon && <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110" />}
          <span className={cx('flex-1 leading-snug', min && 'sr-only')}>{label}</span>
          {!min && <ChevronRight aria-hidden="true" className="h-4 w-4 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-60" />}
        </>
      )}
    </NavLink>
  );
  return min ? <Tooltip content={label} className="w-full">{() => link()}</Tooltip> : link();
}

/** The sidebar. Reads the case code once: the shell drops the sidebar on every way the case can change (intake,
 * lock, delete-all), so it is fresh each time it appears. */
export function AppNav() {
  // never suspend: the sidebar's 10 namespaces must not hold back the page; render nothing until they are in
  const { t, ready } = useTranslation(NAV_NS, { useSuspense: false });
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [code, setCode] = useState<string>();
  const [min, setMin] = useState(() => localStorage.getItem(KEY) === 'min');
  useEffect(() => {
    let live = true;
    caseStore.getActiveCase().then((c) => live && setCode(c?.code)).catch(() => undefined); // locked: no code
    return () => { live = false; };
  }, []);
  const toggle = () => setMin((was) => {
    if (was) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'min');
    return !was;
  });

  const lock = () => {
    session.lock();
    navigate('/app/unlock', { replace: true });
  };
  const home = navItem('/app/home');
  const services = navItem('/app/services');
  const privacy = navItem('/app/privacy');
  const plain = cx(row, min ? 'justify-center px-0' : 'px-3', 'text-periwinkle hover:bg-surface/5 hover:text-surface');

  if (!ready) return null;
  return (
    <nav
      aria-label={t('core:nav.label')}
      className={cx(
        'sticky top-0 z-30 hidden h-dvh shrink-0 flex-col gap-3 overflow-y-auto overflow-x-hidden bg-indigo pb-3 pt-4 text-surface transition-[width] duration-300 ease-dawn lg:flex',
        min ? 'w-20 px-2' : 'w-72 px-4',
      )}
    >
      <JamdaniLattice tone="periwinkle" className="pointer-events-none absolute inset-x-0 top-0 h-40 w-full opacity-[0.12] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className={cx('relative flex items-start gap-2', min ? 'flex-col items-center px-0' : 'justify-between px-3')}>
        {!min && (
          <div className="min-w-0">
            <p className="font-display text-lg font-bold text-surface">{t('core:nav.case')}</p>
            {code && <p className="font-mono text-sm tracking-wide text-periwinkle">{code}</p>}
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!min}
          aria-label={t(min ? 'core:nav.expand' : 'core:nav.collapse')}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-periwinkle transition-colors hover:bg-surface/10 hover:text-surface"
        >
          {min ? <PanelLeftOpen aria-hidden className="h-5 w-5" /> : <PanelLeftClose aria-hidden className="h-5 w-5" />}
        </button>
      </div>

      {home && <Item item={home} end min={min} />}

      {STAGES.map((s, i) => (
        <div key={s.id} className="relative flex flex-col gap-0.5">
          <p className={cx('flex items-center gap-2 pb-0.5 pt-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-periwinkle', min ? 'justify-center px-0' : 'px-3')}>
            <span className="grid h-5 w-5 place-items-center rounded-md bg-surface/10 text-[11px] text-surface">{i + 1}</span>
            <span className={cx(min && 'sr-only')}>{t(`core:nav.stage.${s.id}`)}</span>
          </p>
          {s.routes.map((r) => navItem(r)).filter((x): x is NavItem => !!x).map((x) => <Item key={x.route} item={x} min={min} />)}
        </div>
      ))}

      <div className="relative mt-auto flex flex-col gap-0.5 border-t border-surface/10 pt-3">
        <Link to={{ pathname, hash: 'guide' }} className={plain}>
          <ICONS.BookOpen aria-hidden="true" className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110" />
          <span className={cx('flex-1', min && 'sr-only')}>{t('core:nav.guide')}</span>
        </Link>
        {services && <Item item={services} min={min} />}
        {privacy && <Item item={privacy} min={min} />}
        <button type="button" onClick={lock} className={plain}>
          <Lock aria-hidden="true" className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110" />
          <span className={cx('flex-1 text-left', min && 'sr-only')}>{t('core:nav.lock')}</span>
        </button>
      </div>
    </nav>
  );
}
