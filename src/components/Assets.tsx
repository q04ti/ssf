import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Generated decorative assets. Pure SVG/CSS in SSF green, SSF blue, white and greys.
 * They are generic bars, pills and washes and do not reproduce the SSF mark.
 * All are aria-hidden and hidden in print.
 */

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
      className={`ssf-tile no-print inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${colours} ${className}`}
    >
      <Icon className="h-5 w-5" />
    </span>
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
