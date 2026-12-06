import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Generated decorative assets. Pure SVG/CSS in SSF green, SSF blue, white and greys.
 * They echo the idea of a leaf and diagonal stripes without reproducing the SSF mark.
 * All are aria-hidden and hidden in print.
 */

/** Three diagonal stripes (light to deep blue) followed by a green leaf curve. */
export function StripeBand({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 120 16"
      className={`no-print h-4 w-[120px] shrink-0 ${className}`}
    >
      <g fill="none" strokeLinecap="round" strokeWidth="3">
        <path d="M6 14 L14 2" stroke="#BFDBFE" />
        <path d="M18 14 L26 2" stroke="#60A5FA" />
        <path d="M30 14 L38 2" stroke="#1D4ED8" />
      </g>
      <path d="M50 8 C62 -2 86 -2 110 8 C86 18 62 18 50 8 Z" fill="#15803D" />
    </svg>
  );
}

/** Soft green and blue wash with faint diagonal stripes, used behind heroes. */
export function HeroBackdrop({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`no-print pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}
    >
      <div className="absolute -right-24 -top-32 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-ssf-green/15 to-ssf-blue/10 blur-3xl" />
      <div className="absolute -left-32 top-24 h-[280px] w-[280px] rounded-full bg-ssf-blue/5 blur-3xl" />
      <svg
        viewBox="0 0 400 400"
        className="absolute right-0 top-0 hidden h-full max-h-[420px] w-auto text-ssf-blue opacity-[0.07] md:block"
        fill="none"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinecap="round"
      >
        <path d="M180 360 L260 40" />
        <path d="M240 360 L320 40" />
        <path d="M300 360 L380 40" />
      </svg>
    </div>
  );
}

/** Rounded square tint tile holding a lucide icon. One size and shape everywhere. */
export function IconTile({
  icon: Icon,
  tone = 'green',
  className = '',
}: {
  icon: LucideIcon;
  tone?: 'green' | 'blue';
  className?: string;
}) {
  const colours =
    tone === 'green'
      ? 'bg-ssf-green-tint text-ssf-green ring-ssf-green-border'
      : 'bg-ssf-blue-tint text-ssf-blue ring-ssf-blue-border';
  return (
    <span
      aria-hidden="true"
      className={`no-print inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${colours} ${className}`}
    >
      <Icon className="h-5 w-5" />
    </span>
  );
}

/** Hairline divider with the stripe band on the left. */
export function BandDivider({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`no-print flex items-center gap-4 ${className}`}>
      <StripeBand />
      <span className="h-px flex-1 bg-gradient-to-r from-ssf-border to-transparent" />
    </div>
  );
}

/** Wrapper that places the hero backdrop behind its children. */
export function HeroSurface({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative isolate ${className}`}>
      <HeroBackdrop />
      {children}
    </div>
  );
}
