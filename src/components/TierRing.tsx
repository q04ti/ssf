import type { ReactNode } from 'react';
import { getTierProgress } from '../lib/tier';

interface TierRingProps {
  totalPoints: number;
  /** Outer size in px. Default 40. */
  size?: number;
  children: ReactNode;
}

/** SVG stroke ring in the unit accent drawn around an avatar. Decorative; the label is shown beside it. */
export function TierRing({ totalPoints, size = 40, children }: TierRingProps) {
  const { fraction } = getTierProgress(totalPoints);
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-ssf-border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-ssf-green)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - fraction)}
        />
      </svg>
      {children}
    </span>
  );
}
