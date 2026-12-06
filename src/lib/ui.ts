/**
 * Shared design tokens across SSF Unit Hub.
 * Palette defined in src/index.css (@theme): white canvas, SSF green for
 * primary actions, SSF blue for links and secondary accents, neutral greys for text.
 */
export const ui = {
  btnPrimary:
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-ssf-green px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ssf-green-dark disabled:cursor-not-allowed disabled:opacity-50',
  btnGreen:
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-ssf-green px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ssf-green-dark disabled:cursor-not-allowed disabled:opacity-50',
  btnSecondary:
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-ssf-blue bg-white px-5 py-2.5 text-sm font-semibold text-ssf-blue transition-colors hover:bg-ssf-blue-tint disabled:cursor-not-allowed disabled:opacity-50',
  btnDanger:
    'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-ssf-danger-border bg-white px-4 py-2 text-xs font-semibold text-ssf-danger transition-colors hover:border-ssf-danger hover:bg-ssf-danger-bg',
  input:
    'min-h-[44px] w-full rounded-lg border border-ssf-line-strong bg-white px-3.5 py-2.5 text-sm text-ssf-ink placeholder:text-ssf-muted/70 transition focus:border-ssf-blue focus:outline-none focus:ring-2 focus:ring-ssf-blue/20 disabled:bg-ssf-subtle',
  textarea:
    'w-full rounded-lg border border-ssf-line-strong bg-white px-3.5 py-2.5 text-sm text-ssf-ink placeholder:text-ssf-muted/70 transition focus:border-ssf-blue focus:outline-none focus:ring-2 focus:ring-ssf-blue/20',
  label: 'mb-1.5 block text-[13px] font-semibold text-ssf-ink',
  panel: 'rounded-xl border border-ssf-border bg-white p-5 sm:p-6',
  panelSage: 'rounded-xl border border-ssf-green-border bg-ssf-green-tint p-5 sm:p-6',
  panelPeach: 'rounded-xl border border-ssf-blue-border bg-ssf-blue-tint p-5 sm:p-6',
  panelAmber: 'rounded-xl border border-ssf-border bg-ssf-subtle p-5 sm:p-6',
  panelBlush: 'rounded-xl border border-ssf-border bg-ssf-subtle p-5 sm:p-6',
  /** Section title row. */
  sectionHeader: 'flex items-center gap-2.5 pb-3',
  /** Row used inside lists. */
  row: 'rounded-lg border border-ssf-border bg-white px-4 py-3',
  dividerList: 'space-y-2.5 [&>*]:rounded-lg [&>*]:border [&>*]:border-ssf-border [&>*]:bg-white [&>*]:px-4',
  chip: 'inline-flex items-center gap-1 rounded-full border border-ssf-border bg-white px-3 py-1 text-xs font-semibold text-ssf-ink',
  eyebrow: 'text-xs font-semibold uppercase tracking-[0.14em] text-ssf-blue',
} as const;
