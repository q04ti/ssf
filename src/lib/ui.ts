/**
 * Shared design tokens across SSF Unit Hub.
 * Palette defined in src/index.css (@theme): white canvas, SSF green for
 * primary actions, SSF blue for links and secondary accents, neutral greys for text.
 */
export const ui = {
  btnPrimary:
    'ssf-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-ssf-green px-6 py-2.5 text-sm font-semibold text-white transition duration-200 hover:bg-ssf-green-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green focus-visible:ring-offset-2',
  btnSecondary:
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-ssf-blue bg-white px-5 py-2.5 text-sm font-semibold text-ssf-blue transition duration-200 active:scale-[0.98] hover:bg-ssf-blue-tint disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green focus-visible:ring-offset-2',
  btnDanger:
    'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-ssf-danger-border bg-white px-4 py-2 text-xs font-semibold text-ssf-danger transition duration-200 active:scale-[0.98] hover:border-ssf-danger hover:bg-ssf-danger-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green focus-visible:ring-offset-2',
  input:
    'min-h-[44px] w-full rounded-xl border border-ssf-line-strong bg-white px-3.5 py-2.5 text-sm text-ssf-ink placeholder:text-ssf-muted/70 transition focus:border-ssf-blue focus:outline-none focus:ring-2 focus:ring-ssf-blue/20 disabled:bg-ssf-subtle',
  textarea:
    'w-full rounded-xl border border-ssf-line-strong bg-white px-3.5 py-2.5 text-sm text-ssf-ink placeholder:text-ssf-muted/70 transition focus:border-ssf-blue focus:outline-none focus:ring-2 focus:ring-ssf-blue/20',
  label: 'mb-1.5 block text-[13px] font-semibold text-ssf-ink',
  panel: 'ssf-card rounded-2xl border border-ssf-border bg-white p-5 sm:p-6',
  /** Add to a panel that is a link or button, so only clickable cards lift on hover. */
  panelHover:
    'transition duration-200 hover:-translate-y-0.5 hover:border-ssf-green/40 hover:shadow-[0_1px_2px_rgba(17,24,39,0.06),0_10px_28px_-10px_rgba(17,24,39,0.20)] active:translate-y-0 active:scale-[0.99] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100',
  /** Section title row. */
  sectionHeader: 'flex items-center gap-2.5 pb-3',
  /** Row used inside lists. */
  row: 'rounded-2xl border border-ssf-border bg-white px-4 py-3',
  dividerList: 'space-y-2.5 [&>*]:rounded-xl [&>*]:border [&>*]:border-ssf-border [&>*]:bg-white [&>*]:px-4',
  chip: 'inline-flex items-center gap-1 rounded-full border border-ssf-border bg-white px-3 py-1 text-xs font-semibold text-ssf-ink',
  eyebrow: 'text-xs font-semibold uppercase tracking-[0.14em] text-ssf-blue',
} as const;
