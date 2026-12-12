// Stepper: where the person is in a short fixed flow (S1 to S4). Numbers, a tick for a finished step, and the current
// step told to screen readers. It only shows progress; it is not a navigation control, so nothing here is a button.
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUi } from '../state/ui';
import { cx } from './cx';
import { num } from './format';

/** Props: the step labels in order (already translated) and the current step, counted from 0. */
export interface StepperProps {
  steps: string[];
  current: number;
  className?: string;
}

/** A row of step dots with labels. The current step carries `aria-current="step"`. */
export function Stepper({ steps, current, className }: StepperProps) {
  const { t } = useTranslation('core');
  const lang = useUi((s) => s.lang);
  return (
    <ol aria-label={t('stepper.label')} className={cx('flex items-start gap-2', className)}>
      {steps.map((label, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li
            key={`${label}-${i}`}
            aria-current={now ? 'step' : undefined}
            className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center"
          >
            <span
              aria-hidden
              className={cx(
                'flex h-8 w-8 items-center justify-center rounded-full border font-ui text-sm font-semibold',
                done && 'border-primary bg-primary text-surface',
                now && 'border-primary bg-primary-soft text-primary ring-2 ring-coral/60 ring-offset-2 ring-offset-paper',
                !done && !now && 'border-edge bg-surface text-muted',
              )}
            >
              {done ? <Check aria-hidden size={16} /> : num(i + 1, lang)}
            </span>
            <span aria-hidden className="font-ui text-sm leading-snug text-muted">
              {label}
            </span>
            <span className="sr-only">{`${t('stepper.step', { n: num(i + 1, lang), total: num(steps.length, lang) })}: ${label}`}</span>
          </li>
        );
      })}
    </ol>
  );
}
