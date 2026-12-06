/**
 * Shared design tokens across SSF Unit Hub.
 * Single restrained palette: pure white #FFFFFF, deep SSF green #1B4D3E,
 * near-black ink #111A14, stone grey #4E5D53, hairline borders #DCE3DD / #E7ECE8.
 */
export const ui = {
  btnPrimary:
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[#1B4D3E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#143A2F] disabled:cursor-not-allowed disabled:opacity-50',
  btnSecondary:
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[#DCE3DD] bg-white px-4 py-2.5 text-sm font-semibold text-[#111A14] transition-colors hover:border-[#1B4D3E] hover:text-[#1B4D3E] disabled:cursor-not-allowed disabled:opacity-50',
  btnDanger:
    'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[#E5C9C5] bg-white px-4 py-2 text-xs font-semibold text-[#992B2B] transition-colors hover:border-[#992B2B]',
  input:
    'min-h-[44px] w-full rounded-[10px] border border-[#DCE3DD] bg-white px-3.5 py-2.5 text-sm text-[#111A14] placeholder:text-[#4E5D53]/70 focus:border-[#1B4D3E] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20 disabled:bg-[#F7F9F7]',
  textarea:
    'w-full rounded-[10px] border border-[#DCE3DD] bg-white px-3.5 py-2.5 text-sm text-[#111A14] placeholder:text-[#4E5D53]/70 focus:border-[#1B4D3E] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/20',
  label: 'mb-1.5 block text-[13px] font-semibold text-[#111A14]',
  panel: 'rounded-[12px] border border-[#DCE3DD] bg-white',
  sectionHeader: 'border-b border-[#E7ECE8] pb-3',
  dividerList: 'divide-y divide-[#E7ECE8]',
} as const;
