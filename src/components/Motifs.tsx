import { useId } from 'react';

/**
 * Decorative motifs drawn as inline SVG. All are aria-hidden and
 * pointer-events-none so they never affect layout, focus or screen readers.
 */

const C = {
  green: '#1F5A43',
  sage: '#9DC3A2',
  orange: '#C8561C',
  rust: '#9C3A22',
  amber: '#E3A53B',
  cream: '#FBF5EA',
  coral: '#E9836B',
  blush: '#F3B9A4',
};

type MotifProps = { className?: string };

/** Soft, blurred green organic blobs (leaf, blob, sparkle) for hero backgrounds. */
export function GreenBlobs({ className = '' }: MotifProps) {
  return (
    <svg
      viewBox="0 0 600 400"
      className={`pointer-events-none ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id="ssf-blob-blur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
        <linearGradient id="ssf-blob-g1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7FB48A" />
          <stop offset="1" stopColor="#2F6B47" />
        </linearGradient>
        <linearGradient id="ssf-blob-g2" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#B7D6B3" />
          <stop offset="1" stopColor="#4F8B5E" />
        </linearGradient>
      </defs>
      <g filter="url(#ssf-blob-blur)" opacity="0.7">
        <path
          d="M80 260c-30-80 30-170 120-180 80-9 120 50 100 120s-70 120-130 110c-50-8-80-20-90-50z"
          fill="url(#ssf-blob-g1)"
        />
        <path d="M360 120c40-60 130-60 170 0s20 130-40 150-130-10-140-70c-4-30 0-55 10-80z" fill="url(#ssf-blob-g2)" />
        <path d="M300 340c30-30 80-20 90 10s-30 60-70 50-40-40-20-60z" fill="url(#ssf-blob-g1)" />
      </g>
    </svg>
  );
}

/** Retro half sun with rays plus concentric half circles. */
export function Sun({ className = '' }: MotifProps) {
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI + (Math.PI * (i + 0.5)) / 9;
    const x1 = 100 + Math.cos(a) * 52;
    const y1 = 100 + Math.sin(a) * 52;
    const x2 = 100 + Math.cos(a) * 88;
    const y2 = 100 + Math.sin(a) * 88;
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
  });
  return (
    <svg viewBox="0 0 200 110" className={`pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      <g stroke={C.orange} strokeWidth="7" strokeLinecap="round">
        {rays}
      </g>
      <path d="M48 100a52 52 0 0 1 104 0z" fill={C.orange} />
      <path d="M72 100a28 28 0 0 1 56 0z" fill={C.amber} />
      <path d="M90 100a10 10 0 0 1 20 0z" fill={C.rust} />
    </svg>
  );
}

/** Four-point retro star. */
export function Star({ className = '', color = C.amber }: MotifProps & { color?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      <path d="M20 0c2 11 9 18 20 20-11 2-18 9-20 20-2-11-9-18-20-20C11 18 18 11 20 0z" fill={color} />
    </svg>
  );
}

/** Rows of dots. */
export function DotGrid({
  className = '',
  cols = 6,
  rows = 4,
  color = C.rust,
}: MotifProps & { cols?: number; rows?: number; color?: string }) {
  const dots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dots.push(<circle key={`${r}-${c}`} cx={6 + c * 14} cy={6 + r * 14} r="2.6" />);
    }
  }
  return (
    <svg
      viewBox={`0 0 ${cols * 14} ${rows * 14}`}
      className={`pointer-events-none ${className}`}
      aria-hidden="true"
      focusable="false"
      fill={color}
    >
      {dots}
    </svg>
  );
}

