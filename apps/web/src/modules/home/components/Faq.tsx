// Section 12a, questions (proposal 24, 9.2, 9.6): a Radix accordion, all closed at first.
import * as Accordion from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FAQ } from '../content';
import { Section } from './Section';

/** Eight questions: one column on a phone, two on desktop. */
export function Faq() {
  const { t } = useTranslation('home');
  return (
    <Section id="faq" title={t('faq.title')}>
      <Accordion.Root type="multiple" className="grid items-start gap-3 lg:grid-cols-2">
        {FAQ.map((n) => (
          <Accordion.Item key={n} value={n} className="rounded-card border border-line bg-surface">
            <Accordion.Header>
              <Accordion.Trigger className="group flex min-h-12 w-full items-center justify-between gap-3 px-5 py-3 text-left font-ui text-base font-semibold text-ink">
                {t(`faq.q${n}`)}
                <ChevronDown aria-hidden size={20} className="shrink-0 transition-transform group-data-[state=open]:rotate-180" />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content className="px-5 pb-4 text-base text-muted">{t(`faq.a${n}`)}</Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </Section>
  );
}
