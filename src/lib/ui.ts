/**
 * Shared design tokens across SSF Unit Hub.
 * Warm palette defined in src/index.css (@theme): cream and stone grounds,
 * deep SSF green for actions, burnt orange / rust / amber for accents,
 * warm dark brown ink for text.
 */
export const ui = {
  btnPrimary:
    'ssf-btn-warm inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[18px] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(166,63,20,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(166,63,20,0.35)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50',
  btnGreen:
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[18px] bg-ssf-green px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-ssf-green-dark disabled:cursor-not-allowed disabled:opacity-50',
  btnSecondary:
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[18px] bg-[#FFFCF6]/80 px-5 py-2.5 text-sm font-semibold text-ssf-ink ring-2 ring-inset ring-[#E3A53B]/60 transition hover:bg-[#FDF1D6] hover:ring-ssf-orange disabled:cursor-not-allowed disabled:opacity-50',
  btnDanger:
    'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] border border-ssf-danger-border bg-ssf-card px-4 py-2 text-xs font-semibold text-ssf-danger transition-colors hover:border-ssf-danger hover:bg-ssf-danger-bg',
  input:
    'min-h-[44px] w-full rounded-[14px] border border-ssf-line-strong bg-white px-3.5 py-2.5 text-sm text-ssf-ink placeholder:text-ssf-muted/70 transition focus:border-ssf-green focus:outline-none focus:ring-2 focus:ring-ssf-green/25 disabled:bg-ssf-subtle',
  textarea:
    'w-full rounded-[14px] border border-ssf-line-strong bg-white px-3.5 py-2.5 text-sm text-ssf-ink placeholder:text-ssf-muted/70 transition focus:border-ssf-green focus:outline-none focus:ring-2 focus:ring-ssf-green/25',
  label: 'mb-1.5 block text-[13px] font-semibold text-ssf-ink',
  panel: 'rounded-[24px] bg-[#FFFCF6] p-5 shadow-[0_10px_30px_-12px_rgba(122,74,12,0.22)] ring-1 ring-[#E8D3B0]/60 sm:p-6',
  panelSage: 'rounded-[24px] bg-[#E3EDDD] p-5 shadow-[0_10px_30px_-14px_rgba(31,90,67,0.3)] sm:p-6',
  panelPeach: 'rounded-[24px] bg-[#FBE3D0] p-5 shadow-[0_10px_30px_-14px_rgba(166,63,20,0.28)] sm:p-6',
  panelAmber: 'rounded-[24px] bg-[#FBEBC0] p-5 shadow-[0_10px_30px_-14px_rgba(122,74,12,0.3)] sm:p-6',
  panelBlush: 'rounded-[24px] bg-[#F9DDDA] p-5 shadow-[0_10px_30px_-14px_rgba(156,58,34,0.25)] sm:p-6',
  /** Section title row (pair with <SectionMarker/>); no border divider. */
  sectionHeader: 'flex items-center gap-2.5 pb-3',
  /** Tinted row used inside lists instead of thin dividers. */
  row: 'rounded-[16px] bg-white/60 px-4 py-3',
  dividerList: 'space-y-2.5 [&>*]:rounded-[16px] [&>*]:bg-white/60 [&>*]:px-4',
  chip: 'inline-flex items-center gap-1 rounded-full bg-[#FFFCF6]/80 px-3 py-1 text-xs font-semibold text-ssf-ink ring-1 ring-inset ring-[#E3A53B]/50',
  eyebrow: 'text-xs font-bold uppercase tracking-[0.14em] text-ssf-orange',
} as const;
