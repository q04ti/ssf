import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Generated decorative assets. Pure SVG/CSS in SSF green, SSF blue, white and greys.
 * They are generic bars, pills and washes and do not reproduce the SSF mark.
 * All are aria-hidden and hidden in print, except StripeBand with `printable`.
 */

/** Three rounded bars of rising length in blue tones, then a green pill. Colours come from theme tokens. */
export function StripeBand({
  className = '',
  printable = false,
}: {
  className?: string;
  /** Keep the band in print. Only for assets that are part of a printed document. */
  printable?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 120 16"
      className={`${printable ? '' : 'no-print '}h-4 w-[120px] shrink-0 ${className}`}
    >
      <rect x="0" y="1" width="22" height="3.5" rx="1.75" className="fill-ssf-blue-border" />
      <rect x="0" y="6.25" width="34" height="3.5" rx="1.75" className="fill-ssf-brand-blue" />
      <rect x="0" y="11.5" width="46" height="3.5" rx="1.75" className="fill-ssf-blue-dark" />
      <rect x="58" y="4" width="62" height="8" rx="4" className="fill-ssf-brand-green" />
    </svg>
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

/** Plain wrapper for hero content. The page grid and grain are the only background. */
export function HeroSurface({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative isolate ${className}`}>
      {children}
    </div>
  );
}
