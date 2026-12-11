// LanguageToggle (FR-1.3): instant switch between Bangla and English; the choice is remembered (i18n).
import { useTranslation } from 'react-i18next';
import type { Lang } from '../contracts';
import { LANGS } from '../i18n';
import { useUi } from '../state/ui';
import { cx } from './cx';

const NAME_KEY: Record<Lang, string> = { bn: 'langBn', en: 'langEn' };

/** Two-button switch. Each language is named in its own script, so a person who cannot read the other one finds theirs. */
export function LanguageToggle({ className }: { className?: string }) {
  const { t } = useTranslation('core');
  const lang = useUi((s) => s.lang);
  const setLang = useUi((s) => s.setLang);
  return (
    <div role="group" aria-label={t('language')} className={cx('inline-flex rounded-input border border-edge bg-surface p-0.5', className)}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          onClick={() => void setLang(l)}
          className={cx(
            'min-h-11 min-w-11 rounded-[8px] px-3 font-ui text-base',
            lang === l ? 'bg-primary-soft font-semibold text-primary' : 'text-muted hover:text-primary',
          )}
        >
          {t(NAME_KEY[l])}
        </button>
      ))}
    </div>
  );
}
