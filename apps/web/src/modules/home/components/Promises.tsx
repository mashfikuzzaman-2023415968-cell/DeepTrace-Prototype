// Section 9, our promises (proposal 6.1): seven short promises, each with an icon that repeats its meaning.
import { HandHeart, Keyboard, LogOut, PauseCircle, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PROMISES } from '../content';
import { Section } from './Section';
import { Item, Stagger } from './Stagger';

const ICONS = { p1: Keyboard, p2: Smartphone, p3: ShieldCheck, p4: LogOut, p5: PauseCircle, p6: HandHeart, p7: Trash2 } as const;

/** One column on a phone; four then three on desktop. */
export function Promises() {
  const { t } = useTranslation('home');
  return (
    <Section id="promises" title={t('promises.title')}>
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PROMISES.map((p) => {
          const Icon = ICONS[p];
          return (
            <Item key={p} className="flex gap-3 rounded-card bg-surface p-5 shadow-soft lg:flex-col">
              <Icon aria-hidden size={28} className="shrink-0 text-primary" />
              <p className="text-base text-ink">{t(`promises.${p}`)}</p>
            </Item>
          );
        })}
      </Stagger>
    </Section>
  );
}
