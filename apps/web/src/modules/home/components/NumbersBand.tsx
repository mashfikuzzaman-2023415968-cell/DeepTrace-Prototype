// Section 4, numbers band (spec 7): one giant figure that counts up when seen, three smaller ones and the design
// rule "0 images stored". Every figure shows its proposal source; "0" says it is our rule, not a statistic.
import { useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Lang } from '@/core/contracts';
import { countUp, useMotion } from '@/core/theme/motion';
import { num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { FIGURES } from '../content';
import { Section } from './Section';
import { Item, Stagger } from './Stagger';
import { Source } from './Source';

const pct = (v: number, lang: Lang) => num(v, lang, { style: 'percent', maximumFractionDigits: 1 });
const PERMILLE = Math.round(FIGURES.report.value * 1000); // countUp gives whole numbers; thousandths keep the decimal moving

/** The giant 48.5%. Its own component, so the count-up re-renders only this line. */
function GiantFigure({ lang }: { lang: Lang }) {
  const { reduced } = useMotion();
  const ref = useRef<HTMLParagraphElement>(null);
  const seen = useInView(ref, { once: true });
  const [permille, setPermille] = useState(reduced ? PERMILLE : 0);
  useEffect(() => {
    if (seen) return countUp(PERMILLE, setPermille, reduced);
  }, [seen, reduced]);
  return (
    <p ref={ref} aria-label={pct(FIGURES.report.value, lang)} className="font-display text-[96px] font-bold leading-none text-accent lg:text-[200px]">
      {pct(permille / 1000, lang)}
    </p>
  );
}

/** The night band with the four sourced figures. */
export function NumbersBand() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const small = [
    { id: 'helpline', value: pct(FIGURES.helpline.value, lang), text: t('num.helpline'), ref: FIGURES.helpline.ref },
    { id: 'tribunal', value: num(FIGURES.tribunal.value, lang), text: t('num.tribunal', { total: num(FIGURES.tribunal.total, lang) }), ref: FIGURES.tribunal.ref },
    { id: 'pcsw', value: num(FIGURES.pcsw.value, lang), text: t('num.pcsw'), ref: FIGURES.pcsw.ref },
    { id: 'zero', value: num(FIGURES.zero.value, lang), text: t('num.zero') },
  ];
  return (
    <Section id="numbers" title={t('num.title')} tone="night">
      <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div data-figure="report" className="flex flex-col gap-2">
          <GiantFigure lang={lang} />
          <p className="max-w-md text-xl text-surface">{t('num.report')}</p>
          <Source n={FIGURES.report.ref} onNight />
        </div>
        <Stagger className="flex flex-col gap-6">
          {small.map((f) => (
            <Item key={f.id} lift={false} data-figure={f.id} className="flex flex-col gap-1 border-t border-night-muted pt-4">
              <p className="font-display text-4xl font-semibold text-accent">{f.value}</p>
              <p className="text-surface">{f.text}</p>
              {f.ref ? <Source n={f.ref} onNight /> : <span className="text-sm text-night-muted">{t('num.designRule')}</span>}
            </Item>
          ))}
        </Stagger>
      </div>
    </Section>
  );
}
