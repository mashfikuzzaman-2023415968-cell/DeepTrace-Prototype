// The placeholder while the on-device check runs (spec 8.1). A Digital Clarity panel with the Trace Loader: three
// or four fragments aligning while something real is loading. It says what is happening, to screen readers too.
import { TraceLoader } from '@/core/graphics';

interface LoadingProps {
  /** What is being waited for, for example "Checking on this phone…". */
  label: string;
}

/** The Clarity panel and the loader, with one line of text. */
export function Loading({ label }: LoadingProps) {
  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center rounded-card border border-porcelain bg-clarity px-6">
      <TraceLoader label={label} className="text-center" />
    </div>
  );
}
