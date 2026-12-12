// ChoiceChips (spec 6.3 rule 3): big chips instead of dropdowns. Nothing is pre-selected; Skip is always offered.
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx } from './cx';

/** One choice: its value and its already-translated label. */
export interface Choice<T extends string> {
  value: T;
  label: string;
}

interface Common<T extends string> {
  /** Accessible name of the group, usually the question. */
  label: string;
  options: Choice<T>[];
  /** Called when Skip is pressed. Omit only if the screen offers Skip or Not now elsewhere. */
  onSkip?: () => void;
  className?: string;
}
/** Single choice: a radio group. `value` is null until the person picks. */
export interface SingleProps<T extends string> extends Common<T> {
  multiple?: false;
  value: T | null;
  onChange: (v: T) => void;
}
/** Several choices: a group of checkboxes. */
export interface MultiProps<T extends string> extends Common<T> {
  multiple: true;
  value: T[];
  onChange: (v: T[]) => void;
}

// max-w-full plus overflow-wrap:anywhere: a long unbroken label (a post address) wraps instead of widening the page at 320 px.
const CHIP = 'inline-flex min-h-11 max-w-full items-center gap-2 rounded-input border px-4 py-2 text-left font-ui text-base leading-snug [overflow-wrap:anywhere]';

/** Single or multiple choice chips. The selected state shows a tick as well as colour (never colour alone). */
export function ChoiceChips<T extends string>(props: SingleProps<T> | MultiProps<T>) {
  const { t } = useTranslation('core');
  const isOn = (v: T) => (props.multiple ? props.value.includes(v) : props.value === v);
  const pick = (v: T) => {
    if (props.multiple) props.onChange(isOn(v) ? props.value.filter((x) => x !== v) : [...props.value, v]);
    else props.onChange(v);
  };
  return (
    <div role={props.multiple ? 'group' : 'radiogroup'} aria-label={props.label} className={cx('flex flex-wrap gap-2', props.className)}>
      {props.options.map((o) => {
        const on = isOn(o.value);
        return (
          <button
            key={o.value}
            type="button"
            role={props.multiple ? 'checkbox' : 'radio'}
            aria-checked={on}
            onClick={() => pick(o.value)}
            className={cx(CHIP, on ? 'border-primary bg-primary-soft text-primary' : 'border-edge bg-surface text-ink')}
          >
            {on && <Check aria-hidden size={18} />}
            {o.label}
          </button>
        );
      })}
      {props.onSkip && (
        <button type="button" onClick={props.onSkip} className={cx(CHIP, 'border-transparent text-primary underline underline-offset-4')}>
          {t('skip')}
        </button>
      )}
    </div>
  );
}
