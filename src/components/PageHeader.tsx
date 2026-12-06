import type { ReactNode } from 'react';
import { BannerArt, type BannerVariant } from './Motifs';

const BG: Record<BannerVariant, string> = {
  ribbon: 'bg-[#F3E4D3]',
  sun: 'bg-[#F8DDB8]',
  mosaic: 'bg-[#F6D3C8]',
  arches: 'bg-[#F7E3B4]',
  orbs: 'bg-[#DDE9D6]',
  daisy: 'bg-[#F4E1D2]',
};

interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  variant?: BannerVariant;
  /** Wider bottom padding so content can overlap. */
  className?: string;
}

/** Colour-blocked page banner with abstract art. Text sits on the solid tint, art on the far side. */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  variant = 'sun',
  className = '',
}: PageHeaderProps) {
  return (
    <section className={`ssf-grain relative overflow-hidden ${BG[variant]} ${className}`}>
      <div aria-hidden="true" className="absolute inset-0">
        <BannerArt variant={variant} />
      </div>
      <div className="relative mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-12 pt-10 sm:pb-16 sm:pt-14 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl rounded-[24px] bg-[#FFFCF6]/70 px-5 py-4 backdrop-blur-sm md:bg-transparent md:p-0 md:backdrop-blur-none">
          {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.16em] text-ssf-orange">{eyebrow}</p>}
          <h1 className="font-display mt-2 break-words text-3xl font-bold text-ssf-ink sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-3 text-sm leading-relaxed text-ssf-ink/80 sm:text-base">{subtitle}</p>}
        </div>
        {actions && <div className="relative flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </section>
  );
}

/** Rounded colour-block hero used inside unit pages (the unit banner already holds the h1). */
export function SectionHero({
  title,
  subtitle,
  actions,
  variant = 'sun',
}: Omit<PageHeaderProps, 'eyebrow' | 'className'>) {
  return (
    <div className={`ssf-grain relative mb-8 overflow-hidden rounded-[28px] ${BG[variant]}`}>
      <div aria-hidden="true" className="absolute inset-0">
        <BannerArt variant={variant} />
      </div>
      <div className="relative flex flex-col gap-4 px-5 py-8 sm:px-8 sm:py-10 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl rounded-[20px] bg-[#FFFCF6]/70 px-4 py-3 backdrop-blur-sm md:bg-transparent md:p-0 md:backdrop-blur-none">
          <h2 className="font-display break-words text-2xl font-bold text-ssf-ink sm:text-4xl">{title}</h2>
          {subtitle && <p className="mt-2 text-sm leading-relaxed text-ssf-ink/80 sm:text-[15px]">{subtitle}</p>}
        </div>
        {actions && <div className="relative flex flex-wrap items-end gap-3">{actions}</div>}
      </div>
    </div>
  );
}
