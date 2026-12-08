// The three modes of proposal 6.7 as large radio cards. Manual is the default and says so.
import { Archive, Check, Hand, Radar } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { cx, SimulatedBadge, StatusBadge } from '@/core/ui';
import type { Mode } from '../lib/monitor';

const MODES: { id: Mode; icon: typeof Hand }[] = [
  { id: 'manual', icon: Hand }, { id: 'opt_in', icon: Radar }, { id: 'evidence_only', icon: Archive },
];

/** Props: the current mode and what to do when the survivor picks one (the page decides, e.g. opens the sheet). */
export function ModeCards({ value, onPick }: { value: Mode; onPick: (m: Mode) => void }) {
  const { t } = useTranslation('monitor');
  // Arrow keys only move focus between the cards; Space or Enter picks. Picking by arrow would open the opt-in
  // sheet just by passing over that card.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    const cards = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
    const i = cards.indexOf(document.activeElement as HTMLButtonElement);
    cards[(i + step + cards.length) % cards.length]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={t('mode.label')} onKeyDown={onKey} className="flex flex-col gap-3">
      {MODES.map(({ id, icon: Icon }) => {
        const on = id === value;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            data-mode={id}
            onClick={() => onPick(id)}
            className={cx(
              'flex w-full items-start gap-4 rounded-card border-2 p-4 text-left transition-colors',
              on ? 'border-primary bg-primary-soft' : 'border-line bg-surface hover:border-edge',
            )}
          >
            <span className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', on ? 'bg-primary text-surface' : 'bg-paper text-primary')}>
              <Icon aria-hidden size={22} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-display text-xl font-semibold text-ink">{t(`mode.${id}.title`)}</span>
                {id === 'manual' && <StatusBadge>{t('mode.default')}</StatusBadge>}
                {id === 'opt_in' && <SimulatedBadge />}
              </span>
              <span className="text-base text-muted">{t(`mode.${id}.body`)}</span>
            </span>
            <span
              aria-hidden="true"
              className={cx('mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-primary bg-primary text-surface' : 'border-edge')}
            >
              {on && <Check size={14} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
