// The placeholder while the model loads the first time (spec 8.1: "skeleton while the model loads").
// `core/ui` gets a `Skeleton` with phase-0b (Raisa's late P0); this local stand-in is replaced by it right after
// that merge. It says what is happening, politely, to screen readers too.
interface LoadingProps {
  /** What is being waited for, for example "Checking on this phone…". */
  label: string;
}

/** A pulsing shape and one line of text. */
export function Loading({ label }: LoadingProps) {
  return (
    <div
      role="status"
      className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-card border border-line bg-paper"
    >
      <span aria-hidden="true" className="h-10 w-10 animate-pulse rounded-full bg-edge motion-reduce:animate-none" />
      <p className="px-6 text-center font-ui text-base text-muted">{label}</p>
    </div>
  );
}
