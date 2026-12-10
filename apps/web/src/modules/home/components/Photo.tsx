// Homepage photographs (spec 7.1): self-hosted WebP from public/home, credited in credits.json. Decorative (alt=""),
// so screen readers skip them. `kenBurns` adds a slow drift and zoom; reduced motion keeps the photo still.
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { cx } from '@/core/ui';
import { useMotion } from '@/core/theme/motion';
import credits from '../credits.json';
import type { Credit } from './SiteFooter';

/** Pixel size of each photo, so the browser reserves the space (no layout shift). */
const SIZE: Record<string, [number, number]> = {
  'dhaka-lake-dusk.webp': [1448, 1086],
  'dhaka-skyline-night.webp': [1600, 1200],
  'rickshaw-art.webp': [853, 1280],
  'nakshi-kantha.webp': [930, 1280],
  'tea-garden.webp': [1280, 723],
  'hand-phone.webp': [1280, 853],
  'rain-window.webp': [1600, 1223],
  'campus-corridor.webp': [1600, 1200],
};

/** Props: the file in public/home, classes for the img, eager for the hero, kenBurns for the slow drift. */
export interface PhotoProps { file: string; className?: string; eager?: boolean; kenBurns?: boolean }

/** One photograph filling its box (object-cover). */
export function Photo({ file, className, eager, kenBurns }: PhotoProps) {
  const { reduced } = useMotion();
  const [width, height] = SIZE[file] ?? [1600, 1200];
  const drift = kenBurns && !reduced;
  return (
    <motion.img
      src={`/home/${file}`}
      alt=""
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={cx('h-full w-full object-cover', className)}
      initial={drift ? { scale: 1.02, x: '0%' } : false}
      animate={drift ? { scale: 1.14, x: '-2%' } : undefined}
      transition={drift ? { duration: 24, ease: 'linear', repeat: Infinity, repeatType: 'mirror' } : undefined}
    />
  );
}

/** "Photo: author, licence" for a file, as a small line on top of the photo. */
export function PhotoCredit({ file, className }: { file: string; className?: string }) {
  const { t } = useTranslation('home');
  const c = (credits as Credit[]).find((x) => x.file === file);
  if (!c) return null;
  return <span className={cx('text-xs', className)}>{t('photoCredit', { author: c.author, licence: c.licence })}</span>;
}
