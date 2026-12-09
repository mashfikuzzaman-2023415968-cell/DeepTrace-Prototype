// A small phone mock-up showing a real screen of the app (captured from fictional scenario S1 at 390 px, in Bangla,
// exactly as the app shows it: docs/work/p4-salwa/capture_screens.mjs).
import { cx } from '@/core/ui';

/** A phone outline around one app screenshot; `alt` says in words what the screen shows. */
export function PhoneFrame({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <div className={cx('w-28 shrink-0 overflow-hidden rounded-[18px] border-4 border-ink bg-surface md:w-36', className)}>
      {/* width and height keep the box steady while the picture loads; lazy, so the first screen loads none of them */}
      <img src={src} alt={alt} width={360} height={779} loading="lazy" decoding="async" className="block h-auto w-full" />
    </div>
  );
}
