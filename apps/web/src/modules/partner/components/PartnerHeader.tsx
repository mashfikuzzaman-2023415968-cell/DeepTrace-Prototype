// The partner pages' header on the dark shell: the team mark, title, intro and the language toggle (the partner
// shell has none).
import { BrandMark } from '@/core/graphics';
import { LanguageToggle } from '@/core/ui';

/** Title, optional intro, and the language toggle. */
export function PartnerHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <header className="relative flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        {/* The partner side is not disguised (spec 6.5): it carries the team mark, on its light tile. */}
        <BrandMark size={44} tile />
        <LanguageToggle />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="break-words font-display text-2xl font-semibold text-paper md:text-3xl">{title}</h1>
        {intro && <p className="font-ui text-base text-night-muted">{intro}</p>}
      </div>
    </header>
  );
}
