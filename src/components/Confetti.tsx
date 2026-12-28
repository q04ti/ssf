import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { canRunHeavyMotion } from "../lib/motion";

interface ConfettiProps {
  /** Number of particles. Default 28. */
  count?: number;
  /** Called after the burst finishes so the parent can unmount it. */
  onDone?: () => void;
}

const COLORS = [
  "var(--color-ssf-green)",
  "var(--color-ssf-blue)",
  "var(--color-ssf-green-border)",
  "var(--color-ssf-blue-border)",
];
const DURATION_MS = 1400;

/**
 * Small one-shot particle burst driven by CSS transforms. Load with React.lazy so it stays out of the main chunk.
 * Renders nothing under reduced motion or on low-end devices, and calls onDone right away in that case.
 */
export default function Confetti({ count = 28, onDone }: ConfettiProps) {
  const [allowed] = useState(canRunHeavyMotion);

  const [pieces] = useState(() =>
    allowed
      ? Array.from({ length: count }, (_, i) => {
          const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
          const dist = 70 + Math.random() * 110;
          return {
            dx: Math.cos(angle) * dist,
            dy: Math.sin(angle) * dist - 40,
            rot: Math.round((Math.random() - 0.5) * 720),
            color: COLORS[i % COLORS.length],
            delay: Math.round(Math.random() * 80),
          };
        })
      : [],
  );

  useEffect(() => {
    if (!allowed) {
      onDone?.();
      return;
    }
    const id = window.setTimeout(() => onDone?.(), DURATION_MS + 120);
    return () => window.clearTimeout(id);
  }, [allowed, onDone]);

  if (!allowed) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <div className="absolute left-1/2 top-1/3 h-0 w-0">
        {pieces.map((p, i) => (
          <span
            key={i}
            className="ssf-confetti-piece absolute block h-2 w-1.5 rounded-[1px]"
            style={
              {
                backgroundColor: p.color,
                animationDelay: `${p.delay}ms`,
                "--cx": `${p.dx}px`,
                "--cy": `${p.dy}px`,
                "--cr": `${p.rot}deg`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
