/** Rank circle: gold, silver and bronze for the top 3, outlined neutral for the rest. */
const MEDAL: Record<number, string> = {
  1: 'bg-gradient-to-br from-amber-200 to-amber-500 text-amber-950 ring-1 ring-amber-600/40 shadow-[0_2px_6px_-1px_rgba(180,120,0,0.45)]',
  2: 'bg-gradient-to-br from-slate-100 to-slate-400 text-slate-900 ring-1 ring-slate-500/40 shadow-[0_2px_6px_-1px_rgba(71,85,105,0.4)]',
  3: 'bg-gradient-to-br from-orange-200 to-orange-500 text-orange-950 ring-1 ring-orange-700/40 shadow-[0_2px_6px_-1px_rgba(154,80,20,0.4)]',
};

export function RankBadge({ rank, className = '' }: { rank: number; className?: string }) {
  const medal = MEDAL[rank];
  return (
    <span
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums leading-none ${
        medal ?? 'border border-ssf-border bg-white text-ssf-muted'
      } ${className}`}
    >
      {rank}
    </span>
  );
}