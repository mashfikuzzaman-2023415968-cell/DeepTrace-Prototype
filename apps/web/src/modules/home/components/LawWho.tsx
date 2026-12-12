// "Support network" in Know the law (Guided Clarity spec 10): who does what (proposal 9.4) and the safe-place, health
// and support entries, grouped by what they offer. Each card leads with the name and what it does; tap-to-call only
// for numbers in the checked directory, official links only where the data has one. Longer descriptions fold after
// their first sentence. Nothing is added: no new service, number, hours or partnership.
import { ExternalLink, HeartPulse, Landmark, MonitorSmartphone, Phone, Scale, ShieldPlus, Users } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { digits } from '../digits';
import { DIRECTORY, SUPPORT, WHO } from '../law';
import { Source } from './Source';

const ICON = { call: Phone, care: HeartPulse, justice: Scale, online: MonitorSmartphone, orgs: Users, info: Landmark } as const;

/** The first sentence of a description, and the rest (split on ". " or the Bangla dari). */
function split(text: string): [string, string] {
  const m = text.match(/^(.+?[.।])\s+(.+)$/s);
  return m ? [m[1], m[2]] : [text, ''];
}

/** One directory card. */
function Entry({ kind, id }: { kind: 'who' | 'support'; id: string }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const [more, setMore] = useState(false);
  const w = kind === 'who' ? WHO.find((x) => x.id === id) : SUPPORT.find((x) => x.id === id);
  if (!w) return null;
  const tel = (w as { tel?: string }).tel;
  const url = (w as { url?: string }).url;
  const [first, rest] = split(t(`law.${kind}.${id}.role`));
  return (
    <li data-who={kind === 'who' ? id : undefined} data-support={kind === 'support' ? id : undefined} className={cx('flex flex-col gap-2 rounded-card border p-4 shadow-soft', kind === 'support' ? 'border-line bg-mint' : 'border-line bg-surface')}>
      <span className="font-display text-base font-semibold leading-snug text-ink md:text-lg">{t(`law.${kind}.${id}.name`)}</span>
      <p className="text-base text-ink">
        {first}
        {rest && more && <> {rest}</>}
      </p>
      {rest && (
        <button type="button" aria-expanded={more} onClick={() => setMore((x) => !x)} className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-primary underline-offset-4 hover:underline">
          {t(more ? 'law.gc.who.less' : 'law.gc.who.more')}
        </button>
      )}
      <span className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <Source n={w.ref} />
        {tel && (
          <a href={`tel:${tel}`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-surface hover:bg-primary-hover">
            <Phone aria-hidden size={16} />
            {t('law.who.call', { number: digits(tel, lang) })}
          </a>
        )}
        {url && (
          <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
            <ExternalLink aria-hidden size={16} />
            {t('law.support.official')}
          </a>
        )}
      </span>
    </li>
  );
}

/** The directory, group by group. */
export function LawWho() {
  const { t } = useTranslation('home');
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-ink md:text-2xl"><ShieldPlus aria-hidden size={22} className="text-primary" />{t('law.gc.dest.support.t')}</h3>
        <p className="text-base text-muted">{t('law.who.intro')}</p>
      </div>
      {DIRECTORY.map((g) => {
        const Icon = ICON[g.id];
        return (
          <section key={g.id} aria-labelledby={`dir-${g.id}`} className="flex flex-col gap-3" data-directory={g.id}>
            <h4 id={`dir-${g.id}`} className="flex items-center gap-2.5 font-display text-lg font-semibold text-ink">
              <span aria-hidden className="grid size-9 place-items-center rounded-full bg-primary-soft text-primary"><Icon size={18} /></span>
              {g.id === 'care' ? t('law.support.title') : t(`law.gc.who.${g.id}`)}
            </h4>
            {g.id === 'care' && <p className="text-sm text-muted">{t('law.support.intro')}</p>}
            <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {g.who.map((id) => <Entry key={id} kind="who" id={id} />)}
              {g.support.map((id) => <Entry key={id} kind="support" id={id} />)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
