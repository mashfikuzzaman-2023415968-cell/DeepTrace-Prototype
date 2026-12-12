// "What counts as abuse": six flip cards naming the harms the law covers (proposal 9.1, CSA s.2 and s.25, PCA s.8).
// Tap or press flips a card (hover too on desktop); the back says what the law says and what DeepTrace does.
import { Camera, EyeOff, Mail, MessageSquareWarning, Share2, Wand2, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@/core/ui';
import { Section } from './Section';
import { Item, Stagger } from './Stagger';
import { Source } from './Source';

const CARDS: { id: string; icon: LucideIcon; tint: string; ref: number }[] = [
  { id: 'deepfake', icon: Wand2, tint: 'bg-peach', ref: 3 },
  { id: 'share', icon: Share2, tint: 'bg-mint', ref: 3 },
  { id: 'sextortion', icon: MessageSquareWarning, tint: 'bg-sun', ref: 4 },
  { id: 'demands', icon: Mail, tint: 'bg-primary-soft', ref: 3 },
  { id: 'unsolicited', icon: EyeOff, tint: 'bg-peach', ref: 3 },
  { id: 'recording', icon: Camera, tint: 'bg-mint', ref: 4 },
];

/** The six cards: one column on a phone, three on desktop. */
export function AbuseCards() {
  const { t } = useTranslation('home');
  const [flipped, setFlipped] = useState<string | null>(null);
  return (
    <Section id="abuse" title={t('abuse.title')} intro={t('abuse.intro')}>
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map(({ id, icon: Icon, tint, ref }) => {
          const on = flipped === id;
          return (
            <Item key={id} lift={false} className="group h-64 [perspective:1200px]">
              <button
                type="button"
                aria-pressed={on}
                aria-label={t(`abuse.${id}.title`)}
                onClick={() => setFlipped(on ? null : id)}
                className={cx(
                  'relative h-full w-full rounded-card text-left transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none',
                  on ? '[transform:rotateY(180deg)]' : 'md:group-hover:[transform:rotateY(180deg)]',
                )}
              >
                <span className={cx('absolute inset-0 flex flex-col justify-between rounded-card border border-line p-6 shadow-soft [backface-visibility:hidden]', tint)}>
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-soft">
                    <Icon aria-hidden className="h-6 w-6 text-primary" />
                  </span>
                  <span className="flex flex-col gap-2">
                    <span className="font-display text-xl font-semibold text-ink">{t(`abuse.${id}.title`)}</span>
                    <span className="text-sm text-muted">{t('abuse.flip')}</span>
                  </span>
                </span>
                <span className="absolute inset-0 flex flex-col gap-3 overflow-auto rounded-card border border-line bg-surface p-6 shadow-lift [backface-visibility:hidden] [transform:rotateY(180deg)]">
                  <span className="text-base text-ink">{t(`abuse.${id}.law`)}</span>
                  <span className="rounded-input bg-primary-soft p-3 text-sm text-ink">{t(`abuse.${id}.we`)}</span>
                  <Source n={ref} className="mt-auto" />
                </span>
              </button>
            </Item>
          );
        })}
      </Stagger>
    </Section>
  );
}
