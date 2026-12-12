// "Why this matters" under each main screen: the reason behind the step and the law it rests on, from proposal
// section 9 with its [n] references. One place for all screens, so modules stay untouched (CP-12).
import { motion } from 'framer-motion';
import { Lightbulb, Scale } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useMotion } from '../theme/motion';

const KEYS = ['seal', 'evidence', 'spread', 'monitor', 'pack', 'plan', 'handover', 'threat', 'ladder', 'signals', 'discover', 'assist', 'prevent'];

/** The panel for a path's screen (its first segment after /app), or nothing for screens without one. */
export function WhyPanel({ path }: { path: string }) {
  const { t } = useTranslation('core');
  const m = useMotion();
  const id = useId(); // the panel can render twice (column and rail), so the title id must be unique
  const key = path.split('/')[2];
  if (!key || !KEYS.includes(key) || path.endsWith('/print')) return null;
  const points = t(`why.${key}.points`, { returnObjects: true }) as string[];
  const law = t(`why.${key}.law`, { returnObjects: true }) as { cite: string; text: string }[];
  return (
    <motion.section
      variants={m.reveal}
      initial={m.reduced ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, margin: '-40px' }}
      aria-labelledby={id}
      className="mx-auto mb-8 mt-6 max-w-app px-4 xl:mb-0"
    >
      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-soft">
        <div className="flex items-center gap-3 bg-embrace px-5 py-3">
          <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface text-coral-ink shadow-soft"><Lightbulb className="h-5 w-5" /></span>
          <div>
            <p className="text-xs font-semibold text-coral-ink">{t('why.heading')}</p>
            <h2 id={id} className="font-display text-lg font-semibold text-ink">{t(`why.${key}.title`)}</h2>
          </div>
        </div>
        <div className="space-y-2 px-5 pt-4">
          {points.map((p) => (
            <p key={p} className="flex gap-2 text-ink">
              <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-coral" />
              <span>{p}</span>
            </p>
          ))}
        </div>
        {law.length > 0 && <div className="mt-4 border-t border-line bg-silver px-5 py-4">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <Scale aria-hidden className="h-4 w-4 text-primary" />
            {t('why.lawHeading')}
          </p>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
            {law.map((l) => (
              <p key={l.cite} className="rounded-xl border border-line bg-surface px-3 py-2 text-sm transition hover:-translate-y-0.5 hover:shadow-soft">
                <span className="block font-semibold text-primary">{l.cite}</span>
                <span className="text-muted">{l.text}</span>
              </p>
            ))}
          </div>
        </div>}
        {law.length === 0 && <div className="pb-4" />}
      </div>
    </motion.section>
  );
}
