/**
 * Shared design tokens across SSF Unit Hub.
 * Warm palette defined in src/index.css (@theme): cream and stone grounds,
 * deep SSF green for actions, burnt orange / rust / amber for accents,
 * warm dark brown ink for text.
 */
export const ui = {
  btnPrimary:
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-ssf-green px-6 py-2.5 text-sm font-semibold text-white shadow-[0_2px_0_rgba(23,69,52,0.35)] transition hover:bg-ssf-green-dark hover:shadow-[0_4px_12px_rgba(23,69,52,0.25)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50',
  btnSecondary:
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-ssf-line-strong bg-ssf-card px-5 py-2.5 text-sm font-semibold text-ssf-ink transition hover:border-ssf-orange hover:text-ssf-orange disabled:cursor-not-allowed disabled:opacity-50',
  btnDanger:
    'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-ssf-danger-border bg-ssf-card px-4 py-2 text-xs font-semibold text-ssf-danger transition-colors hover:border-ssf-danger hover:bg-ssf-danger-bg',
  input:
    'min-h-[44px] w-full rounded-[12px] border border-ssf-line-strong bg-ssf-card px-3.5 py-2.5 text-sm text-ssf-ink placeholder:text-ssf-muted/70 transition focus:border-ssf-green focus:outline-none focus:ring-2 focus:ring-ssf-green/25 disabled:bg-ssf-subtle',
  textarea:
    'w-full rounded-[12px] border border-ssf-line-strong bg-ssf-card px-3.5 py-2.5 text-sm text-ssf-ink placeholder:text-ssf-muted/70 transition focus:border-ssf-green focus:outline-none focus:ring-2 focus:ring-ssf-green/25',
  label: 'mb-1.5 block text-[13px] font-semibold text-ssf-ink',
  panel: 'rounded-[16px] border border-ssf-border bg-ssf-card shadow-[0_1px_0_rgba(122,74,12,0.06)]',
  sectionHeader: 'border-b border-ssf-divider pb-3',
  dividerList: 'divide-y divide-ssf-divider',
  eyebrow: 'text-xs font-bold uppercase tracking-[0.14em] text-ssf-orange',
} as const;