/** Wavy double line. */
export function Waves({ className = '', color = C.orange }: MotifProps & { color?: string }) {
  return (
    <svg viewBox="0 0 160 30" className={`pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      <g fill="none" stroke={color} strokeWidth="5" strokeLinecap="round">
        <path d="M4 9c10-10 20-10 30 0s20 10 30 0 20-10 30 0 20 10 30 0 20-10 30 0" />
        <path d="M4 24c10-10 20-10 30 0s20 10 30 0 20-10 30 0 20 10 30 0 20-10 30 0" />
      </g>
    </svg>
  );
}

/** Daisy whose petals dissolve into small squares. */
export function PixelDaisy({ className = '' }: MotifProps) {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  // Squares scattered off the right and lower petals, deterministic.
  const squares: Array<[number, number, number, string]> = [
    [150, 52, 9, C.blush],
    [164, 68, 7, C.coral],
    [176, 56, 6, C.amber],
    [160, 88, 8, C.blush],
    [178, 84, 6, C.orange],
    [190, 74, 5, C.blush],
    [148, 112, 8, C.coral],
    [166, 110, 6, C.blush],
    [182, 104, 5, C.amber],
    [140, 134, 7, C.blush],
    [156, 138, 5, C.coral],
    [172, 128, 5, C.blush],
    [194, 94, 4, C.amber],
    [188, 122, 4, C.blush],
  ];
  return (
    <svg viewBox="0 0 220 300" className={`pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      {/* stem and leaves */}
      <path d="M96 150c-4 40 6 90 2 140" fill="none" stroke={C.green} strokeWidth="6" strokeLinecap="round" />
      <path d="M98 240c-30-4-52-22-58-48 28 2 52 18 58 48z" fill={C.green} />
      <path d="M98 214c26-2 44-18 50-40-24 0-44 14-50 40z" fill="#3F7A55" />
      {/* petals */}
      <g transform="translate(96 100)">
        {petals.map((deg) => {
          const dissolves = deg >= 0 && deg <= 135;
          return (
            <ellipse
              key={deg}
              cx="0"
              cy="-36"
              rx="15"
              ry="30"
              transform={`rotate(${deg})`}
              fill={dissolves ? C.blush : C.coral}
              opacity={dissolves ? 0.55 : 0.95}
            />
          );
        })}
        <circle r="20" fill={C.amber} />
        <circle r="11" fill={C.rust} />
      </g>
      {/* dissolving squares */}
      {squares.map(([x, y, s, fill], i) => (
        <rect key={i} x={x} y={y} width={s} height={s} fill={fill} />
      ))}
    </svg>
  );
}

/** Soft grainy multicolour ribbon looping across the width. */
export function GrainRibbon({ className = '' }: MotifProps) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 900 260"
      preserveAspectRatio="none"
      className={`pointer-events-none ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6E7FD0" />
          <stop offset="0.25" stopColor="#C7503A" />
          <stop offset="0.5" stopColor="#E88A2D" />
          <stop offset="0.72" stopColor="#F2C14E" />
          <stop offset="0.88" stopColor="#E98FA0" />
          <stop offset="1" stopColor="#6FAE7B" />
        </linearGradient>
        <filter id={`${id}-f`} x="-5%" y="-30%" width="110%" height="160%">
          <feGaussianBlur stdDeviation="3" result="soft" />
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 1.4 -0.55" result="grain" />
          <feComposite in="grain" in2="soft" operator="in" result="grainClipped" />
          <feMerge>
            <feMergeNode in="soft" />
            <feMergeNode in="grainClipped" />
          </feMerge>
        </filter>
      </defs>
      <path
        d="M-20 190C120 250 220 60 360 110s170 120 280 40 160-110 280-50"
        fill="none"
        stroke={`url(#${id}-g)`}
        strokeWidth="56"
        strokeLinecap="round"
        filter={`url(#${id}-f)`}
      />
    </svg>
  );
}

/** Small cluster of retro motifs used in empty states and auth pages. */
export function MotifCluster({ className = '' }: MotifProps) {
  return (
    <div className={`relative mx-auto h-20 w-36 ${className}`} aria-hidden="true">
      <Sun className="absolute bottom-0 left-4 h-16 w-28" />
      <Star className="absolute right-0 top-0 h-6 w-6" />
      <Star className="absolute left-0 top-3 h-4 w-4" color={C.rust} />
    </div>
  );
}

/** Large blurred gradient orb(s). `tone` picks the colour family. */
export function Orb({
  className = '',
  tone = 'green',
}: MotifProps & { tone?: 'green' | 'peach' | 'amber' | 'blush' }) {
  const id = useId().replace(/:/g, '');
  const tones = {
    green: ['#9DC3A2', '#2F6B47'],
    peach: ['#FAD3B5', '#E9836B'],
    amber: ['#F7DC9B', '#E3A53B'],
    blush: ['#F8D2D6', '#E98FA0'],
  } as const;
  const [a, b] = tones[tone];
  return (
    <svg viewBox="0 0 300 300" className={`pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-g`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </radialGradient>
        <filter id={`${id}-b`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <circle cx="150" cy="150" r="105" fill={`url(#${id}-g)`} filter={`url(#${id}-b)`} />
    </svg>
  );
}

/** Four-point sparkle. */
export function Sparkle({ className = '', color = C.amber }: MotifProps & { color?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      <path d="M20 0c2 12 8 18 20 20-12 2-18 8-20 20-2-12-8-18-20-20C12 18 18 12 20 0z" fill={color} />
    </svg>
  );
}

/** Pastel pixel squares dissolving from a solid corner (reference 1). */
export function MosaicDissolve({ className = '' }: MotifProps) {
  const palette = ['#F6C9BD', '#F3B9A4', '#F8D9C0', '#CFE0D0', '#E9836B', '#F7DC9B', '#EBC3D0'];
  const cells: Array<[number, number, number]> = [];
  // deterministic pseudo-random dissolve: density falls off with distance from the right edge
  let seed = 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let x = 0; x < 14; x++) {
    for (let y = 0; y < 8; y++) {
      const keep = rnd() < 0.15 + (x / 13) * 0.85;
      if (keep) cells.push([x, y, Math.floor(rnd() * palette.length)]);
    }
  }
  return (
    <svg viewBox="0 0 280 160" className={`pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      {cells.map(([x, y, c], i) => (
        <rect key={i} x={x * 20} y={y * 20} width="18" height="18" fill={palette[c]} />
      ))}
    </svg>
  );
}

/** Stacked half-circle arches (retro rainbow). */
export function ArchStack({
  className = '',
  colors = ['#9C3A22', '#C8561C', '#E3A53B', '#F7DC9B'],
}: MotifProps & { colors?: string[] }) {
  const n = colors.length;
  return (
    <svg viewBox="0 0 200 100" className={`pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      {colors.map((c, i) => (
        <path key={i} d={`M${100 - (n - i) * 22} 100a${(n - i) * 22} ${(n - i) * 22} 0 0 1 ${(n - i) * 44} 0z`} fill={c} />
      ))}
    </svg>
  );
}

/** Scalloped edge strip, used as a section divider. */
export function ScallopDivider({ className = '', color = '#F1E8D8' }: MotifProps & { color?: string }) {
  return (
    <svg
      viewBox="0 0 80 12"
      preserveAspectRatio="none"
      className={`pointer-events-none block w-full ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id="ssf-scallop" width="20" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 0h20v2a10 10 0 0 1-20 0z" fill={color} />
        </pattern>
      </defs>
      <rect width="80" height="12" fill="url(#ssf-scallop)" />
    </svg>
  );
}

/** Small coloured marker placed before section titles. */
export function SectionMarker({ className = '', variant = 0 }: MotifProps & { variant?: number }) {
  const v = variant % 4;
  return (
    <svg viewBox="0 0 28 28" className={`pointer-events-none h-6 w-6 shrink-0 ${className}`} aria-hidden="true" focusable="false">
      {v === 0 && (
        <>
          <path d="M3 18a11 11 0 0 1 22 0z" fill={C.orange} />
          <path d="M8 18a6 6 0 0 1 12 0z" fill={C.amber} />
        </>
      )}
      {v === 1 && (
        <>
          <circle cx="14" cy="14" r="11" fill={C.sage} />
          <circle cx="14" cy="14" r="5" fill={C.green} />
        </>
      )}
      {v === 2 && (
        <>
          <rect x="3" y="3" width="10" height="10" fill={C.coral} />
          <rect x="15" y="3" width="10" height="10" fill={C.blush} />
          <rect x="3" y="15" width="10" height="10" fill={C.blush} />
          <rect x="15" y="15" width="10" height="10" fill={C.amber} />
        </>
      )}
      {v === 3 && <path d="M14 0c1.4 8 5.6 12.6 14 14-8.4 1.4-12.6 6-14 14-1.4-8-5.6-12.6-14-14C8.4 12.6 12.6 8 14 0z" fill={C.rust} />}
    </svg>
  );
}

export type BannerVariant = 'ribbon' | 'sun' | 'mosaic' | 'arches' | 'orbs' | 'daisy';

/** Full-bleed art composition for page banners. Sits on the right/top; text stays on solid colour. */
export function BannerArt({ variant }: { variant: BannerVariant }) {
  switch (variant) {
    case 'ribbon':
      return (
        <>
          <GrainRibbon className="absolute -right-10 bottom-[-20px] h-44 w-[75%] opacity-95 sm:h-56" />
          <Sparkle className="absolute right-[12%] top-6 h-6 w-6" color="#FFFCF6" />
          <Orb tone="peach" className="absolute -left-20 -top-24 h-72 w-72 opacity-70" />
        </>
      );
    case 'sun':
      return (
        <>
          <Sun className="absolute -bottom-2 right-4 h-44 w-64 sm:h-56 sm:w-80" />
          <DotGrid className="absolute right-6 top-5 h-12 w-28 opacity-80" color="#9C3A22" />
          <Waves className="absolute bottom-3 left-[38%] hidden h-6 w-40 sm:block" color="#C8561C" />
          <Star className="absolute right-[34%] top-8 h-6 w-6" />
        </>
      );
    case 'mosaic':
      return (
        <>
          <MosaicDissolve className="absolute right-0 top-0 h-full w-[70%] min-w-[280px] opacity-95" />
          <Sparkle className="absolute right-[40%] bottom-6 h-5 w-5" color="#C8561C" />
        </>
      );
    case 'arches':
      return (
        <>
          <ArchStack className="absolute -bottom-1 right-6 h-36 w-72 sm:h-44 sm:w-96" />
          <Star className="absolute right-[44%] top-8 h-6 w-6" color="#9C3A22" />
          <DotGrid className="absolute left-[46%] top-4 hidden h-10 w-24 sm:block" color="#C8561C" />
        </>
      );
    case 'orbs':
      return (
        <>
          <Orb tone="green" className="absolute -right-16 -top-16 h-80 w-80" />
          <Orb tone="amber" className="absolute right-40 top-16 h-48 w-48 opacity-90" />
          <Orb tone="blush" className="absolute -bottom-20 right-4 h-56 w-56 opacity-90" />
          <Sparkle className="absolute right-[26%] top-6 h-6 w-6" color="#1F5A43" />
        </>
      );
    case 'daisy':
      return (
        <>
          <PixelDaisy className="absolute -bottom-6 right-4 h-56 w-44 sm:h-72 sm:w-56" />
          <Orb tone="green" className="absolute -left-24 -top-24 h-72 w-72 opacity-60" />
        </>
      );
  }
}
