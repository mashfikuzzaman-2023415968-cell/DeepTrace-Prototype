// The SVG fallback art (spec 6.5): nakshi kantha running stitches and small flower motifs, in token colours only.
// It is decorative and ships first, so the page never waits on photography.
import { useId } from 'react';

/** Kantha stitch art filling its box: light stitches on deep green. */
export function KanthaPattern({ className }: { className?: string }) {
  const id = useId();
  const bg = 'var(--primary)';
  const stitch = 'var(--primary-soft)';
  return (
    <svg aria-hidden="true" className={className} preserveAspectRatio="xMidYMid slice" viewBox="0 0 240 240">
      <defs>
        <pattern id={`${id}-rows`} width="24" height="12" patternUnits="userSpaceOnUse">
          {/* running stitch: short dashes, as a needle leaves them */}
          <path d="M0 6 H24" stroke={stitch} strokeWidth="1.2" strokeDasharray="4 3" opacity="0.55" />
        </pattern>
        <pattern id={`${id}-flowers`} width="80" height="80" patternUnits="userSpaceOnUse">
          <g fill="none" stroke={stitch} strokeWidth="1.4" strokeDasharray="3 2.5">
            <circle cx="40" cy="40" r="10" />
            <path d="M40 22 L46 34 L40 30 L34 34 Z M40 58 L46 46 L40 50 L34 46 Z M22 40 L34 46 L30 40 L34 34 Z M58 40 L46 46 L50 40 L46 34 Z" />
          </g>
          <circle cx="40" cy="40" r="2.5" fill="var(--accent)" />
        </pattern>
      </defs>
      <rect width="240" height="240" fill={bg} />
      <rect width="240" height="240" fill={`url(#${id}-rows)`} />
      <rect width="240" height="240" fill={`url(#${id}-flowers)`} />
    </svg>
  );
}
