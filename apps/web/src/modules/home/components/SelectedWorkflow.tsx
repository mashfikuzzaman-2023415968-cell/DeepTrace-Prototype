// The selected workflow (CP-14, proposal 6.0): the six steps the jury shortlisted [43], then the A-F idea list behind
// them. Words only: every step is on screen in the app, so no claim here goes beyond what the prototype does.
import { useTranslation } from 'react-i18next';
import { useUi } from '@/core/state/ui';
import { num } from '@/core/ui';
import { IDEAS, SELECTED_STEPS } from '../content';
import { Section } from './Section';
import { Item, Stagger } from './Stagger';
import { Source } from './Source';

/** Six numbered steps (one column on a phone, three on desktop) and six A-F cards. */
export function SelectedWorkflow() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <Section id="selected" title={t('selected.title')} intro={<>{t('selected.intro')} <Source n={43} /></>}>
      <Stagger as="ol" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="selected-steps">
        {SELECTED_STEPS.map((s, i) => (
          <Item key={s} className="flex flex-col gap-2 rounded-card bg-surface p-5 shadow-soft">
            <span aria-hidden className="font-display text-3xl font-bold text-primary">{num(i + 1, lang)}</span>
            <h3 className="font-display text-xl font-semibold text-ink">{t(`selected.${s}.title`)}</h3>
            <p className="text-base text-muted">{t(`selected.${s}.body`)}</p>
          </Item>
        ))}
      </Stagger>
      <h3 className="font-display text-2xl font-semibold text-ink">{t('selected.ideas')}</h3>
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="selected-ideas">
        {IDEAS.map((id) => (
          <Item key={id} className="flex gap-3 rounded-card border border-edge bg-paper p-5">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft font-display text-lg font-bold text-primary">{id.toUpperCase()}</span>
            <div className="flex flex-col gap-1">
              <h4 className="font-ui text-base font-semibold text-ink">{t(`selected.idea.${id}.title`)}</h4>
              <p className="text-base text-muted">{t(`selected.idea.${id}.body`)}</p>
            </div>
          </Item>
        ))}
      </Stagger>
    </Section>
  );
}
