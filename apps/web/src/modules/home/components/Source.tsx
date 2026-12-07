// A figure's source: "[n] short title", where n is the proposal's reference number (section 26).
import { useTranslation } from 'react-i18next';
import { cx, num } from '@/core/ui';
import { useUi } from '@/core/state/ui';

/** Shows proposal reference [n] with its short title. `onNight` switches to the light-on-dark colour. */
export function Source({ n, onNight, className }: { n: number; onNight?: boolean; className?: string }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <span data-source={n} className={cx('text-sm', onNight ? 'text-night-muted' : 'text-muted', className)}>
      {t('sourceRef', { n: num(n, lang), title: t(`ref.${n}`) })}
    </span>
  );
}
