// Section 10, who it serves (proposal 13.1, 6.10): Radix tabs (core has no Tabs primitive yet). Phone: a
// scrollable tab row above the panel. Desktop: the tab list left, the panel right. No image (cut line).
import * as Tabs from '@radix-ui/react-tabs';
import { useTranslation } from 'react-i18next';
import { num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { AUDIENCES, UNIVERSITIES_WITH_COMMITTEES } from '../content';
import { Section } from './Section';
import { Source } from './Source';

/** The audience tabs. */
export function ValueTabs() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <Section id="serves" title={t('serves.title')}>
      <Tabs.Root defaultValue={AUDIENCES[0].id} orientation="vertical" className="flex flex-col gap-4 lg:flex-row lg:gap-10">
        <Tabs.List
          aria-label={t('serves.title')}
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:w-64 lg:shrink-0 lg:flex-col lg:overflow-visible lg:px-0"
        >
          {AUDIENCES.map((a) => (
            <Tabs.Trigger
              key={a.id}
              value={a.id}
              className="min-h-11 shrink-0 rounded-full border border-edge bg-surface px-4 text-left text-base text-ink data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-surface lg:rounded-input"
            >
              {t(`serves.${a.id}.name`)}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {AUDIENCES.map((a) => (
          <Tabs.Content key={a.id} value={a.id} className="flex-1">
            <div className="flex flex-col gap-3 rounded-card bg-surface p-5 shadow-soft md:p-8">
              <h3 className="font-display text-[22px] font-semibold text-ink md:text-[28px]">{t(`serves.${a.id}.name`)}</h3>
              <p className="text-sm font-semibold text-primary">{t('serves.gainLabel')}</p>
              <p className="text-lg text-ink">{t(`serves.${a.id}.gain`)}</p>
              <p className="text-base text-muted">{t(`serves.${a.id}.story`, { n: num(UNIVERSITIES_WITH_COMMITTEES, lang) })}</p>
              {a.ref && <Source n={a.ref} />}
            </div>
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </Section>
  );
}
