// The six journey-map illustrations, one per step of the selected workflow. Small looping scenes (journey.css) in token
// colours: a case code and PIN, an AI scan with its band, copies drawing out, a spread graph, a calm answer with its
// source, and an export checklist. Decorative (aria-hidden): the words on the stop and in the popup carry the meaning.
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** A tiny fictional landscape standing in for "the picture" (never a person). */
function Pic({ x, y, w, h, crop }: { x: number; y: number; w: number; h: number; crop?: boolean }) {
  return (
    <svg x={x} y={y} width={w} height={h} viewBox={crop ? '14 4 34 26' : '0 0 60 44'} preserveAspectRatio="xMidYMid slice">
      <rect width="60" height="44" fill="var(--porcelain)" />
      <circle cx="44" cy="13" r="7" fill="var(--coral-light)" />
      <path d="M0 44V32Q18 16 34 30T60 27V44Z" fill="var(--iris)" />
    </svg>
  );
}

/** One label inside an illustration, in the UI face. */
function Label({ children, ...rest }: { children: ReactNode } & React.SVGProps<SVGTextElement>) {
  return <text className="font-ui" fill="var(--ink-muted)" fontSize="11" {...rest}>{children}</text>;
}

/** Step 1: a case code and four PIN dots filling in, with a padlock. No name anywhere. */
function Case() {
  const { t } = useTranslation('home');
  return (
    <>
      <rect x="24" y="20" width="192" height="130" rx="20" fill="var(--surface)" stroke="var(--line)" strokeWidth="2" />
      <Label x="46" y="52" fontSize="10" fontWeight="700" letterSpacing="2">{t('selected.art.case')}</Label>
      <text className="font-mono" x="46" y="88" fontSize="30" fontWeight="700" fill="var(--primary)">{t('selected.art.code')}</text>
      {[56, 86, 116, 146].map((cx, i) => (
        <g key={cx}>
          <circle cx={cx} cy="122" r="8" fill="none" stroke="var(--coral)" strokeWidth="2" />
          <circle className={`jm-pop jm-d${i}`} cx={cx} cy="122" r="8" fill="var(--coral)" />
        </g>
      ))}
      <g transform="translate(178 100)">
        <rect y="12" width="26" height="22" rx="6" fill="var(--primary)" />
        <path d="M5 12V8a8 8 0 0 1 16 0v4" fill="none" stroke="var(--primary)" strokeWidth="3" />
      </g>
    </>
  );
}

/** Step 2: a scan line passes over the picture, three signal lights blink, a marker moves along the band. */
function Scan() {
  const band = `jm-band-${useId().replace(/:/g, '')}`;
  return (
    <>
      <defs>
        <linearGradient id={band}>
          <stop offset="0" stopColor="var(--porcelain)" />
          <stop offset=".5" stopColor="var(--iris)" />
          <stop offset="1" stopColor="var(--coral)" />
        </linearGradient>
      </defs>
      <svg x="16" y="16" width="130" height="96" viewBox="0 0 130 96">
        <Pic x={0} y={0} w={130} h={96} />
        <rect className="jm-scan" width="130" height="4" fill="var(--coral)" />
        <rect className="jm-scan" y="4" width="130" height="14" fill="var(--coral)" opacity=".15" />
      </svg>
      {[34, 64, 94].map((cy, i) => (
        <circle key={cy} className="jm-blink" style={{ animationDelay: `${i * 0.7}s` }} cx="190" cy={cy} r="10" fill="var(--line)" />
      ))}
      <rect x="16" y="134" width="208" height="10" rx="5" fill={`url(#${band})`} />
      <circle className="jm-slide" cx="46" cy="139" r="10" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
    </>
  );
}

/** Step 3: three copies branch out of the picture: resized, cropped and edited. */
function Copies() {
  const { t } = useTranslation('home');
  return (
    <>
      {['M96 85 C112 85 112 34 128 34', 'M96 85 H128', 'M96 85 C112 85 112 136 128 136'].map((d) => (
        <path key={d} className="jm-draw" pathLength={100} d={d} fill="none" stroke="var(--coral)" strokeWidth="2" />
      ))}
      <Pic x={18} y={58} w={78} h={57} />
      <rect x="18" y="58" width="78" height="57" fill="none" stroke="var(--primary)" strokeWidth="2.5" />
      <g className="jm-pop jm-d2">
        <Pic x={130} y={18} w={40} h={29} />
        <Label x="178" y="36">{t('selected.art.resized')}</Label>
      </g>
      <g className="jm-pop jm-d3">
        <Pic x={130} y={70} w={40} h={30} crop />
        <Label x="178" y="89">{t('selected.art.cropped')}</Label>
      </g>
      <g className="jm-pop jm-d4">
        <Pic x={130} y={120} w={40} h={29} />
        <rect x="130" y="120" width="40" height="29" fill="var(--coral)" opacity=".3" />
        <Label x="178" y="138">{t('selected.art.edited')}</Label>
      </g>
    </>
  );
}

