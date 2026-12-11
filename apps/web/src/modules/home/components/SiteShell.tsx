// The public product shell: a quiet sidebar on laptops (1024 px and wider), a compact top bar everywhere, and a menu
// sheet on phones and tablets. Every page sets its own tab title. Exit is in the top bar at every width.
import { ArrowRight, LifeBuoy, Menu, Presentation } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router-dom';
import { quickExit } from '@/core/shells/QuickExit';
import { Button, cx, LanguageToggle, Sheet } from '@/core/ui';
import { PAGES } from '../content';
import { ButtonLink } from './ButtonLink';
import { SiteFooter } from './SiteFooter';
import { Wordmark } from './Wordmark';

/** The page links. `onPick` closes the phone menu after a choice. */
function PageLinks({ onPick }: { onPick?: () => void }) {
  const { t } = useTranslation('home');
  return (
    <ul className="flex flex-col gap-0.5">
      {PAGES.map((p) => (
        <li key={p.id}>
          <NavLink
            to={p.path}
            end
            onClick={onPick}
            data-nav={p.id}
            className={({ isActive }) => cx(
              'relative flex min-h-11 items-center rounded-input px-3 text-base transition-colors',
              isActive
                ? 'bg-primary-soft font-semibold text-primary before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary'
                : 'text-ink hover:bg-primary-faint',
            )}
          >
            {t(`nav.${p.id}`)}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/** Help and the presenter launcher, below the page links. */
function SideLinks({ onPick }: { onPick?: () => void }) {
  const { t } = useTranslation('home');
  const row = 'flex min-h-11 items-center gap-3 rounded-input px-3 text-base text-ink hover:bg-primary-faint';
  return (
    <ul className="flex flex-col gap-0.5 border-t border-line pt-3">
      <li><Link to="/help" onClick={onPick} className={row}><LifeBuoy aria-hidden size={18} className="text-primary" />{t('nav.help')}</Link></li>
      <li><Link to="/demo" onClick={onPick} className={cx(row, 'text-muted')}><Presentation aria-hidden size={18} />{t('nav.demo')}</Link></li>
    </ul>
  );
}

/** Props: the page's title (tab title) and its content. */
export interface SiteShellProps { title: string; children: ReactNode }

/** Wraps every public page. */
export function SiteShell({ title, children }: SiteShellProps) {
  const { t } = useTranslation('home');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // PublicShell sets "DeepTrace" in its own effect, which runs after this page's on first load: set ours a frame later.
    const id = requestAnimationFrame(() => { document.title = `${title} · ${t('brand')}`; });
    return () => cancelAnimationFrame(id);
  }, [title, t]);

  return (
    <div className="flex min-h-svh bg-paper">
      <aside className="sticky top-0 hidden h-svh self-start w-64 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line bg-surface px-4 py-5 lg:flex">
        <div className="px-2"><Wordmark /></div>
        <nav aria-label={t('nav.main')} className="flex flex-col gap-4">
          <PageLinks />
          <SideLinks />
        </nav>
        <div className="mt-auto flex flex-col gap-3 px-1">
          <LanguageToggle className="self-start" />
          <ButtonLink to="/app" block>{t('nav.start')}</ButtonLink>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header data-section="nav" className="sticky top-0 z-40 border-b border-line bg-paper">
          <div className="flex min-h-14 items-center gap-2 px-4 md:px-6 lg:px-10">
            <div className="lg:hidden"><Wordmark /></div>
            <div className="ml-auto flex items-center gap-2">
              <LanguageToggle className="hidden md:inline-flex lg:hidden" />
              <ButtonLink to="/app" className="hidden md:inline-flex lg:hidden">{t('nav.start')}</ButtonLink>
              <ButtonLink to="/help" look="outline" className="hidden lg:inline-flex">{t('nav.help')}</ButtonLink>
              <Button variant="ink" onClick={quickExit} className="px-4">{t('exit', { ns: 'core' })}</Button>
              <Button variant="secondary" aria-label={t('nav.menu')} onClick={() => setOpen(true)} className="px-0 lg:hidden">
                <Menu aria-hidden size={22} />
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>

      <Sheet open={open} onOpenChange={setOpen} title={t('nav.pages')}>
        <nav aria-label={t('nav.main')} className="flex flex-col gap-3">
          <PageLinks onPick={() => setOpen(false)} />
          <SideLinks onPick={() => setOpen(false)} />
        </nav>
        <LanguageToggle className="self-start md:hidden" />
        <ButtonLink to="/app" block onClick={() => setOpen(false)}>{t('nav.start')}<ArrowRight aria-hidden size={18} /></ButtonLink>
      </Sheet>
    </div>
  );
}

/** The top of a page: a short kicker, the page's only h1 and an intro paragraph. */
export function PageIntro({ kicker, title, intro, children }: { kicker?: string; title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {kicker && <p className="text-base font-semibold text-primary">{kicker}</p>}
      <h1 id="page-title" className="font-display text-[32px] font-bold leading-[1.1] text-ink md:text-[44px] xl:text-[52px]">{title}</h1>
      {intro && <p className="max-w-read text-lg text-muted md:text-xl">{intro}</p>}
      {children}
    </div>
  );
}
