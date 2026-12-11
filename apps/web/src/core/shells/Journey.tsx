// The guided path through a case (CP-12): a three-stage bar on top of each main screen and a "Next step" card under
// it, so a first-time user always knows where they are and what to do next. The other tools stay in the sidebar.
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Lang } from '../contracts';
import { useMotion } from '../theme/motion';
import { cx, num } from '../ui';
import { ICONS, NAV_NS, navItem, STAGES, type StageId } from './nav';

/** The suggested order through a case: seal, check, understand the spread, plan, pack, hand over, follow up. */
const PATH = ['/app/seal', '/app/evidence', '/app/spread', '/app/plan', '/app/pack', '/app/handover', '/app/ladder'];

/** Three connected stage pills: earlier stages ticked, the current one filled. */
export function JourneyBar({ stage }: { stage: StageId }) {
  const { t, i18n } = useTranslation('core');
  const at = STAGES.findIndex((s) => s.id === stage);
  return (
    <nav aria-label={t('journey.label')} className="mx-auto max-w-app px-4 pt-3">
      <div className="flex items-center gap-2">
        {STAGES.map((s, i) => (
          <div key={s.id} className="flex min-w-0 flex-1 items-center gap-2">
            <Link
              to={s.routes[0]}
              aria-current={i === at ? 'step' : undefined}
              className={cx(
                'flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full px-3 text-sm font-semibold transition',
                i === at ? 'bg-primary text-surface shadow-soft' : i < at ? 'bg-mint text-primary' : 'bg-surface text-muted hover:bg-primary-soft',
              )}
            >
              <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs', i === at ? 'bg-surface text-primary' : 'bg-paper')}>
                {i < at ? <Check aria-hidden className="h-4 w-4" /> : num(i + 1, i18n.language as Lang)}
              </span>
              <span className="truncate">{t(`nav.stage.${s.id}`)}</span>
            </Link>
            {i < STAGES.length - 1 && <span aria-hidden className={cx('hidden h-0.5 w-4 sm:block', i < at ? 'bg-primary' : 'bg-line')} />}
          </div>
        ))}
      </div>
    </nav>
  );
}

/** "Next step" for a screen on the path: what comes next, in one tap. Nothing after the last step. */
export function NextStep({ path }: { path: string }) {
  const { t } = useTranslation(NAV_NS);
  const m = useMotion();
  const at = PATH.indexOf(path);
  const next = at < 0 ? undefined : PATH[at + 1]; // screens off the path (threat, monitor, registry) get no card
  const item = next ? navItem(next) : undefined;
  if (!item) return null;
  const Icon = ICONS[item.icon];
  return (
    <motion.div variants={m.reveal} initial={m.reduced ? false : 'hidden'} whileInView="show" viewport={{ once: true }} className="mx-auto mt-6 max-w-app px-4">
      <Link
        to={item.route}
        className="group flex items-center gap-4 rounded-card bg-gradient-to-br from-primary to-primary-hover p-5 text-surface shadow-lift transition hover:-translate-y-0.5"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-surface text-primary">
          {Icon && <Icon aria-hidden className="h-6 w-6" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm opacity-90">{t('core:journey.next')}</span>
          <span className="block font-display text-xl font-semibold">{t(item.label)}</span>
          {item.body && <span className="mt-1 block text-sm opacity-90">{t(item.body)}</span>}
        </span>
        <ArrowRight aria-hidden className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1" />
      </Link>
    </motion.div>
  );
}
