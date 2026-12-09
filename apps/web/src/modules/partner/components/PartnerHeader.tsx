// The partner pages' header on the dark shell: title, intro and the language toggle (the partner shell has none).
import { LanguageToggle } from '@/core/ui';

/** Title, optional intro, and the language toggle. */
export function PartnerHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="break-words font-display text-2xl font-semibold text-paper md:text-3xl">{title}</h1>
        {intro && <p className="font-ui text-base text-night-muted">{intro}</p>}
      </div>
      <LanguageToggle />
    </header>
  );
}
