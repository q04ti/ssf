import type { ReactNode } from 'react';
import { BandDivider, HeroSurface } from './Assets';

interface AuthShellProps {
  children: ReactNode;
  variant?: string;
  heading: string;
  blurb: string;
}

/** Centered single-column auth layout on white. */
export function AuthShell({ children, heading, blurb }: AuthShellProps) {
  return (
    <HeroSurface>
    <main className="mx-auto w-full max-w-md px-4 py-12 sm:py-20">
      <div className="mb-8">
        <BandDivider className="mb-5 w-40" />
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ssf-blue">SSF Unit Hub</p>
        <p className="mt-2 text-3xl font-bold text-ssf-ink">{heading}</p>
        <p className="mt-2 text-sm text-ssf-muted">{blurb}</p>
      </div>
      {children}
    </main>
    </HeroSurface>
  );
}
