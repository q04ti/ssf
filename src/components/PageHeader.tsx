import type { ReactNode } from 'react';
import { BandDivider, HeroSurface } from './Assets';

interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  variant?: string;
  className?: string;
}

/** Plain white page header: title, optional subtitle and actions. */
export function PageHeader({ eyebrow, title, subtitle, actions, className = '' }: PageHeaderProps) {
  return (
    <section className={`border-b border-ssf-border bg-white ${className}`}>
      <HeroSurface>
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-10 pt-12 sm:pb-12 sm:pt-16 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <BandDivider className="mb-5 w-48" />
          {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ssf-blue">{eyebrow}</p>}
          <h1 className="mt-2 break-words text-3xl font-bold text-ssf-ink sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-3 text-sm leading-relaxed text-ssf-muted sm:text-base">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
      </HeroSurface>
    </section>
  );
}

/** Section heading used inside unit pages (the unit header already holds the h1). */
export function SectionHero({
  title,
  subtitle,
  actions,
}: Omit<PageHeaderProps, 'eyebrow' | 'className' | 'variant'> & { variant?: string }) {
  return (
    <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-xl">
        <BandDivider className="mb-4 w-40" />
        <h2 className="break-words text-2xl font-bold text-ssf-ink sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-2 text-sm leading-relaxed text-ssf-muted sm:text-[15px]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-end gap-3">{actions}</div>}
    </div>
  );
}
