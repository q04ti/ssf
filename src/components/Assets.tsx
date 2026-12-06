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

/** Soft green and blue wash with faint diagonal stripes, used behind heroes. */
export function HeroBackdrop({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`no-print pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}
      style={{
        WebkitMaskImage:
          'linear-gradient(to bottom, #000 0%, #000 45%, transparent 100%), linear-gradient(to right, transparent 0%, #000 12%, #000 88%, transparent 100%)',
        WebkitMaskComposite: 'source-in',
        maskImage:
          'linear-gradient(to bottom, #000 0%, #000 45%, transparent 100%), linear-gradient(to right, transparent 0%, #000 12%, #000 88%, transparent 100%)',
        maskComposite: 'intersect',
      }}
    >
      <div className="absolute -right-24 -top-32 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-ssf-brand-green/15 to-ssf-brand-blue/10 blur-3xl" />
      <div className="absolute -left-32 top-24 h-[280px] w-[280px] rounded-full bg-ssf-brand-blue/5 blur-3xl" />
      <svg
        viewBox="0 0 400 400"
        className="absolute right-6 top-6 hidden h-[260px] w-auto text-ssf-brand-blue opacity-[0.07] md:block"
        style={{
          WebkitMaskImage: 'radial-gradient(closest-side, #000 40%, transparent 100%)',
          maskImage: 'radial-gradient(closest-side, #000 40%, transparent 100%)',
        }}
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
