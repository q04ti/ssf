import type { ReactNode } from 'react';
import { BannerArt, type BannerVariant } from './Motifs';

interface AuthShellProps {
  children: ReactNode;
  variant?: BannerVariant;
  heading: string;
  blurb: string;
}

/** Split layout: large abstract art panel beside the form (stacked banner on mobile). */
export function AuthShell({ children, variant = 'ribbon', heading, blurb }: AuthShellProps) {
  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:py-12 lg:grid-cols-2 lg:items-stretch">
      <div className="ssf-grain relative min-h-[200px] overflow-hidden rounded-[32px] bg-[#F3E4D3] shadow-[0_18px_40px_-20px_rgba(122,74,12,0.5)] lg:min-h-[560px]">
        <div aria-hidden="true" className="absolute inset-0">
          <BannerArt variant={variant} />
        </div>
        <div className="relative p-6 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ssf-orange">SSF Unit Hub</p>
          <p className="font-display mt-2 max-w-xs text-3xl font-bold text-ssf-ink sm:text-4xl">{heading}</p>
          <p className="mt-2 max-w-xs text-sm text-ssf-ink/80">{blurb}</p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md self-center">{children}</div>
    </main>
  );
}