/** Step 4: the spread graph. The earliest sighting pulses; three fictional handles join it. */
function Graph() {
  const { t } = useTranslation('home');
  const nodes = [
    { cx: 120, cy: 52, ty: 32, k: 'h1' },
    { cx: 190, cy: 92, ty: 76, k: 'h2' },
    { cx: 150, cy: 130, ty: 158, k: 'h3' },
  ];
  return (
    <>
      {['M52 96 L120 52', 'M120 52 L190 92', 'M52 96 L150 130'].map((d, i) => (
        <path key={d} className="jm-draw" style={{ animationDelay: `${i * 0.4}s` }} pathLength={100} d={d} stroke="var(--iris)" strokeWidth="2" fill="none" />
      ))}
      <circle className="jm-halo" cx="52" cy="96" r="14" fill="var(--coral)" />
      <circle cx="52" cy="96" r="14" fill="var(--coral)" />
      {nodes.map((n, i) => (
        <g key={n.k}>
          <circle className={`jm-pop jm-d${i + 1}`} cx={n.cx} cy={n.cy} r="12" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <Label x={n.cx} y={n.ty} fontSize="10" textAnchor="middle">{t(`selected.art.${n.k}`)}</Label>
        </g>
      ))}
      <rect x="8" y="126" width="98" height="22" rx="11" fill="var(--peach)" />
      <Label x="57" y="141" fontSize="10" fontWeight="700" textAnchor="middle" fill="var(--accent-ink)">{t('selected.art.earliest')}</Label>
    </>
  );
}

/** Step 5: an answer writes itself, carries its verified source, and danger words open emergency help. */
function Answer() {
  const { t } = useTranslation('home');
  return (
    <>
      <rect x="16" y="14" width="180" height="76" rx="18" fill="var(--silver)" stroke="var(--porcelain)" strokeWidth="2" />
      {[140, 120, 90].map((w, i) => (
        <rect key={w} className="jm-grow" style={{ animationDelay: `${i * 0.4}s` }} x="32" y={32 + i * 16} width={w} height="7" rx="3.5" fill="var(--primary)" opacity={0.75 - i * 0.22} />
      ))}
      <rect x="16" y="100" width="124" height="22" rx="11" fill="var(--success-bg)" />
      <Label x="78" y="115" fontSize="10.5" fontWeight="700" textAnchor="middle" fill="var(--success)">{t('selected.art.verified')}</Label>
      <rect className="jm-alarm" x="16" y="134" width="208" height="28" rx="14" fill="var(--danger-bg)" stroke="var(--coral)" strokeWidth="1.5" />
      <Label x="120" y="152" fontWeight="700" textAnchor="middle" fill="var(--accent-ink)">{t('selected.art.danger')}</Label>
    </>
  );
}

/** Step 6: a checklist ticks itself, one line is redacted, then Save, or Share with someone you choose. */
function Export() {
  const { t } = useTranslation('home');
  return (
    <>
      {[22, 56, 90].map((y, i) => (
        <g key={y}>
          <rect x="22" y={y} width="18" height="18" rx="5" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2" />
          <path className="jm-tick" style={{ animationDelay: `${i * 0.4}s` }} d={`M26 ${y + 9}l4 4 7-8`} fill="none" stroke="var(--success)" strokeWidth="3" strokeLinecap="round" />
          <rect x="52" y={y + 4} width="150" height="10" rx="5" fill="var(--porcelain)" />
        </g>
      ))}
      <rect className="jm-redact" x="108" y="57" width="64" height="16" rx="4" fill="var(--ink)" />
      <rect x="22" y="126" width="84" height="32" rx="16" fill="var(--primary)" />
      <Label x="64" y="146" fontSize="12" fontWeight="700" textAnchor="middle" fill="var(--surface)">{t('selected.art.save')}</Label>
      <rect className="jm-halo" style={{ animationDuration: '2.4s' }} x="116" y="126" width="104" height="32" rx="16" fill="none" stroke="var(--coral)" strokeWidth="2" />
      <rect x="116" y="126" width="104" height="32" rx="16" fill="none" stroke="var(--coral)" strokeWidth="2" />
      <Label x="168" y="146" fontSize="12" fontWeight="700" textAnchor="middle" fill="var(--accent-ink)">{t('selected.art.share')}</Label>
    </>
  );
}

const SCENES = [Case, Scan, Copies, Graph, Answer, Export];

/** The illustration for step `i` (0 to 5), 240x170, scaling to its box. */
export function JourneyArt({ i, className }: { i: number; className?: string }) {
  const Scene = SCENES[i];
  return (
    <svg aria-hidden="true" viewBox="0 0 240 170" className={`jm-art block h-auto w-full ${className ?? ''}`}>
      <Scene />
    </svg>
  );
}
