// Picture: a survivor's picture on a screen (spec 6.3 rule 7). Blurred behind a content warning unless the on-device
// check said `safe`; a safe picture is small and clear, with a Hide toggle, and still carries the warning: the check
// can be wrong. The source is always a local object URL.
import { Eye, EyeOff, ImageOff } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@/core/ui';

interface PictureProps {
  /** A local object URL of the picture. Null when none was kept (the check was not `safe`, or it is a link item). */
  src: string | null;
  /** True only when the check said `safe`. */
  safe: boolean;
}

/** How wide a clear picture may be: small on purpose. */
const CLEAR = 'max-w-40 md:max-w-56';
/** A text button with an icon, 44 px tall. */
const TEXT_BUTTON = 'inline-flex min-h-11 items-center gap-2 self-start rounded-input px-2 font-ui text-base text-primary hover:bg-primary-soft';

/** The picture, hidden or small, with its warning. */
export function Picture({ src, safe }: PictureProps) {
  const { t } = useTranslation('seal');
  const [shown, setShown] = useState(safe); // a safe picture starts visible; it can be hidden

  if (!src) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-card border border-line bg-paper text-muted">
        <ImageOff aria-hidden size={28} />
        <p className="px-6 text-center font-ui text-sm">{t('picture.none')}</p>
      </div>
    );
  }

  const warning = (
    <div role="status" className="flex flex-col gap-1">
      <p className="font-ui text-base font-semibold text-ink">{safe ? t('seal.shown') : t('seal.hidden')}</p>
      <p className="font-ui text-sm text-muted">{safe ? t('seal.shownWhy') : t('seal.hiddenWhy')}</p>
    </div>
  );

  if (safe && shown) {
    return (
      <figure className="flex w-full flex-col gap-3">
        <img src={src} alt="" draggable={false} className={cx('aspect-[4/3] rounded-card object-cover shadow-soft', CLEAR)} />
        {warning}
        <figcaption>
          <button type="button" onClick={() => setShown(false)} className={TEXT_BUTTON}>
            <EyeOff aria-hidden size={18} />
            {t('seal.hide')}
          </button>
        </figcaption>
      </figure>
    );
  }

  return (
    <div className="flex w-full flex-col gap-3">
      {/* Heavily blurred and enlarged so no edge or shape can be made out; hidden from assistive technology. */}
      <div className="aspect-[4/3] w-full overflow-hidden rounded-card bg-paper">
        <img src={src} alt="" aria-hidden="true" draggable={false} className="h-full w-full scale-125 object-cover blur-3xl" />
      </div>
      {warning}
      {safe && ( // only a picture the check called safe can ever be shown clear
        <button type="button" onClick={() => setShown(true)} className={TEXT_BUTTON}>
          <Eye aria-hidden size={18} />
          {t('seal.show')}
        </button>
      )}
    </div>
  );
}
