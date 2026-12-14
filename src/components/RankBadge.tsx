/** Rank circle: top 3 filled with the unit accent, the rest outlined neutral. */
export function RankBadge({ rank, className = '' }: { rank: number; className?: string }) {
  const top = rank >= 1 && rank <= 3;
  return (
    <span
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums leading-none ${
        top ? 'bg-ssf-green text-white' : 'border border-ssf-border bg-white text-ssf-muted'
      } ${className}`}
    >
      {rank}
    </span>
  );
}
