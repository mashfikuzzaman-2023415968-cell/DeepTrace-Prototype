// Section 13, footer: helplines as tel: links (ASCII digits in the href, the reader's digits on screen) [12],
// links, the prototype note and team, and the photo credits read from credits.json (empty today: SVG only).
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import credits from '../credits.json';
import { HelplineList } from './HelplineList';
import { Wordmark } from './Wordmark';

/** One photo credit (T-CREDITS checks every file in public/home has one). */
export interface Credit { file: string; title: string; author: string; licence: string; source_url: string }
const CREDITS = credits as Credit[];

/** The site footer on night. */
export function SiteFooter() {
  const { t } = useTranslation('home');
  const head = 'pb-3 font-ui text-sm font-semibold text-accent';
  const link = 'inline-flex min-h-11 items-center text-surface underline-offset-4 hover:underline';
  return (
    <footer id="footer" data-section="footer" className="mt-14 bg-night text-surface">
      <div className="mx-auto grid max-w-site gap-10 px-4 py-14 md:grid-cols-2 md:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <h2 className={head}>{t('footer.helplines')}</h2>
          <HelplineList />
        </div>
        <div>
          <h2 className={head}>{t('footer.links')}</h2>
          <ul>
            <li><Link to="/help" className={link}>{t('footer.help')}</Link></li>
            <li><Link to="/app" className={link}>{t('nav.start')}</Link></li>
            <li><Link to="/demo" className={`${link} text-sm text-night-muted`}>{t('footer.presenter')}</Link></li>
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className={head}>{t('footer.about')}</h2>
          <p className="text-sm text-night-muted">{t('footer.prototype')}</p>
          <p className="text-sm text-surface">{t('footer.team')}</p>
          <p className="pt-2 text-sm text-night-muted">{t('footer.sourcesNote')}</p>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className={head}>{t('footer.credits')}</h2>
          {CREDITS.length === 0 ? (
            <p className="text-sm text-night-muted">{t('footer.noPhotos')}</p>
          ) : (
            <ul data-credits className="flex flex-col gap-1 text-sm text-night-muted">
              {CREDITS.map((c) => (
                <li key={c.file}>
                  <a href={c.source_url} rel="noreferrer" className="underline">{c.title}</a>
                  {' · '}{c.author}{' · '}{c.licence}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="mx-auto flex max-w-site items-center justify-between gap-4 border-t border-night-muted px-4 py-4 md:px-6 lg:px-8">
        <Wordmark onNight />
      </div>
    </footer>
  );
}
