import { Flame } from 'lucide-react';
import { useCanRunHeavyMotion } from '../lib/motion';
import { getFlameStage } from '../lib/tier';

const SIZES = ['h-3.5 w-3.5', 'h-3.5 w-3.5', 'h-4 w-4', 'h-5 w-5'];

/** Streak chip whose flame grows at 2, 4 and 8 weeks. Accent colour only. Renders nothing without streak data. */
export function StreakFlame({ weeks, className = '' }: { weeks: number | undefined; className?: string }) {
  const heavy = useCanRunHeavyMotion();
  if (!weeks) return null;
  const stage = getFlameStage(weeks);
  const flicker = stage > 0 && heavy;
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold tabular-nums text-ssf-green ${className}`}
      title="Consecutive weeks with activity"
    >
      <Flame
        className={`${SIZES[stage]} ${flicker ? 'ssf-flame' : ''} ${stage === 0 ? 'opacity-60' : ''}`}
        fill={stage >= 2 ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
      {weeks} week streak
    </span>
  );
}
