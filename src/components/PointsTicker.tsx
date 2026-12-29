import { RollingNumber } from './RollingNumber';
import { useReducedMotionLive } from '../lib/motion';

/**
 * Points counter that ticks to its new value and floats a small "+N" or "-N" when `delta` is not 0.
 * Pass the delta from usePointsDelta. Under reduced motion the value is instant and nothing floats.
 */
export function PointsTicker({ value, delta = 0, className = '' }: { value: number; delta?: number; className?: string }) {
  const reduced = useReducedMotionLive();
  const label = delta > 0 ? `+${delta}` : `${delta}`;
  return (
    <span className={`relative inline-block ${className}`}>
      <span key={reduced || delta === 0 ? 'static' : `pop:${value}`} className={!reduced && delta !== 0 ? (delta > 0 ? 'ssf-points-pop inline-block' : 'ssf-points-pop-down inline-block') : 'inline-block'}>
        <RollingNumber value={value} />
      </span>
      {delta !== 0 && (
        <>
          <span role="status" className="sr-only">
            {delta > 0 ? `Points increased by ${delta}` : `Points decreased by ${Math.abs(delta)}`}
          </span>
          {!reduced && (
            <span
              key={`${value}:${delta}`}
              aria-hidden="true"
              className="ssf-points-float pointer-events-none absolute -top-2 right-0 text-sm font-bold tabular-nums"
            >
              {label}
            </span>
          )}
        </>
      )}
    </span>
  );
}
