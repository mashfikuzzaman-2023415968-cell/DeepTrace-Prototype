// /app/threat/accounts, B4 (FR-13.4, proposal 6.5): the account-security checklist, one platform at a time. Every tick
// is saved in `case.ext.threat` at once, so progress survives a reload. Links come from data/platforms.yaml only.
import { Check, ExternalLink, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { Accordion, Button, cx, date, num } from '@/core/ui';
import { Page, ToVerify } from '../components/bits';
import { checkKey, CHECKLIST, helpUrl, type CheckItem, type PlatformEntry } from '../lib/data';
import { useThreat } from '../lib/useThreat';

/** `/app/threat/accounts`. */
export default function ThreatAccountsPage() {
  const { t } = useTranslation(['threat', 'core']);
  const lang = useUi((s) => s.lang);
  const navigate = useNavigate();
  const { data, save } = useThreat();
  if (!data) return null;

  const ticks = data.ext.checklist ?? {};
  const toggle = (key: string) => {
    const next = { ...ticks };
    if (next[key]) delete next[key];
    else next[key] = true;
    void save({ checklist: next });
  };
  const closeBy = data.ext.closeBy === 'yes' || (data.ext.closeBy !== 'no' && !!data.triage?.sharedPhone);
  const total = CHECKLIST.items.length;

  return (
    <Page
      title={t('accounts.title')}
      subtitle={t('accounts.subtitle')}
      actions={<Button block onClick={() => navigate('/app/threat/prevent')}>{t('core:next')}</Button>}
    >
      {closeBy && (
        <p role="note" className="flex items-start gap-3 rounded-input bg-[var(--warn-bg)] px-4 py-3 font-ui text-base text-accent-ink">
          <TriangleAlert aria-hidden size={22} className="mt-0.5 shrink-0" />
          {t('accounts.alertWarn')}
        </p>
      )}

      <Accordion
        items={CHECKLIST.platforms.map((p) => {
          const done = CHECKLIST.items.filter((i) => ticks[checkKey(p.id, i)]).length;
          return {
            value: p.id,
            title: (
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span>{p.name}</span>
                <span className="font-ui text-sm font-normal text-muted" data-testid={`progress-${p.id}`}>
                  {t('accounts.progress', { done: num(done, lang), total: num(total, lang) })}
                </span>
              </span>
            ),
            body: <PlatformList p={p} ticks={ticks} onToggle={toggle} />,
          };
        })}
      />

      <p className="font-ui text-sm text-muted">{t('accounts.checked', { d: date(CHECKLIST.last_verified, lang) })}</p>
    </Page>
  );
}

/** The five checks of one platform: a 44 px tick row each, with its help link and "To verify". */
function PlatformList({ p, ticks, onToggle }: { p: PlatformEntry; ticks: Record<string, true>; onToggle: (key: string) => void }) {
  const { t } = useTranslation('threat');
  return (
    <ul className="flex flex-col gap-2">
      {CHECKLIST.items.map((item: CheckItem) => {
        const key = checkKey(p.id, item);
        const on = !!ticks[key];
        return (
          <li key={item} className="flex flex-col gap-2 rounded-input border border-line p-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 font-ui text-base text-ink">
              <input type="checkbox" className="peer sr-only" checked={on} onChange={() => onToggle(key)} data-testid={`check-${key}`} />
              <span
                aria-hidden
                className={cx(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 peer-focus-visible:ring-[3px] peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2',
                  on ? 'border-primary bg-primary text-surface' : 'border-edge bg-surface',
                )}
              >
                {on && <Check size={18} />}
              </span>
              <span className={cx(on && 'text-muted line-through')}>{t(`item.${item}`)}</span>
            </label>
            <div className="flex flex-wrap items-center gap-2 pl-10">
              <a
                href={helpUrl(p, item)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 font-ui text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                {t('accounts.help')}
                <ExternalLink aria-hidden size={14} />
              </a>
              {!CHECKLIST.verified_by_hand && <ToVerify />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
