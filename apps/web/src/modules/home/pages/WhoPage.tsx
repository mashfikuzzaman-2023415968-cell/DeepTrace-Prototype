// `/who-it-serves`: three situations, each with a first step, then the people who help. No gendered words, no names.
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { ButtonLink } from '../components/ButtonLink';
import { PAGE } from '../components/layout';
import { Section } from '../components/Section';
import { PageIntro, SiteShell } from '../components/SiteShell';
import { Source } from '../components/Source';
import { AUDIENCES, UNIVERSITIES_WITH_COMMITTEES } from '../content';

/** Each situation: its first step, a second link, and the source of the law it leans on. */
const SITUATIONS = [
  { id: 'threat', action: '/app', also: '/help', ref: 3 },
  { id: 'online', action: '/app', also: '/how-it-works' },
  { id: 'made', action: '/law#card-csa-2', also: '/app', ref: 3 },
] as const;

/** The Who it serves page. */
export default function WhoPage() {
  const { t, ready } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  if (!ready) return null;
  return (
    <SiteShell title={t('page.serves.title')}>
      <div className={PAGE}>
        <PageIntro title={t('page.serves.title')} intro={t('page.serves.intro')} />

        <ol className="grid gap-5 lg:grid-cols-3">
          {SITUATIONS.map((s, i) => (
            <li key={s.id} data-situation={s.id} className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6">
              <span aria-hidden="true" className="font-display text-lg font-semibold text-primary">{num(i + 1, lang)}</span>
              <h2 className="font-display text-[22px] font-semibold leading-tight text-ink">{t(`page.serves.${s.id}.title`)}</h2>
              <p className="text-base text-muted">{t(`page.serves.${s.id}.body`)}</p>
              {'ref' in s && <Source n={s.ref} />}
              <div className="mt-auto flex flex-col gap-2 border-t border-line pt-4">
                <p className="text-sm font-semibold text-muted">{t('page.serves.first')}</p>
                <ButtonLink to={s.action} look="soft" block>{t(`page.serves.${s.id}.action`)}</ButtonLink>
                <Link to={s.also} className="inline-flex min-h-11 items-center gap-2 self-start font-semibold text-primary underline-offset-4 hover:underline">
                  {t(`page.serves.${s.id}.also`)}<ArrowRight aria-hidden size={16} />
                </Link>
              </div>
            </li>
          ))}
        </ol>

        <p className="max-w-read border-l-4 border-coral pl-4 text-base text-ink">{t('page.serves.child')}</p>

        <Section id="serves" title={t('page.serves.others')}>
          <dl className="grid border-t border-line md:grid-cols-2 md:gap-x-10">
            {AUDIENCES.filter((a) => a.id !== 'survivors').map((a) => (
              <div key={a.id} data-audience={a.id} className="flex flex-col gap-1 border-b border-line py-5">
                <dt className="font-display text-[19px] font-semibold text-ink">{t(`serves.${a.id}.name`)}</dt>
                <dd className="text-base text-ink">{t(`serves.${a.id}.gain`)}</dd>
                <dd className="text-sm text-muted">{t(`serves.${a.id}.story`, { n: num(UNIVERSITIES_WITH_COMMITTEES, lang) })}</dd>
                {a.ref && <dd><Source n={a.ref} /></dd>}
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </SiteShell>
  );
}
